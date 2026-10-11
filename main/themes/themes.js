/* THE THEMES: the worlds the main page can be. One is active at a time (index.html's head picks its stylesheet and
   script before anything paints); the rest are reached by finding things on the site. This file is the registry,
   the Navigate button in the nav, the coordinates that come in when a world unlocks (both shown on the navigation
   chart, chart.js), and travelling between worlds.
   A theme is two files, themes/<id>.css and themes/<id>.js. The script runs before page.js and leaves its hooks in
   window.SKIN (see docs/superpowers/specs/theme-contract.md); SKIN.mount() runs once the page and the Matrix layer
   are built. Travelling saves the choice and reloads into the new world, which resolves out of the code.
   State lives in this browser (shared/state.js, themes.v1). */
(() => {
  const ST = window.STATE.themes;
  const LIST = [
    {
      id: "depth",
      name: "Broadcast Depth",
      color: "#4F6F86",
      word: "dirty blue",
      place: "the tunnels, below the ship",
      sentinels: true,
      hint: "Where you start: the main page, before you find anything.",
      coords: [],
    },
    {
      id: "fields",
      name: "The Fields",
      color: "#E0322A",
      word: "red",
      place: "the machines’ power plant",
      sentinels: true,
      hint: "You take the red pill and you stay in Wonderland, and I show you how deep the rabbit hole goes.",
      coords: [
        "pod 7·341·092: seal broken",
        "occupant awake. the fields are on your map.",
        "harvest grid, tower 07, ring 03",
      ],
    },
    {
      id: "lastcity",
      name: "Last City",
      color: "#E6A23C",
      word: "amber",
      place: "the last human city", // (no Sentinels on the page: only the siege has them)
      hint: "Take down the Sentinels tracking you first.",
      coords: [
        "new coordinates received: the last city",
        "signal traced. the last city is on the map.",
        "dock clearance granted: gate 3",
      ],
    },
    {
      id: "room303",
      name: "Room 303",
      color: "#45E07F",
      word: "green",
      place: "the corridor, seen as code",
      hint: "Peer through the cracks in the Matrix and see what’s truly behind.",
      coords: [
        "heart of the city hotel · floor 3",
        "signal traced to room 303",
        "the walls are made of something. now you can read it.",
      ],
    },
    {
      id: "white",
      name: "The White Room",
      color: "#F2F2EE",
      word: "white",
      place: "where the system is designed",
      hint: "Follow the white rabbit…",
      coords: [
        "a door opens in the white wall",
        "version 6 · room coordinates received",
        "you have been expected.",
      ],
    },
    {
      id: "mobil",
      name: "Mobil Ave",
      color: "#9FE3C1",
      word: "mint",
      place: "the station between worlds",
      hint: "Go somewhere that doesn’t exist. A train waits there.",
      coords: [
        "platform 1 · mobil ave",
        "next train: nowhere. it is always on time.",
        "MOBIL reads LIMBO backwards. mostly.",
      ],
    },
    {
      id: "city",
      name: "01",
      color: "#8A6CFF",
      word: "violet",
      place: "the machines’ city",
      hint: "You truly did something dangerous, and all you can ask for is help.",
      coords: [
        "heading locked: 01",
        "storm wall breached. the machine city is on your map.",
        "there is a mainframe here. its door is gold.",
      ],
    },
    {
      id: "smith",
      name: "Agent Smith",
      color: "#3E8A57",
      word: "black and green",
      place: "everywhere, eventually",
      hint: "After the siege, find the gold program and connect to the mainframe.",
      coords: ["he has your coordinates.", "this was always his."],
    },
    {
      id: "source",
      name: "The Source",
      color: "#FFC24A",
      word: "gold",
      place: "the machines’ mainframe",
      hint: "Defeat Smith on his world.",
      coords: [
        "connection to the mainframe: open",
        "the source is on your map.",
        "it is done.",
      ],
    },
  ];
  const byId = (id) => LIST.find((t) => t.id === id);
  const current = window.THEME_ID || ST.current();
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, reduce ? 0 : ms));

  /* ---------- the button in the nav: it opens the navigation chart (chart.js) ---------- */
  function navButton() {
    const host = document.getElementById("themeSwitch");
    if (!host) return;
    const me = byId(current);
    // the mark of where you are (the chart's own icon for this world), in this world's colour
    const mark = window.CHART ? window.CHART.mark(current) : "";
    host.innerHTML = `<button type="button" class="nav-go" aria-haspopup="dialog" title="Navigate"><svg class="nc-mark" viewBox="0 0 24 24" aria-hidden="true" style="--c:${me.color}">${mark}</svg><span>Navigate</span><i class="ph ph-compass"></i></button>`;
    host
      .querySelector(".nav-go")
      .addEventListener("click", () => window.CHART && window.CHART.open());
  }

  /* ---------- travelling: the choice is saved, the page goes to code, and the new world resolves out of it ---------- */
  async function go(id) {
    if (!ST.set(id)) return;
    try {
      sessionStorage.setItem("travel", id);
    } catch {
      /* storage is blocked (a private window): go on without it */
    }
    document.documentElement.classList.add("no-hunt"); // nothing comes for you while you're leaving
    // leaving is a short fade to black; the world you're going to makes its own entrance (matrix/grid.js)
    await fade();
    scrollTo({ top: 0, behavior: "instant" });
    // a real reload into the new world (going to the same address with a #section in it would only scroll, and the
    // old world would carry on under a frozen screen of code)
    history.replaceState(null, "", location.pathname);
    location.reload();
  }
  function fade() {
    const el = document.createElement("div");
    el.className = "th-fade";
    el.setAttribute("aria-hidden", "true");
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add("on"));
    return wait(380);
  }

  /* ---------- new coordinates: a world unlocks ---------- */
  const queue = [];
  let showing = false;
  // unlock(id): remember it and say so here; announce on the next visit if we're mid-event
  function unlock(id, { quiet = false, auto = false } = {}) {
    const fresh = ST.unlock(id);
    if (!fresh) return false;
    if (!quiet) coords(id, auto);
    return true;
  }
  function coords(id, auto = false) {
    queue.push({ id, auto });
    if (!showing) next();
  }
  // each new world comes in on the chart: its coordinates, its place lit, and the choice to go there (one at a time)
  async function next() {
    const job = queue.shift();
    if (!job) {
      showing = false;
      return;
    }
    showing = true;
    const t = byId(job.id);
    if (window.CHART)
      await window.CHART.open({
        to: job.id,
        lines: [...t.coords, ...(job.auto ? [] : ["set a course?"])],
        auto: job.auto,
      });
    next();
  }
  // the operator points somewhere: navigate({to, lines}) opens the chart with that place chosen
  const navigate = (opts) => window.CHART && window.CHART.open(opts);

  /* ---------- mounting the active world ---------- */
  // during Smith's takeover the résumé (the gold he can't copy) glows in the nav
  function resumeLink() {
    const a = document.querySelector('.nav a[href*="resume"]');
    if (!a) return;
    const st = window.STATE.story.load(),
      s = st.smith;
    a.classList.toggle("gold", s.act >= 1 && !s.done);
    // in 01 Machine City, once the siege is won, the machines can be reached: the résumé calls you, and a hint says so
    const call =
      current === "city" &&
      typeof s.act === "number" &&
      s.act >= 2 &&
      st.siege === "won" &&
      st.mainframe !== "done";
    [a, document.getElementById("resumeBtn")].forEach(
      (x) => x && x.classList.toggle("call", call),
    );
    if (call && window.top === window)
      setTimeout(() => {
        const h = document.createElement("div");
        h.className = "th-hint";
        h.setAttribute("role", "status");
        h.innerHTML = `<b>01 · the machines</b><span>there is one program he can’t read. the résumé. connect to the mainframe.</span>`;
        document.body.appendChild(h);
        requestAnimationFrame(() => h.classList.add("on"));
        setTimeout(() => {
          h.classList.remove("on");
          setTimeout(() => h.remove(), 600);
        }, 11000);
      }, 3200);
  }
  function mount() {
    navButton();
    resumeLink();
    const S = window.SKIN || {};
    if (typeof S.mount === "function") {
      try {
        S.mount();
      } catch (e) {
        console.error("theme mount failed", e);
      }
    }
    // worlds unlocked on another page (the 404, the terminal, the résumé) are announced here
    const v = ST.load();
    if (v.pending.length) {
      const p = v.pending.slice();
      v.pending = [];
      ST.save(v);
      setTimeout(() => p.forEach((id) => coords(id)), 2600);
    }
  }

  window.THEMES = {
    list: LIST,
    byId,
    current,
    unlock,
    coords,
    navigate,
    go,
    mount,
    has: (id) => ST.has(id),
    allows: (what) => !!(byId(current) || {})[what],
  };
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", mount);
  else setTimeout(mount);
})();
