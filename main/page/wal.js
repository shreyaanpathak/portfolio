/* WAL: experience as a write-ahead log, every record made durable before the next goes in. The final checkpoint is
   where the log continues, on LinkedIn, with the published papers. A theme re-voices it with SKIN.wal.
   init() receives the page's shared context from page/main.js. */
export default function init({ $, reduce, once, esc, C, SKIN, SITE }) {
  const WAL = C.wal,
    WS = Object.assign(
      {
        sync: "fsync ok",
        lsn: (n) => "LSN " + String(n).padStart(4, "0"),
        ckpt: "CHECKPOINT",
        title: (n) =>
          `${n} records durable. The rest of the log lives on LinkedIn.`,
        d: "Three published papers are in it too:",
        more: "Read the rest of the log",
      },
      SKIN.wal || {},
    );
  const walEl = $("#wal"),
    lsn = WS.lsn;
  function drawWal(recs) {
    walEl.innerHTML =
      recs
        .map(
          (r, i) =>
            `<div class="rec"${i === recs.length - 1 ? " data-intro-fragment" : ""}><div class="lsn"><b>${lsn(i + 1)}</b> · ${esc(r.yr)}</div><div class="title">${esc(r.t)}</div><div class="d">${esc(r.d)}</div><div class="sync">${WS.sync}</div></div>`,
        )
        .join("") +
      `<div class="rec ckpt"><div class="lsn"><b>${lsn(recs.length + 1)}</b> · ${WS.ckpt}</div>
          <div class="title">${WS.title(recs.length)}</div>
          <div class="d">${WS.d}</div>
          <ul class="pubs">${C.publications.map((t) => `<li><i class="ph ph-file-text"></i><span>${esc(t)}</span></li>`).join("")}</ul>
          <a class="btn btn-primary" href="${C.linkedin}" rel="noopener"><i class="ph ph-linkedin-logo"></i> ${WS.more}</a>
        </div>`;
  }
  drawWal(WAL);
  SITE.wal = {
    draw: (recs) => {
      drawWal(recs);
      replayWal();
    },
  };
  function replayWal() {
    const recs = [...walEl.querySelectorAll(".rec")];
    recs.forEach((r) => r.classList.remove("in"));
    recs.forEach((r, i) =>
      setTimeout(() => r.classList.add("in"), reduce ? 0 : 120 + i * 160),
    );
  }
  once(walEl, replayWal, 0.15);
  $("#walReplay").addEventListener("click", replayWal);
}
