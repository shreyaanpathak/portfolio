/* THE SOURCE, the entrance: darkness, and a door in the middle of it. A seam of gold light at its edges, then its
   two leaves swing open and the light behind pours out until it fills everything; as it settles, the page is there. */
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export async function enter(api) {
  const el = document.createElement("div");
  el.className = "src-enter";
  el.setAttribute("aria-hidden", "true");
  el.innerHTML =
    '<i class="light"></i><span class="door"><i class="leaf l"></i><i class="leaf r"></i></span><i class="flood"></i>';
  document.body.appendChild(el);
  api.uncover();
  const door = el.querySelector(".door"),
    flood = el.querySelector(".flood"),
    light = el.querySelector(".light");
  door.animate([{ opacity: 0 }, { opacity: 1 }], {
    duration: 350,
    fill: "forwards",
  });
  light.animate([{ opacity: 0 }, { opacity: 0.85 }], {
    duration: 600,
    delay: 250,
    fill: "forwards",
  });
  await wait(600);
  el.querySelectorAll(".leaf").forEach((l) =>
    l.animate(
      [
        { transform: "rotateY(0)" },
        { transform: `rotateY(${l.classList.contains("l") ? 104 : -104}deg)` },
      ],
      { duration: 900, easing: "cubic-bezier(.5,0,.25,1)", fill: "forwards" },
    ),
  );
  flood.animate(
    [
      { opacity: 0, transform: "scale(.25,.6)" },
      { opacity: 1, transform: "scale(1)", offset: 0.75 },
      { opacity: 1, transform: "scale(1.1)" },
    ],
    {
      duration: 1000,
      delay: 350,
      easing: "cubic-bezier(.6,0,.4,1)",
      fill: "forwards",
    },
  );
  await wait(1350);
  // the gold settles into the page
  await el
    .animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 650,
      easing: "ease-out",
      fill: "forwards",
    })
    .finished.catch(() => {});
  el.remove();
}
