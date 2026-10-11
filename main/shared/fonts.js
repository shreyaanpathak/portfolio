/* THE INTERFACE FONT for the events (the fight, the siege): Satoshi (Fontshare, free under the ITF Free Font License),
   loaded once from Fontshare's stylesheet; IBM Plex Sans and the system's sans until it's in, or if it can't load.
     useSatoshi()   adds the stylesheet to the page (once)
     UI_FONT        the font stack, for text drawn on canvases (CSS uses var(--ui-font), set by the event's own sheet) */
export const UI_FONT =
  '"Satoshi", "IBM Plex Sans", "Segoe UI", system-ui, sans-serif';
const HREF =
  "https://api.fontshare.com/v2/css?f[]=satoshi@400,500,700&display=swap";

export function useSatoshi() {
  if (document.querySelector("link[data-satoshi]")) return;
  const l = document.createElement("link");
  l.rel = "stylesheet";
  l.href = HREF;
  l.dataset.satoshi = "";
  document.head.appendChild(l);
}
