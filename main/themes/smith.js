/* AGENT SMITH, his world (the palette is smith.css; the takeover is events/smith/, over any world). */
(() => {
  const SKIN = window.SKIN = window.SKIN || {};
  // the entrance (rain, then lightning): every load of this world plays it (matrix/grid.js)
  SKIN.fx = Object.assign(SKIN.fx || {}, {arrival:api => import('./smith/enter.js').then(m => m.enter(api))});
  SKIN.id = 'smith';
})();
