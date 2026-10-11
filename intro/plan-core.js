// Used by tools/capture-plan.mjs: the schema and seed data, the profile query, and the parser that
// turns EXPLAIN (ANALYZE, BUFFERS) text into the tree the intro animates.

export const QUERY = `SELECT p.name, p.title,
       array_agg(DISTINCT pr.name) AS projects,
       array_agg(DISTINCT s.name)  AS skills
FROM profiles p
JOIN projects pr       ON pr.profile_id = p.id
JOIN project_skills ps ON ps.project_id = pr.id
JOIN skills s          ON s.id = ps.skill_id
WHERE p.handle = 'shrey'
GROUP BY p.id;`;

// scale 1 = 20k profiles / 60k projects
export function seedSql(scale = 1) {
  const profiles = Math.round(20000 * scale),
    projects = Math.round(60000 * scale),
    exp = Math.round(50000 * scale);
  return `
  CREATE TABLE profiles   (id serial PRIMARY KEY, handle text UNIQUE NOT NULL, name text, title text);
  CREATE TABLE projects   (id serial PRIMARY KEY, profile_id int REFERENCES profiles(id), name text, year int);
  CREATE TABLE skills     (id serial PRIMARY KEY, name text UNIQUE);
  CREATE TABLE project_skills (project_id int REFERENCES projects(id), skill_id int REFERENCES skills(id), PRIMARY KEY (project_id, skill_id));
  CREATE TABLE experience (id serial PRIMARY KEY, profile_id int REFERENCES profiles(id), year int, role text);
  CREATE INDEX ON projects (profile_id);
  CREATE INDEX ON experience (profile_id);

  INSERT INTO skills (name)
    SELECT unnest(ARRAY['python','fastapi','sqlite','postgres','redis','rust','c','typescript','react','docker',
                        'linux','pytorch','faiss','git','github actions','kafka']);
  INSERT INTO skills (name) SELECT 'skill_' || g FROM generate_series(1, 400) g;
  INSERT INTO profiles (handle, name, title) SELECT 'user_' || g, 'User ' || g, 'engineer' FROM generate_series(1, ${profiles}) g;
  INSERT INTO projects (profile_id, name, year) SELECT 1 + (g % ${profiles}), 'project_' || g, 2015 + (g % 11) FROM generate_series(1, ${projects}) g;
  INSERT INTO project_skills SELECT p.id, 1 + ((p.id * 7 + k) % 416) FROM projects p, generate_series(0, 2) k ON CONFLICT DO NOTHING;
  INSERT INTO experience (profile_id, year, role) SELECT 1 + (g % ${profiles}), 2010 + (g % 16), 'role_' || g FROM generate_series(1, ${exp}) g;

  INSERT INTO profiles (handle, name, title) VALUES ('shrey', 'Shreyaan Pathak', 'Software engineer');
  INSERT INTO projects (profile_id, name, year)
    SELECT id, x.name, x.year FROM profiles, (VALUES ('Tether', 2026), ('tinyKV', 2026), ('Recall', 2025), ('Fieldnotes', 2025)) AS x(name, year)
    WHERE handle = 'shrey';
  INSERT INTO project_skills
    SELECT pr.id, s.id FROM projects pr JOIN profiles p ON p.id = pr.profile_id AND p.handle = 'shrey'
    JOIN (VALUES ('Tether','python'),('Tether','fastapi'),('Tether','sqlite'),('tinyKV','rust'),
                 ('Recall','python'),('Recall','postgres'),('Recall','pytorch'),('Fieldnotes','typescript'),('Fieldnotes','react')) AS m(project, skill)
      ON m.project = pr.name
    JOIN skills s ON s.name = m.skill;
  ANALYZE;`;
}

export const INDEX_SQL = `
  SELECT c.relname AS name, am.amname AS am, i.indisunique AS "unique", i.indisprimary AS "primary"
  FROM pg_index i
  JOIN pg_class c      ON c.oid = i.indexrelid
  JOIN pg_am am        ON am.oid = c.relam
  JOIN pg_namespace ns ON ns.oid = c.relnamespace
  WHERE ns.nspname = 'public'`;

// Parse EXPLAIN (ANALYZE, BUFFERS) text output into a tree.
export function parsePlan(lines) {
  const NODE =
    /^(\s*)(?:->\s+)?(.+?)\s+\(cost=[\d.]+\.\.[\d.]+ rows=\d+ width=\d+\) \(actual time=([\d.]+)\.\.([\d.]+) rows=([\d.]+) loops=(\d+)\)/;
  const root = { children: [] },
    stack = [{ indent: -1, node: root }];
  let section = "exec",
    last = null;
  const planning = {};
  const numbers = (s) =>
    Object.fromEntries(
      [...s.matchAll(/(\w[\w ]*?)=([\d.]+)/g)].map((m) => [m[1].trim(), +m[2]]),
    );
  for (const line of lines) {
    const m = line.match(NODE);
    if (m) {
      const indent = m[1].length,
        label = m[2];
      const node = {
        op: label.split(/ using | on /)[0],
        using: (label.match(/ using (\S+)/) || [])[1] || null,
        on: (label.match(/ on (\S+(?: \S+)?)$/) || [])[1] || null,
        startMs: +m[3],
        totalMs: +m[4],
        rows: +m[5],
        loops: +m[6],
        hit: 0,
        read: 0,
        ioReadMs: 0,
        children: [],
      };
      while (stack.at(-1).indent >= indent) stack.pop();
      stack.at(-1).node.children.push(node);
      stack.push({ indent, node });
      last = node;
      continue;
    }
    if (/^Planning:/.test(line)) {
      section = "planning";
      continue;
    }
    const target = section === "planning" ? planning : last;
    if (!target) continue;
    const b = line.match(/Buffers: shared (.*)$/);
    if (b) {
      const n = numbers(b[1]);
      target.hit = n.hit || 0;
      target.read = n.read || 0;
    }
    const io = line.match(/I\/O Timings: shared read=([\d.]+)/);
    if (io) target.ioReadMs = +io[1];
  }
  const num = (re) => {
    const l = lines.find((x) => re.test(x));
    return l ? +l.match(/[\d.]+/)[0] : 0;
  };
  return {
    tree: root.children[0],
    planning,
    execMs: num(/^Execution Time/),
    planMs: num(/^Planning Time/),
  };
}

export function tagIndexes(node, indexes) {
  if (node.using)
    node.index = indexes.find((ix) => ix.name === node.using) || null;
  node.children.forEach((ch) => tagIndexes(ch, indexes));
}

// Seed, empty the buffer cache (pg_buffercache_evict_all), turn on track_io_timing, run, parse.
// db must be a PGlite instance created with the pg_buffercache extension.
export async function runPlan(db, scale) {
  await db.exec(seedSql(scale));
  await db.exec(`CHECKPOINT; CREATE EXTENSION IF NOT EXISTS pg_buffercache;`);
  await db.query(`SELECT * FROM pg_buffercache_evict_all()`);
  await db.exec(`SET track_io_timing = on;`);
  const res = await db.query(`EXPLAIN (ANALYZE, BUFFERS) ${QUERY}`);
  const lines = res.rows.map((r) => r["QUERY PLAN"]);
  const { rows: indexes } = await db.query(INDEX_SQL);
  const {
    rows: [v],
  } = await db.query("SELECT version()");
  const parsed = parsePlan(lines);
  tagIndexes(parsed.tree, indexes);
  return {
    query: QUERY,
    lines,
    ...parsed,
    version: (v.version.match(/PostgreSQL [\d.]+/) || [v.version])[0],
    scale,
  };
}
