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
  if (DB.settings.pinHash) App.lock();
  if (PREVIEW && ((!DB.products.length && !DB.sales.length) || (DB.settings.demo && DB.settings.demoV !== 2))){ DB = freshDB(); await App.loadDemo(); }
  render();
  await Sync.init();
  if (Store.mode === 'mem') toast('Diqqat: brauzer ma’lumot saqlashga ruxsat bermayapti', true);
}

/* Lock ekraniga "PIN’ni unutdim" tugmasi */
const _lock = App.lock;
App.lock = function(){
  _lock();
  const el = $('.lock');
  if (el && !$('[data-forgot]', el)){
    const b = document.createElement('button');
    b.setAttribute('data-forgot', ''); b.textContent = 'PIN’ni unutdim';
    b.style.cssText = 'margin-top:26px;background:none;border:0;color:#B9C1C8;font-size:15px;text-decoration:underline;padding:10px';
    b.onclick = () => App.forgotPin();
    el.append(b);
  }
};

/* Service worker: internetsiz ishlash */
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')){
  try {
    navigator.serviceWorker.register('sw.js').then(reg => {
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing; if (!nw) return;
        nw.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) toast('Ilova yangilandi — keyingi ochishda yangi versiya');
        });
      });
    }).catch(() => {});
  } catch(e){}
}
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); window._installEvt = e; });

boot();
