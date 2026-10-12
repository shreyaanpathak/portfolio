/* FAQ = KV CACHE, PagedAttention style. A pool of 24 physical blocks of 4 tokens, handed out
   from a scattered free list. The system prompt's blocks are shared by every answer. Opening
   a question prefills the prompt in one pass, then decodes the answer one token at a time,
   each token reading every cached K/V before it. When the pool runs out, the least recently
   used answer is evicted and has to be recomputed next time.
   init() receives the page's shared context from page/main.js. */
export default function init({ $, reduce, sleep, esc, C, SKIN, SITE }) {
  let FAQ = C.faq;
  const SYS = SKIN.sysPrompt || [
    "<s>",
    "You",
    "are",
    C.name.split(" ")[0] + "'s",
    "portfolio.",
    "Answer",
    "in",
    "brief.",
  ];
  const NB = 24,
    BS = 4;
  const free = [
    9, 3, 14, 6, 21, 0, 17, 11, 4, 19, 8, 23, 1, 15, 12, 5, 20, 2, 10, 16, 7,
    22, 13, 18,
  ]; // scattered on purpose
  const pool = Array(NB).fill(null),
    seqs = {};
  let sysB = null,
    clock = 0,
    hits = 0,
    reused = 0,
    evictions = 0;
  const blocksEl = $("#blocks"),
    faqEl = $("#faqList");
  blocksEl.innerHTML = Array.from(
    { length: NB },
    (_, b) =>
      `<div class="kb"><div class="kh"><span>#${String(b).padStart(2, "0")}</span><span class="own">free</span></div><div class="kt"></div></div>`,
  ).join("");
  const kb = (b) => blocksEl.children[b];
  function drawB(b) {
    const p = pool[b],
      el = kb(b);
    el.classList.toggle("sys", !!p && p.owner === "sys");
    el.classList.toggle("used", !!p && p.owner !== "sys");
    el.querySelector(".own").textContent = !p
      ? "free"
      : p.owner === "sys"
        ? `prompt ×${Object.keys(seqs).length}`
        : "Q" + (p.owner + 1);
    el.querySelector(".kt").innerHTML = p
      ? p.toks.map((t) => `<div>${esc(t)}</div>`).join("")
      : "";
  }
  function flash(bs, cls, ms) {
    bs.forEach((b) => {
      const el = kb(b);
      el.classList.remove(cls);
      void el.offsetWidth;
      el.classList.add(cls);
      setTimeout(() => el.classList.remove(cls), reduce ? 300 : ms);
    });
  }
  function kstats() {
    $("#kHit").textContent = hits;
    $("#kTok").textContent = reused;
    $("#kEv").textContent = evictions;
    $("#kFreeH").textContent = `${free.length} free`;
    if (sysB) sysB.forEach(drawB);
  }
  const qaParts = (i) => {
    const el = faqEl.children[i];
    return {
      txt: el.querySelector(".txt"),
      badge: el.querySelector(".badge"),
      btab: el.querySelector(".btab"),
    };
  };
  function drawTab(i) {
    const s = seqs[i],
      { btab } = qaParts(i);
    btab.classList.remove("gone");
    btab.innerHTML =
      "block table" +
      (sysB || []).map((b) => `<i class="s">${b}</i>`).join("") +
      (s ? s.blocks.map((b) => `<i>${b}</i>`).join("") : "");
  }
  function evict() {
    if (SITE.faq && SITE.faq.noEvict) return false; // a takeover that is never evicted
    const v = Object.entries(seqs)
      .filter(([, s]) => s.state === "done")
      .sort((a, b) => a[1].used - b[1].used)[0];
    if (!v) return false;
    const [vi, vs] = v;
    delete seqs[vi];
    evictions++;
    vs.blocks.forEach((b) => {
      pool[b] = null;
      drawB(b);
      flash([b], "evict", 900);
      free.push(b);
    });
    const { badge, btab } = qaParts(+vi);
    badge.className = "badge gone";
    badge.textContent = "evicted (least recently used), recomputes next time";
    btab.classList.add("gone");
    kstats();
    return true;
  }
  function alloc(owner) {
    if (!free.length && !evict()) return -1;
    const b = free.shift();
    pool[b] = { owner, toks: [] };
    drawB(b);
    return b;
  }
  const drawFaq = () => {
    faqEl.innerHTML = FAQ.map(
      ([
        q,
      ]) => `<div class="qa"><button class="q" type="button" aria-expanded="false">${esc(q)}<i class="ph ph-plus"></i></button>
    <div class="a"><div class="txt"></div><div class="meta"><span class="badge"></span><span class="btab"></span></div></div></div>`,
    ).join("");
  };
  drawFaq();
  async function openQA(i) {
    const [q, ans] = FAQ[i],
      { txt, badge } = qaParts(i),
      s = seqs[i];
    if (s && s.state === "busy") return;
    if (s) {
      // still resident: every K/V is already in its blocks
      s.used = ++clock;
      hits++;
      reused += SYS.length + s.ntok;
      txt.textContent = ans;
      badge.className = "badge hit";
      badge.innerHTML = `<i class="ph ph-lightning"></i> cache hit: ${SYS.length + s.ntok} tokens of K/V already in blocks`;
      drawTab(i);
      flash([...sysB, ...s.blocks], "hit", 1100);
      kstats();
      return;
    }
    const S = (seqs[i] = { blocks: [], used: ++clock, state: "busy", ntok: 0 });
    txt.textContent = "";
    badge.className = "badge run";
    // PREFILL: the system prompt (shared blocks) and the question, all in one pass
    const sysHit = !!sysB;
    if (!sysB) {
      sysB = [];
      for (let k = 0; k < SYS.length; k += BS) {
        const b = alloc("sys");
        pool[b].toks = SYS.slice(k, k + BS);
        sysB.push(b);
        drawB(b);
      }
      flash(sysB, "write", 600);
    } else {
      reused += SYS.length;
      flash(sysB, "hit", 900);
    }
    const qt = q.split(" ");
    let cur = -1;
    for (const t of qt) {
      if (cur < 0 || pool[cur].toks.length >= BS) {
        cur = alloc(i);
        if (cur < 0) break;
        S.blocks.push(cur);
      }
      pool[cur].toks.push(t);
      S.ntok++;
    }
    S.blocks.forEach(drawB);
    flash(S.blocks, "write", 600);
    drawTab(i);
    kstats();
    badge.textContent = `prefill: ${SYS.length + qt.length} prompt tokens in one pass${sysHit ? `, ${SYS.length} of them shared from cache` : ""}`;
    await sleep(900);
    // DECODE: one token at a time, each reading every cached K/V before it
    const at = ans.split(" ");
    for (let k = 0; k < at.length; k++) {
      if (
        cur < 0 ||
        !pool[cur] ||
        pool[cur].owner !== i ||
        pool[cur].toks.length >= BS
      ) {
        cur = alloc(i);
        if (cur >= 0) {
          S.blocks.push(cur);
          drawTab(i);
        }
      }
      if (cur >= 0) {
        pool[cur].toks.push(at[k]);
        drawB(cur);
        flash([...sysB, ...S.blocks.slice(0, -1)], "read", 160);
        flash([cur], "write", 260);
      }
      S.ntok++;
      badge.textContent = `decode: token ${k + 1} of ${at.length}, attends to ${SYS.length + S.ntok - 1} cached K/V`;
      const sp = document.createElement("span");
      sp.className = "tk new";
      sp.textContent = (k ? " " : "") + at[k];
      txt.appendChild(sp);
      setTimeout(() => sp.classList.remove("new"), 300);
      kstats();
      await sleep(75);
    }
    S.state = "done";
    S.used = ++clock;
    badge.className = "badge";
    badge.textContent = `generated ${at.length} tokens · ${S.blocks.length} own blocks + ${sysB.length} shared`;
  }
  faqEl.addEventListener("click", (e) => {
    const btn = e.target.closest("button.q");
    if (!btn) return;
    const qa = btn.closest(".qa"),
      i = [...faqEl.children].indexOf(qa),
      open = !qa.classList.contains("open");
    qa.classList.toggle("open", open);
    btn.setAttribute("aria-expanded", String(open));
    if (open) openQA(i);
  });
  kstats();
  // a takeover can rewrite the answers (the questions stay); what's cached stays cached until it's evicted
  // set(list): new answers; anything cached was cached for the old ones, so it's let go (quietly: that's not an eviction)
  SITE.faq = {
    set(list) {
      FAQ = list;
      Object.entries(seqs).forEach(([k, sq]) => {
        if (sq.state !== "done") return;
        sq.blocks.forEach((b) => {
          pool[b] = null;
          drawB(b);
          free.push(b);
        });
        delete seqs[k];
        const { badge, btab, txt } = qaParts(+k);
        badge.className = "badge";
        badge.textContent = "";
        btab.innerHTML = "";
        txt.textContent = "";
        faqEl.children[k].classList.remove("open");
      });
      kstats();
    },
    list: () => FAQ,
    open: openQA,
  };
}
