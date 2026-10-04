// The visitor, as the system records them: an anomaly with a name, a tag, visits, the deepest chip they've reached,
// the ways in they've found, and their record against the Sentinels. Kept in this browser (architect.v1).
// To share the Architect's wall between visitors, give `store` a hosted table with the same load/save/list shape.
export const store = {
  key:'architect.v1',
  load(){ try { return JSON.parse(localStorage.getItem(this.key)); } catch (e) { return null; } },
  save(v){ try { localStorage.setItem(this.key, JSON.stringify(v)); } catch (e) {} },
  async list(){ const v = this.load(); return v ? [v] : []; },
};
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
