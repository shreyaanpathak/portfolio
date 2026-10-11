/* PROJECTS: research leads. Each research thread is its own card, a photo above and the work below; a theme can
   replace the photo (SKIN.card) or treat it (SKIN.photo), and a takeover can redraw them all (SITE.projects.draw).
   init() receives the page's shared context from page/main.js. */
export default function init({ $, pic, esc, C, SKIN, SITE }) {
  // research leads: each research thread is its own card (shared with the terminal and the résumé: shared/data.js)
  function drawProjects(list, shown = false) {
    $("#bento").innerHTML = list
      .map(
        (p, i) => `
    <article class="card ${p.cls} rv${shown ? " in" : ""}" data-p="${i}"${i === 0 ? " data-intro-fragment" : ""}>
      <div class="media">${(SKIN.card && SKIN.card(p, i)) || `<img src="${pic(p.seed, p.cls === "a" ? 900 : 800, p.cls === "a" ? 1000 : 520)}" alt="" loading="lazy" crossorigin="anonymous">`}</div>
      <div class="body">${p.kind ? `<span class="kind">${esc(p.kind)}</span>` : ""}<h3>${esc(p.name)}</h3><p>${esc(p.body)}</p><div class="meta">${p.stack.map((s) => `<span>${esc(s)}</span>`).join("")}</div></div>
    </article>`,
      )
      .join("");
    if (SKIN.photo)
      $("#bento")
        .querySelectorAll(".media img")
        .forEach((img) =>
          img.complete && img.naturalWidth
            ? SKIN.photo(img)
            : img.addEventListener("load", () => SKIN.photo(img), {
                once: true,
              }),
        );
  }
  drawProjects(C.projects);
  SITE.projects = { draw: (list) => drawProjects(list, true) };
}
