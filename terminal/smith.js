/* AGENT SMITH, in the terminal. Typing root is the one thing on the site that hands the system to whoever asks;
   Smith is the one who answers.
   Act 1, contact: root asks for confirmation; on y the monitor goes quiet, one line types itself slowly (Hello, <name>.),
   the green turns sickly, a pair of sunglasses reflects in the glass for a beat, "You shouldn't have done that…",
   the screen switches itself off, and you're thrown back to the main page, which is his world now (Agent Smith).
   Act 4, you: once most of the page is his, so is the terminal: the prompt is smith@matrix:~$, whoami answers
   "Smith. Obviously.", help lists one command, smith, and smith gives away the only hint: the gold.
   After he's gone: the terminal says it is done, once.
   The story's state is STATE.story (shared/state.js): smith.act is 0 (not yet), 2 to 7 (the acts), or 'done'. */
(() => {
  const T = window.TERMINAL,
    S = window.STATE;
  if (!T || !S) return;
  const { print, typeLine, wait, ME } = T;
  const name = () => (ME && ME.name) || "stranger";
  const story = () => S.story.load().smith;
  const saveMe = () => {
    try {
      localStorage.setItem("architect.v1", JSON.stringify(T.ME));
    } catch {
      /* storage is blocked (a private window): go on without it */
    }
  };

  /* ---------- Act 1: contact ---------- */
  T.onRoot = () => {
    const sm = story();
    if (sm.act === "done") {
      print("root answers to no one now.", "dim");
      return print("it is done.", "hi");
    }
    if (sm.act >= 2) {
      return typeLine(
        `You already let me in, ${name()}. Go back and watch.`,
        "smith-line",
      );
    }
    print(
      "it gives everything on this machine to whoever asks. it cannot be taken back.",
      "danger",
    );
    print('are you sure? <span class="hi">y</span>/N', "dim");
    T.ask(contact, "good. some doors should stay shut.");
  };
  async function contact() {
    T.input.disabled = true;
    T.form.hidden = true;
    if (ME) {
      ME.found = Object.assign({}, ME.found, { root: true });
      saveMe();
    }
    print("granting root…", "dim");
    await wait(900);
    // the monitor goes quiet
    T.out.classList.add("quiet");
    await wait(700);
    T.out.innerHTML = "";
    T.out.classList.remove("quiet");
    await wait(1400);
    document.body.classList.add("smith"); // the green turns sickly, darker
    await slowLine(`Hello, ${name()}.`, 110);
    await wait(900);
    await reflection(); // his sunglasses, in the glass, for a beat
    await wait(300);
    await slowLine("You shouldn’t have done that…", 70);
    await wait(1300);
    // it switches itself off, and you're back in the tunnels, to watch him take them (main/events/smith/main.js)
    T.screen.classList.remove("on");
    T.screen.classList.add("off");
    S.themes.set("depth");
    S.story.patch((v) => {
      v.smith = {
        act: 2,
        worlds: {},
        at: Date.now(),
        started: Date.now(),
        away: 0,
      };
    });
    try {
      sessionStorage.setItem("smith.corrupt", "1");
    } catch {
      /* storage is blocked (a private window): go on without it */
    }
    await wait(1500);
    location.href = "../main/";
  }
  async function slowLine(text, ms) {
    const d = document.createElement("div");
    d.className = "smith-line";
    T.out.appendChild(d);
    for (let i = 1; i <= text.length; i++) {
      d.textContent = text.slice(0, i);
      await wait(ms + Math.random() * ms * 0.4);
    }
  }
  // a pair of dark lenses reflected in the CRT glass, sliding across and gone
  async function reflection() {
    const g = document.createElement("div");
    g.className = "smith-shades";
    g.setAttribute("aria-hidden", "true");
    g.innerHTML = `<svg viewBox="0 0 240 70"><defs><linearGradient id="smL" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9fb4a6" stop-opacity=".5"/><stop offset=".4" stop-color="#0b0f0c" stop-opacity=".2"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient></defs>
      <path d="M8 18Q60 6 104 16L108 30Q104 58 64 60Q18 60 10 34Z" fill="#000" opacity=".82"/><path d="M232 18Q180 6 136 16L132 30Q136 58 176 60Q222 60 230 34Z" fill="#000" opacity=".82"/>
      <path d="M104 18Q120 12 136 18" fill="none" stroke="#000" stroke-width="5" opacity=".8"/>
      <path d="M20 22Q56 12 92 20L70 40Z" fill="url(#smL)"/><path d="M148 20Q184 12 220 22L198 40Z" fill="url(#smL)"/></svg>`;
    T.screen.appendChild(g);
    await wait(30);
    g.classList.add("on");
    await wait(1600);
    g.classList.remove("on");
    await wait(700);
    g.remove();
  }

  /* ---------- Act 4: the terminal is his ---------- */
  const sm = story();
  if (typeof sm.act === "number" && sm.act >= 4) {
    document.body.classList.add("smith");
    T.setPrompt("smith@matrix:~$");
    setTimeout(
      () => print("connected to bus0 as smith. obviously.", "smith-line"),
      900,
    );
    T.intercept = (cmd) => {
      if (cmd === "help") {
        print(
          `  <span class="hi">${"smith".padEnd(10)}</span>the only command there is`,
        );
        return true;
      }
      if (cmd === "whoami") {
        typeLine("Smith. Obviously.", "smith-line");
        return true;
      }
      if (cmd === "smith") {
        typeLine(
          "there is one program I cannot read. gold. go and look at it while you still can.",
          "smith-line",
        );
        return true;
      }
      if (cmd === "resume") {
        print("…", "smith-line");
        T.leave("../resume/");
        return true;
      }
      if (cmd === "exit" || cmd === "clear" || cmd === "keymaker") return false; // (the owner's key still works: keymaker, keymaker reset)
      if (cmd === "reset") {
        typeLine(
          `Nothing you do here can be undone, ${name()}. Not anymore.`,
          "smith-line",
        );
        return true;
      }
      typeLine(`That's mine now, ${name()}.`, "smith-line");
      return true;
    };
  }
  /* ---------- after: it is done ---------- */
  if (sm.act === "done" && !sm.said) {
    setTimeout(() => {
      print("it is done.", "hi");
      S.story.patch((v) => {
        v.smith.said = true;
      });
    }, 1400);
  }
})();
