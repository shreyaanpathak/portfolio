/* THE FIGHT, the film's last chapter (film.js runs it; ctx is its world):
     11 the end   he stands over you and freezes; the flashes; his last words and yours, the film's (paraphrased),
                  "Everything that has a beginning has an end" among them; the DRAM spells it out; one button: Let him
                  in; as he takes you, his "Is it over?", and as the light breaks, "No. It isn't fair." Then the burn (burn.js), unchanged: he takes you, the gold
                  cracks out of the black, and every Smith burns away, the near ones and the crowd. */
const turnTo = (f, p) => Math.atan2(p.x - f.pos.x, p.z - f.pos.z);

export const end = {
  name: "the end",
  async setup(c) {
    const { you, him, V, Z0, combat } = c,
      yf = you.fighter,
      hf = him.fighter;
    if (c.sets.crater) c.sets.crater.open();
    you.at(V(0, 0, Z0 + 13), Math.PI);
    combat.start(yf, "down");
    you.pitch = 0.9;
    him.at(V(0, 0, Z0 + 11.8), 0);
    hf.yaw = turnTo(hf, yf.pos);
    combat.start(hf, "idle");
    c.free = false;
    c.bars(false);
    c.ai.stop();
    you.lock(null);
    c.ST.storm.level(0.4);
  },
  async play(c) {
    const { you, him, combat, H } = c,
      yf = you.fighter,
      hf = him.fighter;
    // he stands over you; you get up to meet him, and he freezes
    await c.wait(1.2);
    combat.start(yf, "get_up");
    await c.wait(1.05);
    combat.start(yf, "stance");
    you.pitch = 0;
    you.at(yf.pos, turnTo(yf, hf.pos));
    combat.start(hf, "stance");
    await c.wait(0.6);
    hf.scale = 0;
    c.mark("freeze"); // he stops dead
    // the flashes
    for (const k of [0.5, 0.8, 0.35]) {
      c.flash(k, 260);
      await c.wait(0.45);
    }
    hf.scale = 1;
    // his last words and yours (R3 1:50 to 2:40, paraphrased)
    await c.say("Wait. I've seen this. This is it. You, there. Me, here.", {
      ms: 1000,
    });
    await c.say(`Everything that has a beginning has an end, ${c.name}.`, {
      ms: 1200,
    });
    c.mark("words");
    await c.say("Why did I say that? This isn't right.", { ms: 900 });
    await c.say("What are you afraid of?", { you: true, ms: 900 });
    await c.say("It's a trick.", { ms: 800 });
    await c.say("You were right. You were always right. It was inevitable.", {
      you: true,
      ms: 1000,
    });
    // the DRAM, and the one button
    H.dram(`It ends now, ${c.name}.`);
    c.mark("dram");
    try {
      if (document.pointerLockElement) document.exitPointerLock();
    } catch {
      /* the pointer wasn't locked: nothing to undo */
    }
    c.controls.hold(true);
    await H.letIn();
    c.mark("let");
    // as he takes you, and as the light breaks
    c.say("Is it over?", { ms: 1400 }).catch(() => {});
    setTimeout(() => H.say("No. It isn't fair.", { ms: 1800 }), 4200);
    // the burn: he takes you, and everything burns
    const { burn } = await import("../burn.js");
    const ALL = [
      {
        near: true,
        mode: "fight",
        pos: hf.pos,
        gone: false,
        s: {
          set() {},
          punch() {
            combat.start(hf, "palm");
          },
          burn: him.body.burn,
          root: him.body.root,
        },
      },
    ];
    const me = { pos: yf.pos, shake: 0 },
      B = {};
    c.burnB = B;
    const fire = c.sound.loop("fire", { vol: 0.5 }); // (the street burning like paper)
    await burn({
      THREE: c.THREE,
      root: c.root,
      H,
      U: c.U,
      scene: c.scene,
      camera: c.camera,
      ST: c.ST,
      FX: c.FX,
      ALL,
      me,
      pointer: c.pointer,
      reduce: c.reduce,
      B,
      name: c.name,
      crowd: c.crowd,
    });
    fire.stop(2.5);
    c.mark("burned");
  },
};

export const CHAPTERS = [end];
