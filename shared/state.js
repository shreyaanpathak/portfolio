// What this browser remembers about the visitor's journey, shared by every page (main, terminal, résumé, intro, 404).
// Four records of the journey in localStorage, and one preference:
//   architect.v1  the visitor (name, visits, what they've found, kills, deaths), kept by main/matrix/visitor.js
//   themes.v1     {unlocked:[ids], current:id, pending:[ids]}: the worlds they've reached and the one they're in
//                 (pending: unlocked on another page, announced on the main page next time)
//   story.v1      {pod, siege, mainframe, fight, scar, smith:{act, worlds:{id:[section ids]}, clock, next}}: where the
//                 events stand (smith: his takeover, events/smith/main.js; scar: Smith beaten, his gold scar left down
//                 the bus)
//   place.v1      {page, t}: the page they were on last (main, terminal, resume or simulation: each one notes itself);
//                 the front door (index.html) sends a returning visitor back there instead of through the intro again
//   sound.v1      'on' or 'off': the visitor's choice (the speaker button: main/shared/sfx.js). Not chosen yet, it's on,
//                 the site's and the games' (the fight, the siege)
// The terminal's `reset` clears the journey (STATE.forget); the preference stays.
(() => {
  const read = (k) => {
    try {
      return JSON.parse(localStorage.getItem(k)) || null;
    } catch {
      return null;
    }
  };
  const write = (k, v) => {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {
      /* storage is blocked (a private window): go on without it */
    }
  };
  const IDS = [
    "depth",
    "fields",
    "lastcity",
    "room303",
    "white",
    "mobil",
    "city",
    "smith",
    "source",
  ];

  const themes = {
    ids: IDS,
    load() {
      const v = read("themes.v1") || {};
      v.unlocked = [...new Set(["depth", ...(v.unlocked || [])])].filter((id) =>
        IDS.includes(id),
      );
      v.current =
        IDS.includes(v.current) && v.unlocked.includes(v.current)
          ? v.current
          : "depth";
      v.pending = (v.pending || []).filter((id) => IDS.includes(id));
      return v;
    },
    save(v) {
      write("themes.v1", v);
    },
    has(id) {
      return this.load().unlocked.includes(id);
    },
    // returns true if it's new; `announce` leaves it pending so the main page shows its coordinates next time
    unlock(id, announce = false) {
      const v = this.load();
      if (!IDS.includes(id) || v.unlocked.includes(id)) return false;
      v.unlocked.push(id);
      if (announce && !v.pending.includes(id)) v.pending.push(id);
      this.save(v);
      return true;
    },
    set(id) {
      const v = this.load();
      if (!v.unlocked.includes(id)) return false;
      v.current = id;
      this.save(v);
      return true;
    },
    current() {
      return this.load().current;
    },
  };

  const story = {
    load() {
      const v = read("story.v1") || {};
      v.smith = Object.assign({ act: 0, taken: [], at: 0, away: 0 }, v.smith);
      return v;
    },
    save(v) {
      write("story.v1", v);
    },
    patch(fn) {
      const v = this.load();
      fn(v);
      this.save(v);
      return v;
    },
  };

  const PAGES = ["main", "terminal", "resume", "simulation"];
  const place = {
    at(page) {
      if (PAGES.includes(page) && window.top === window)
        write("place.v1", { page, t: Date.now() });
    }, // (not from inside a frame: a preview isn't a visit)
    last() {
      const v = read("place.v1");
      return v && PAGES.includes(v.page) ? v.page : null;
    },
  };

  const sound = {
    on() {
      return { on: true, off: false }[read("sound.v1")] ?? null;
    }, // (null: not chosen)
    set(on) {
      write("sound.v1", on ? "on" : "off");
    },
  };

  const visitor = () => read("architect.v1");
  const tag = (v) =>
    v && typeof v.id === "number"
      ? "0x" + (v.id >>> 16).toString(16).toUpperCase().padStart(4, "0")
      : "0x0000";

  function forget() {
    try {
      ["architect.v1", "themes.v1", "story.v1", "place.v1"].forEach((k) =>
        localStorage.removeItem(k),
      );
      [
        "redpill",
        "mx.awaken",
        "architect.counted",
        "cinematic",
        "travel",
        "smith.arrive",
      ].forEach((k) => sessionStorage.removeItem(k));
    } catch {
      /* storage is blocked (a private window): go on without it */
    }
  }

  window.STATE = { themes, story, place, sound, visitor, tag, forget };
})();
