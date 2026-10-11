/* AGENT SMITH, his world: his code falling through the dark behind the page, spelling SMITH (smith/world.js; the
   rain fight's 3D street behind the page is switched off there: the fight has its own), and the page on dark glass in
   front of it, in his green. During the takeover (events/smith/) this is where he lives; after
   he's beaten it is the one place his remains are left. The palette and the glass are smith.css. */
(() => {
  const SKIN = (window.SKIN = window.SKIN || {});
  // the entrance (rain, then lightning): every load of this world plays it (matrix/grid.js)
  SKIN.fx = Object.assign(SKIN.fx || {}, {
    arrival: (api) => import("./smith/enter.js").then((m) => m.enter(api)),
    code: { head: "#DCFFE6", rgb: "80,190,110", glow: "#3E8A57" },
  });
  SKIN.id = "smith";
  SKIN.sound = { bed: "rain", vol: 0.4, enter: "thunder" }; // (his downpour; arriving, the entrance's thunder: page/sound.js)
  // a few lines in his voice; the rest of the page is left as it is, read in his light
  SKIN.copy = {
    "#experience h2": "Experience. <em>Inevitable.</em>",
    "#faq h2": "Why do you <em>persist?</em>",
  };
  SKIN.mount = function mount() {
    if (window.top !== window) return;
    import("./smith/world.js")
      .then((m) => m.mount())
      .catch((e) => console.error("smith: world failed", e));
    // after the mainframe, he's waiting here: the fight (events/fight/)
    import("../events/fight/call.js")
      .then((m) => m.run())
      .catch((e) => console.error("smith: the fight failed", e));
  };
})();
