/* SIMD: a register file. Each 64-bit lane holds the first 8 bytes of its text (ASCII,
   little-endian), and zmm0 holds the true lane-wise sum. SIMD runs one vpaddq across all
   four lanes; the scalar loop runs six instructions per lane.
   init() receives the page's shared context from page/main.js. */
export default function init({ $, once, sleep, esc, C, SITE }) {
  let FIELDS = C.now.fields,
    DATA = [C.now.learning, C.now.building, C.now.shipping]; // lane 0..3 of each register
  const M64 = (1n << 64n) - 1n;
  const qword = (s) => {
    const b = (s + "        ").slice(0, 8);
    let v = 0n;
    for (let k = 7; k >= 0; k--) v = (v << 8n) | BigInt(b.charCodeAt(k) & 255);
    return v;
  };
  const hex64 = (v) => {
    const h = v.toString(16).toUpperCase().padStart(16, "0");
    return h.slice(0, 8) + " " + h.slice(8);
  };
  let VALS;
  const ORDER = [3, 2, 1, 0]; // registers are drawn high lane first, like the bit numbering
  const bars = [...document.querySelectorAll("#simd .bar")];
  // the registers hold the real bytes of their text; zmm0 is the true sum (a takeover can load new lanes: SITE.simd.load)
  function loadLanes() {
    VALS = [DATA[0].map(qword), DATA[1].map(qword)];
    VALS.push(VALS[0].map((v, i) => (v + VALS[1][i]) & M64));
    $("#ruler").innerHTML = ORDER.map(
      (i) =>
        `<span><b>lane ${i} · ${esc(FIELDS[i])}</b><em>${i * 64 + 63}:${i * 64}</em></span>`,
    ).join("");
    bars.forEach((bar, r) => {
      bar.innerHTML = ORDER.map(
        (i) =>
          `<div class="reg-lane" data-l="${i}"><code>00000000 00000000</code><span>${esc(DATA[r][i])}</span></div>`,
      ).join("");
    });
  }
  $("#alus").innerHTML = ORDER.map(
    (i) => `<div class="alu" data-l="${i}"><b>+ ${i}</b></div>`,
  ).join("");
  loadLanes();
  const laneEl = (r, i) => bars[r].querySelector(`[data-l="${i}"]`),
    aluEl = (i) => $(`#alus [data-l="${i}"]`);
  const ASM = {
    simd: [
      ["vmovdqu64", "zmm1, [learning]"],
      ["vmovdqu64", "zmm2, [building]"],
      ["vpaddq", "zmm0, zmm1, zmm2"],
      ["vmovdqu64", "[shipping], zmm0"],
    ],
    scalar: [
      [".loop:"],
      ["mov", "rax, [learning+rcx*8]"],
      ["add", "rax, [building+rcx*8]"],
      ["mov", "[shipping+rcx*8], rax"],
      ["inc", "rcx"],
      ["cmp", "rcx, 4"],
      ["jne", ".loop"],
    ],
  };
  let mode = "simd",
    runId = 0;
  function drawAsm() {
    let n = 0;
    $("#asm").innerHTML = ASM[mode]
      .map(([k, ops]) =>
        ops === undefined
          ? `<div class="l lbl"><span></span>${k}</div>`
          : `<div class="l"><span class="n">${++n}</span><span><span class="k">${k.padEnd(10)}</span>${ops}</span></div>`,
      )
      .join("");
    $("#asmMode").textContent = mode === "simd" ? "AVX-512" : "x86-64 scalar";
  }
  const pcTo = (n) =>
    [...document.querySelectorAll("#asm .l:not(.lbl)")].forEach((l, i) =>
      l.classList.toggle("pc", i === n),
    );
  function setLane(r, i, full) {
    const el = laneEl(r, i);
    el.classList.toggle("full", full);
    el.querySelector("code").textContent = full
      ? hex64(VALS[r][i])
      : "00000000 00000000";
  }
  const fire = (els, on) => els.forEach((e) => e.classList.toggle("fire", on));
  async function run() {
    const id = ++runId;
    const alive = () => id === runId;
    for (let r = 0; r < 3; r++)
      for (let i = 0; i < 4; i++) setLane(r, i, false);
    let retired = 0;
    const count = () =>
      ($("#cycles").innerHTML = `<b>${retired}</b> instructions retired`);
    count();
    await sleep(300);
    if (!alive()) return;
    if (mode === "simd") {
      const lanes = (r) => [0, 1, 2, 3].map((i) => laneEl(r, i));
      pcTo(0);
      [0, 1, 2, 3].forEach((i) => setLane(0, i, true));
      fire(lanes(0), true);
      retired++;
      count();
      await sleep(650);
      fire(lanes(0), false);
      if (!alive()) return;
      pcTo(1);
      [0, 1, 2, 3].forEach((i) => setLane(1, i, true));
      fire(lanes(1), true);
      retired++;
      count();
      await sleep(650);
      fire(lanes(1), false);
      if (!alive()) return;
      pcTo(2);
      fire([0, 1, 2, 3].map(aluEl), true);
      await sleep(350);
      [0, 1, 2, 3].forEach((i) => setLane(2, i, true));
      fire(lanes(2), true);
      retired++;
      count();
      await sleep(750);
      fire([0, 1, 2, 3].map(aluEl), false);
      fire(lanes(2), false);
      if (!alive()) return;
      pcTo(3);
      fire(lanes(2), true);
      retired++;
      count();
      await sleep(450);
      fire(lanes(2), false);
      $("#cycles").innerHTML =
        "<b>4</b> instructions retired · 4 lanes per add";
    } else {
      for (let i = 0; i < 4 && alive(); i++) {
        pcTo(0);
        setLane(0, i, true);
        fire([laneEl(0, i)], true);
        retired++;
        count();
        await sleep(260);
        fire([laneEl(0, i)], false);
        pcTo(1);
        setLane(1, i, true);
        fire([laneEl(1, i), aluEl(i)], true);
        retired++;
        count();
        await sleep(300);
        fire([laneEl(1, i), aluEl(i)], false);
        pcTo(2);
        setLane(2, i, true);
        fire([laneEl(2, i)], true);
        retired++;
        count();
        await sleep(260);
        fire([laneEl(2, i)], false);
        for (let k = 3; k < 6; k++) {
          pcTo(k);
          retired++;
          count();
          await sleep(110);
        }
      }
      if (alive())
        $("#cycles").innerHTML =
          "<b>24</b> instructions retired · 1 lane per add. SIMD did it in 4.";
    }
    pcTo(-1);
  }
  document.querySelectorAll(".seg button").forEach((b) =>
    b.addEventListener("click", () => {
      if (mode === b.dataset.m) return;
      mode = b.dataset.m;
      document
        .querySelectorAll(".seg button")
        .forEach((x) => x.classList.toggle("on", x === b));
      runId++;
      drawAsm();
      run();
    }),
  );
  drawAsm();
  SITE.simd = {
    load(fields, learning, building, shipping) {
      FIELDS = fields;
      DATA = [learning, building, shipping];
      runId++;
      loadLanes();
    },
    run,
  };
  $("#run").addEventListener("click", run);
  once($("#simd"), () => setTimeout(run, 400), 0.5);
}
