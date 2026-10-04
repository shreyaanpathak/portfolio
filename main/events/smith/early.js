// Agent Smith, early: his versions of the Matrix effects have to be in place before the Matrix layer starts (it
// starts in the module after this one), so the arrival can resolve into his faces. Only while the story is his.
import {install} from './hijack.js';

const st = window.STATE ? STATE.story.load().smith : {act:0};
if (typeof st.act === 'number' && st.act >= 2) install();
if (window.STATE && STATE.story.load().scar) document.documentElement.classList.add('sm-scar');
