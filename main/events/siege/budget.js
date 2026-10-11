/* What this machine can take. A first guess from the graphics chip's name (a laptop's integrated Intel or AMD APU, a
   phone's GPU, a software renderer: modest; a dedicated GeForce or Radeon: plenty), then the frame rate decides as
   it goes: below 40 fps the load comes down, above 57 for a while it goes back up. Used by the siege (how many
   Sentinels) and the fight.
     gpu(renderer) -> {name, integrated}
     budget(levels, start) -> {level, value(key), pace(dt) -> changed?}   levels: [{...}, ...] from lightest to heaviest
     tip(root, gpu) shows, once, how to give the browser the faster GPU when it's running on integrated graphics */
export function gpu(renderer) {
  let name = "";
  try {
    const gl = renderer.getContext(),
      e = gl.getExtension("WEBGL_debug_renderer_info");
    name = e
      ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL)
      : gl.getParameter(gl.RENDERER);
  } catch {
    /* the GPU won't say what it is: the default budget */
  }
  const dedicated =
    /NVIDIA|GeForce|RTX|GTX|Quadro|Radeon (RX|Pro)|Radeon\(TM\) RX|Arc\(TM\) A/i.test(
      name,
    );
  const integrated =
    !dedicated &&
    /Intel|Iris|UHD|HD Graphics|Radeon\(TM\) Graphics|Vega|Mali|Adreno|PowerVR|SwiftShader|llvmpipe|Microsoft Basic/i.test(
      name,
    );
  return { name, integrated, dedicated };
}

export function budget(levels, start) {
  let level = Math.max(0, Math.min(levels.length - 1, start));
  const S = { avg: 1 / 60, slow: 0, fast: 0 };
  return {
    get level() {
      return level;
    },
    value: (k) => levels[level][k],
    pace(dt) {
      S.avg += (dt - S.avg) * 0.05;
      S.slow = S.avg > 1 / 40 ? S.slow + dt : 0;
      S.fast = S.avg < 1 / 57 ? S.fast + dt : 0;
      if (S.slow > 1.5 && level > 0) {
        level--;
        S.slow = 0;
        S.avg = 1 / 50;
        return true;
      }
      if (S.fast > 6 && level < levels.length - 1) {
        level++;
        S.fast = 0;
        return true;
      }
      return false;
    },
  };
}

export function tip(root, g) {
  if (!g.integrated) return;
  try {
    if (sessionStorage.getItem("gpu.tip")) return;
    sessionStorage.setItem("gpu.tip", "1");
  } catch {
    /* storage is blocked (a private window): go on without it */
  }
  const el = document.createElement("div");
  el.className = "sg-tip";
  el.setAttribute("role", "note");
  el.innerHTML = `<b>Running on integrated graphics</b><span>If this computer has a faster graphics card, give it to your browser: Windows Settings, Display, Graphics, your browser, High performance. Then restart the browser.</span>`;
  root.appendChild(el);
  requestAnimationFrame(() => el.classList.add("on"));
  setTimeout(() => {
    el.classList.remove("on");
    setTimeout(() => el.remove(), 700);
  }, 9000);
}
