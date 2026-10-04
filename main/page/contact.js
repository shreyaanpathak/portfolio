/* CONTACT: the phone rings until you pick it up
   init() receives the page's shared context from page/main.js. */
export default function init({$, C, SKIN, SITE}){
  const phone = $('#phone'), callId = $('#callId'), mail = $('#mail');
  mail.href = 'mailto:' + C.email;
  if (SKIN.phone) SKIN.phone(phone);
  let callT = null;
  phone.addEventListener('click', () => {
    if (callT){   // hang up: the handset goes back on its hook and it rings again
      clearInterval(callT); callT = null;
      phone.classList.remove('answered'); phone.setAttribute('aria-label', 'Answer the call');
      callId.classList.remove('on'); callId.querySelector('span').textContent = 'Incoming call'; mail.classList.remove('call');
      return;
    }
    phone.classList.add('answered'); phone.setAttribute('aria-label', 'Hang up');   // the handset comes off the hook
    callId.classList.add('on'); mail.classList.add('call');
    let s = 0; const show = () => callId.querySelector('span').textContent = SITE.callLine ? SITE.callLine(s) : `Connected ${String(s / 60 | 0).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}. Say hi below.`;
    show(); callT = setInterval(() => { s++; show(); }, 1000);
  });
  $('#copy').addEventListener('click', async () => {
    const o = $('#copied');
    try { await navigator.clipboard.writeText(C.email); o.textContent = 'copied'; } catch (e) { o.textContent = 'copy failed, use Write to me'; }
    setTimeout(() => o.textContent = '', 2400);
  });
}
