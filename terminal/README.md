# The terminal

A console on an old CRT, on a page of its own, unlocked by opening a crack on the main page (or three quick knocks on
the backtick key); then the nav's `>_` button or the backtick key go there. `index.html` holds the whole console, its
commands inline, reading the content from `shared/data.js` and the visitor from `shared/state.js` (`architect.v1`);
`smith.js` adds Agent Smith's part. Its sound (a speaker, the CRT switching on and off, a click for each key) comes
from `main/shared/sfx.js`.

| File         | What it is                                                                                                                                                                                                 |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `index.html` | The terminal: the CRT, the prompt and every command (`help`, `whoami`, `ls`, `projects`, `credits`, `theme`, `reset`, `root` and the rest), inline.                                                        |
| `smith.js`   | Agent Smith in the terminal: `root` lets him in (act 1: the screen goes quiet, "Hello, <name>.", and you're thrown back to the main page); in act 4 the terminal is his; after he's gone it says so, once. |
| `smith.css`  | His moments' look: the monitor going quiet, the sickly green, his sunglasses in the glass.                                                                                                                 |
