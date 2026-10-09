// The visitor, as the system records them: an anomaly with a name, a tag, visits, the deepest chip they've reached,
// the ways in they've found, and their record against the Sentinels. Kept in this browser (architect.v1), and, when
// hosted.js names a table, shared: the Architect's wall shows the others who've been here.
import {HOSTED} from './hosted.js';

export const store = {
  key:'architect.v1',
  load(){ try { return JSON.parse(localStorage.getItem(this.key)); } catch (e) { return null; } },
  save(v){ try { localStorage.setItem(this.key, JSON.stringify(v)); } catch (e) {} send(v); },
  // you first, then the others on the table, most recently seen first (just you without one, or when it's down)
  async list(){
    const mine = this.load(), out = mine ? [mine] : [];
    if (!HOSTED.url) return out;
    try {
      const r = await rpc('wall', {n:60}, {signal:AbortSignal.timeout(4000)}), rows = r.ok ? await r.json() : [];
      if (Array.isArray(rows)) rows.forEach(x => { const v = x && clean(x.id, x.record); if (v && !out.some(o => o.id === v.id)) out.push(v); });
    } catch (e) {}
    return out;
  },
};
// the table's two doors (docs/visitor-wall.sql): wall(n), the latest n; visit(id, secret, record), yours, which only
// your secret can overwrite. A publishable key goes in apikey alone; an older anon key (a JWT) as the bearer too
const rpc = (fn, body, opts = {}) => fetch(`${HOSTED.url}/rest/v1/rpc/${fn}`, {method:'POST', body:JSON.stringify(body), ...opts,
  headers:{'Content-Type':'application/json', apikey:HOSTED.key, ...(/^eyJ/.test(HOSTED.key) ? {Authorization:`Bearer ${HOSTED.key}`} : {})}});
function secret(){
  try {
    let s = localStorage.getItem('architect.secret');
    if (!s){ s = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); localStorage.setItem('architect.secret', s); }
    return s;
  } catch (e) { return null; }
}
// what goes up: the plain fields the wall shows, only when they've changed, a moment after the last change
const SHARED = ['name', 'first', 'visits', 'deepest', 'found'];
let sendT = 0, sent = '';
function send(v){
  if (!HOSTED.url || !v || typeof v.id !== 'number') return;
  const record = {}; SHARED.forEach(k => { if (v[k] !== undefined) record[k] = v[k]; });
  const json = JSON.stringify(record); if (json === sent) return;
  clearTimeout(sendT);
  sendT = setTimeout(() => { const s = secret(); if (!s) return; sent = json; rpc('visit', {p_id:v.id, p_secret:s, p_record:record}, {keepalive:true}).catch(() => { sent = ''; }); }, 1200);
}
// a record off the table is anyone's: kept only as a few plain fields, a name only if it looks like one
const NAMED = /^[A-Za-z][A-Za-z0-9 .'-]{0,23}$/;
export function clean(id, r){
  id = Number(id); if (!Number.isInteger(id) || id < 0 || id > 4294967295 || !r || typeof r !== 'object') return null;
  const visits = Number(r.visits), first = Number(r.first);
  return {id, name:typeof r.name === 'string' && NAMED.test(r.name) ? r.name : 'Anomaly', first:first > 0 ? first : Date.now(),
    visits:Number.isInteger(visits) && visits > 0 ? Math.min(visits, 1e6) : 1, deepest:CHIPS.includes(r.deepest) ? r.deepest : 'DRAM'};
}
const NAMES = ['Latch', 'Parity', 'Cache', 'Daemon', 'Socket', 'Tensor', 'Shard', 'Relay', 'Strobe', 'Vector', 'Kernel', 'Bitwise', 'Quill', 'Vesper', 'Rune', 'Halcyon', 'Lumen', 'Sable', 'Cinder', 'Moth', 'Wren', 'Glyph', 'Hex', 'Pike', 'Flux', 'Kestrel', 'Onyx', 'Ember', 'Sigil', 'Nonce', 'Mutex', 'Opcode', 'Spline', 'Raster', 'Vesta', 'Ostinato'];
export const CHIPS = ['DRAM', 'CPU', 'PCH', 'DPU', 'SSD', 'NAND', 'GPU', 'NIC'];
export const tag = v => '0x' + (v.id >>> 16).toString(16).toUpperCase().padStart(4, '0');

let ME = null;
// the record, created on first sight; a visit counts once per tab
export function me(){
  if (ME) return ME;
  let v = store.load();
  if (!v || typeof v.id !== 'number'){ const id = crypto.getRandomValues(new Uint32Array(1))[0]; v = {id, name:NAMES[id % NAMES.length], first:Date.now(), visits:0, deepest:'DRAM'}; }
  let counted = false; try { counted = !!sessionStorage.getItem('architect.counted'); sessionStorage.setItem('architect.counted', '1'); } catch (e) {}
  if (!counted) v.visits++;
  v.found = Object.assign({fault:false, follower:false, root:false}, v.found);   // the ways in this visitor has found
  v.last = Date.now(); store.save(v);
  return ME = v;
}
export const save = () => store.save(me());
// the deepest chip the packet has reached, checked every 1.5 s
export function trackDeepest(){
  setInterval(() => {
    const v = me(), on = document.querySelector('main > section.on'), chip = on && on.dataset.chip;
    if (chip && CHIPS.indexOf(chip) > CHIPS.indexOf(v.deepest)){ v.deepest = chip; save(); }
  }, 1500);
}
