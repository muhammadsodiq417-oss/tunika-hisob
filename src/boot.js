/* ==========================================================
   Ishga tushirish
   ========================================================== */
App.forgotPin = async function(){
  const signed = Sync.signedIn();
  const text = signed
    ? 'Telefondagi nusxa o‘chiriladi va ilova qayta ochiladi. Keyin Sozlamalar → Server bo‘limida login va parolingiz bilan kirasiz — hamma ma’lumot serverdan qaytadi.'
    : '<b>Server ulanmagan.</b> PIN’siz kirish uchun telefondagi hamma ma’lumot o‘chiriladi. Zaxira faylingiz bo‘lsa, keyin undan tiklaysiz.';
  const lock = $('.lock'); if (lock) lock.style.display = 'none';
  const ok = await confirmBox('PIN’ni unutdim', text, 'O‘chirib qayta boshlash', true);
  if (lock) lock.style.display = '';
  if (!ok) return;
  await Sync.signOut(true);
  await Store.clear();
  LSX.del('saleDraft'); LSX.del('purDraft');
  location.reload();
};

async function boot(){
  $$('i[data-ic]').forEach(i => i.outerHTML = ic(i.dataset.ic));
  await Store.open();
  let d = null;
  try { d = await Store.get(); } catch(e){}
  DB = migrate(d);
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch(e){}
  if (PREVIEW && ((!DB.products.length && !DB.sales.length) || (DB.settings.demo && DB.settings.demoV !== 2))){ DB = freshDB(); await App.loadDemo(); }
  await Sync.init();             // login holati shu yerda ma’lum bo‘ladi (internet shart emas)
  if (DB.settings.pinHash) App.lock();
  render();
  App.authGate();
  if (Store.mode === 'mem') toast('Diqqat: brauzer ma’lumot saqlashga ruxsat bermayapti', true);
}

/* ---------- Kirish oynasi: ilova ochilishidan oldin login va parol ---------- */
const TEST_MODE = location.hostname === 'localhost' && /[?&]test=1/.test(location.search);
App.authGate = function(){
  if (PREVIEW || TEST_MODE || !Sync.enabled() || Sync.signedIn() || $('.auth')) return;
  let mode = 'in';
  const el = document.createElement('div'); el.className = 'auth'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Kirish');
  el.innerHTML = `<div class="auth-in">
      <div class="wordmark">TUNIKA</div>
      <div class="auth-sub">Tunika va profil savdosi hisob-kitobi</div>
      <form class="auth-card" novalidate>
        <h2 id="auT">Kirish</h2>
        <label class="field"><span>Telefon raqamingiz (login)</span><input class="inp num" id="auL" type="tel" inputmode="tel" autocomplete="username" placeholder="+998 90 123 45 67" value="${esc(fPhone(DB.settings.phone))}"></label>
        <label class="field"><span>Parol</span><div class="inp-wrap"><input class="inp" id="auP" type="password" autocomplete="current-password" placeholder="kamida 6 belgi"><button class="cur-t" type="button" id="auEye">Ko‘rsat</button></div></label>
        <label class="field hidden" id="auP2w"><span>Parolni takrorlang</span><input class="inp" id="auP2" type="password" autocomplete="new-password"></label>
        <div class="auth-err" id="auE" role="alert"></div>
        <button class="btn btn-yellow btn-block" type="submit" id="auGo">Kirish</button>
        <button class="btn btn-ghost btn-block" type="button" id="auMode">Yangi hisob ochish</button>
      </form>
      <p class="auth-note">Ma’lumotlaringiz serverda saqlanadi. Telefon yo‘qolsa yoki almashsa, shu login va parol bilan kirasiz — hammasi qaytadi. Bir marta kirgach, ilova internetsiz ham ochiladi.</p>
    </div>`;
  document.body.append(el);
  const E = $('#auE', el), go = $('#auGo', el);
  const setMode = m => { mode = m; $('#auT', el).textContent = m === 'in' ? 'Kirish' : 'Yangi hisob';
    go.textContent = m === 'in' ? 'Kirish' : 'Hisob ochish'; $('#auMode', el).textContent = m === 'in' ? 'Yangi hisob ochish' : 'Menda hisob bor — kirish';
    $('#auP2w', el).classList.toggle('hidden', m === 'in'); $('#auP', el).autocomplete = m === 'in' ? 'current-password' : 'new-password'; E.textContent = ''; };
  $('#auMode', el).onclick = () => setMode(mode === 'in' ? 'new' : 'in');
  $('#auEye', el).onclick = () => { const p = $('#auP', el), show = p.type === 'password'; p.type = show ? 'text' : 'password'; $('#auP2', el).type = p.type; $('#auEye', el).textContent = show ? 'Yashir' : 'Ko‘rsat'; };
  $('form', el).onsubmit = async e => {
    e.preventDefault();
    const L = val('#auL', el).trim(), Pw = val('#auP', el);
    if (!loginToEmail(L)) { E.textContent = 'Telefon raqamni to‘liq yozing'; return; }
    if (Pw.length < 6) { E.textContent = 'Parol kamida 6 belgi bo‘lsin'; return; }
    if (mode === 'new' && Pw !== val('#auP2', el)) { E.textContent = 'Parollar bir xil emas'; return; }
    if (!navigator.onLine) { E.textContent = 'Birinchi marta kirish uchun internet kerak'; return; }
    go.disabled = true; go.textContent = 'Ulanmoqda…'; E.textContent = '';
    try {
      await Sync.signIn(L, Pw, mode === 'new');
      if (!DB.settings.phone) { DB.settings.phone = normPhone(L); save(); }
      el.remove(); toast(mode === 'new' ? 'Hisob ochildi' : 'Xush kelibsiz! Ma’lumotlar yuklanmoqda…'); render();
    } catch(err){
      E.textContent = syncErr(err); go.disabled = false; go.textContent = mode === 'in' ? 'Kirish' : 'Hisob ochish';
    }
  };
  setTimeout(() => { const f = $('#auL', el).value ? $('#auP', el) : $('#auL', el); try { f.focus(); } catch(e){} }, 200);
};

/* Lock ekraniga "PIN’ni unutdim" tugmasi */
const _lock = App.lock;
App.lock = function(){
  _lock();
  const el = $('.lock');
  if (el && !$('[data-forgot]', el)){
    const b = document.createElement('button');
    b.setAttribute('data-forgot', ''); b.textContent = 'PIN’ni unutdim';
    b.style.cssText = 'margin-top:26px;background:none;border:0;color:var(--ink-2);font-size:15px;text-decoration:underline;padding:10px';
    b.onclick = () => App.forgotPin();
    el.append(b);
  }
};

/* Service worker: internetsiz ishlash */
const hadController = !!(navigator.serviceWorker && navigator.serviceWorker.controller);
function showUpdateBar(){
  if ($('.update-bar')) return;
  const el = document.createElement('div'); el.className = 'update-bar'; el.setAttribute('role', 'status');
  el.innerHTML = `<span>Ilovaning yangi versiyasi tayyor</span><button class="btn btn-sm btn-yellow" type="button">Yangilash</button>`;
  el.querySelector('button').onclick = async () => { await saveChain; location.reload(); };
  document.body.append(el);
}
/** Sozlamalardagi “Yangilanishni tekshirish” tugmasi */
App.checkUpdate = async function(){
  const reg = window._swReg;
  if (!reg){ location.reload(); return; }
  if (!navigator.onLine) return toast('Internet yo‘q — yangilanishni tekshirib bo‘lmaydi', true);
  toast('Tekshirilmoqda…');
  try {
    await reg.update();
    const nw = reg.installing || reg.waiting;
    if (nw){ await new Promise(res => { if (nw.state === 'activated') res(); nw.addEventListener('statechange', () => { if (nw.state === 'activated') res(); }); setTimeout(res, 8000); }); await saveChain; location.reload(); }
    else toast('Sizda eng oxirgi versiya: ' + APP_VER);
  } catch(e){ toast('Tekshirib bo‘lmadi: ' + (e.message || e), true); }
};
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')){
  try {
    navigator.serviceWorker.register('sw.js').then(reg => {
      window._swReg = reg;
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing; if (!nw) return;
        nw.addEventListener('statechange', () => {
          if (nw.state === 'activated' && hadController) showUpdateBar();
        });
      });
      // ilova ochilganda va har 30 daqiqada yangi versiyani tekshiramiz
      const check = () => { if (navigator.onLine) reg.update().catch(() => {}); };
      document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
      setInterval(check, 30 * 60e3);
    }).catch(() => {});
  } catch(e){}
}
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); window._installEvt = e; });

boot();
