/* THE WHITE ROOM, the entrance: a blinding white light, too bright to see anything in, that slowly comes down
   until the room is there: first the dark bezels of the monitors as faint shapes in the glare, then the wall's seams,
   then everything. */
export async function enter(api) {
  const el = document.createElement("div");
  el.className = "wr-enter";
  el.setAttribute("aria-hidden", "true");
  el.innerHTML = '<i class="glare"></i><i class="bloom"></i>';
  document.body.appendChild(el);
  api.uncover();
  const glare = el.querySelector(".glare"),
    bloom = el.querySelector(".bloom");
  // the page is blown out behind it, and comes back into exposure as the light comes down
  const page = [...document.querySelectorAll("main, .nav")];
  page.forEach((p) =>
    p.animate(
      [
        { filter: "brightness(3.2) contrast(.45) blur(3px)" },
        { filter: "brightness(1.6) contrast(.75) blur(1px)", offset: 0.55 },
        { filter: "none" },
      ],
      { duration: 2600, easing: "cubic-bezier(.3,0,.2,1)" },
    ),
  );
  bloom.animate(
    [
      { opacity: 1, transform: "scale(1)" },
      { opacity: 0, transform: "scale(1.6)" },
    ],
    { duration: 2400, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" },
  );
  await glare
    .animate(
      [
        { opacity: 1 },
        { opacity: 1, offset: 0.18 },
        { opacity: 0.55, offset: 0.5 },
        { opacity: 0 },
      ],
      { duration: 2600, easing: "cubic-bezier(.45,0,.25,1)", fill: "forwards" },
    )
    .finished.catch(() => {});
  el.remove();
}
