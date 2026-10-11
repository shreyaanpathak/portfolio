# Shared by every page

The two classic scripts the pages read (the content, and this browser's memory of the visitor) and the one stylesheet
every page links. They set globals
rather than export anything, so any page can load them with a plain `<script>` before its own code. Code that the
main page's modules and the games share (the sound, the fonts) is in `main/shared/` instead.

| File       | What it is                                                                                                                                                                                                                                                                              |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `data.js`  | What the site says about Shreyaan, in one place (`window.PORTFOLIO`): projects, the SIMD lanes, skills and the cistern, experience, writing, the FAQ, publications, contact. The main page and the terminal read it; a world may re-voice it (`SKIN.content`), but the facts live here. |
| `page.css` | What every page shares in its look: no scrollbars anywhere (the pages still scroll).                                                                                                                                                                                                    |
| `state.js` | What this browser remembers (`window.STATE`): the visitor (`architect.v1`), the worlds (`themes.v1`), the story (`story.v1`), the last page visited (`place.v1`) and the choice of sound (`sound.v1`). `STATE.forget()` clears the journey and keeps the sound choice.                  |
