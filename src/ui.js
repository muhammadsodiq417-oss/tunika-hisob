/* ==========================================================
   UI: qobiq, ikonlar, oynalar, router
   ========================================================== */
/* ---------- Mavzu: avto / oq / qora (v1.9) ----------
   Tanlov shu qurilmada saqlanadi (localStorage). "Avto" — telefon/kompyuter sozlamasiga qarab. */
const THEME_KEY = 'tunika-theme';
const Theme = {
  mq: window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null,
  pref(){ try { const p = localStorage.getItem(THEME_KEY); return p === 'light' || p === 'dark' ? p : 'auto'; } catch(e){ return 'auto'; } },
  eff(p){ p = p || Theme.pref(); return p === 'auto' ? (Theme.mq && Theme.mq.matches ? 'dark' : 'light') : p; },
  meta(t){ const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = t === 'dark' ? '#000000' : '#F2F2F7'; },
  apply(anim, x, y){
    const t = Theme.eff(), r = document.documentElement;
    if (r.dataset.theme === t){ Theme.meta(t); return; }
    const go = () => { r.dataset.theme = t; Theme.meta(t); };
    const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!anim || calm || document.hidden) return go();
    if (document.startViewTransition){
      r.style.setProperty('--tx', (x != null ? x : innerWidth / 2) + 'px');
      r.style.setProperty('--ty', (y != null ? y : 0) + 'px');
      try { document.startViewTransition(go); return; } catch(e){}
    }
    r.classList.add('theme-fade'); go();
    clearTimeout(Theme._t); Theme._t = setTimeout(() => r.classList.remove('theme-fade'), 500);
  },
  set(p, x, y){ try { localStorage.setItem(THEME_KEY, p); } catch(e){} Theme.apply(true, x, y); }
};
if (Theme.mq){
  const onSys = () => { if (Theme.pref() === 'auto') Theme.apply(true); };
  if (Theme.mq.addEventListener) Theme.mq.addEventListener('change', onSys); else if (Theme.mq.addListener) Theme.mq.addListener(onSys);
}
Theme.apply(false);
const ICONS = {
  home:'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c2 .6 3.2 2.4 3.6 5.2"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  factory:'<path d="M3 21V10l5 3v-3l5 3v-3l5 3V4h3v17z"/><path d="M7 17h2M12 17h2M17 17h1"/>',
  menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
  box:'<path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
  chart:'<path d="M3 21h18"/><path d="M6 17v-6M11 17V5M16 17v-9M21 17v-3"/>',
  wallet:'<path d="M3 7h15a3 3 0 0 1 3 3v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 7l12-4v4"/><circle cx="16.5" cy="14" r="1.2"/>',
  receipt:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  cash:'<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M6 9v.01M18 15v.01"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon:'<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  gear:'<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  phone:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
  sms:'<path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9l-5 4v-4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/><path d="M8 10h8M8 13h5"/>',
  share:'<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"/>',
  trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  back:'<path d="M15 5l-7 7 7 7"/>',
  lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  print:'<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="1"/><path d="M6 14h12v7H6z"/>',
  download:'<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
  upload:'<path d="M12 17V5M7 10l5-5 5 5M4 21h16"/>',
  check:'<path d="M5 12l5 5 9-10"/>',
  truck:'<path d="M2 6h11v10H2zM13 9h5l3 3v4h-8"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
  coin:'<circle cx="12" cy="12" r="9"/><path d="M12 6.5v11M14.8 9.2c-.3-1-1.4-1.7-2.8-1.7-1.6 0-2.7.8-2.7 2s1.2 1.7 2.7 2 2.8.8 2.8 2.1-1.2 2-2.8 2c-1.4 0-2.6-.7-2.9-1.8"/>',
  x:'<path d="M6 6l12 12M18 6L6 18"/>',
  alert:'<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>',
  chev:'<path d="M9 5l7 7-7 7"/>',
  layers:'<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
  cloud:'<path d="M7 18h10.5a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.4 9.2 4.5 4.5 0 0 0 7 18z"/>',
};
const ic = (n, cls='') => `<svg class="${cls}" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n]||''}</svg>`;

/* ---------- Toast ---------- */
let toastT;
function toast(msg, err=false){
  const t = $('#toast'); if (!t) return;
  t.textContent = msg; t.className = 'toast show' + (err ? ' err' : '');
  clearTimeout(toastT); toastT = setTimeout(() => t.className = 'toast' + (err ? ' err' : ''), err ? 3800 : 2200);
}

/* ---------- Sheet (pastdan chiquvchi oyna) ---------- */
const sheets = [];
function sheet(title, html, opts={}){
  const bd = document.createElement('div'); bd.className = 'backdrop';
  const sh = document.createElement('div'); sh.className = 'sheet'; sh.setAttribute('role','dialog'); sh.setAttribute('aria-modal','true');
  sh.innerHTML = `<div class="grab"></div><div class="sheet-h"><h3>${esc(title)}</h3><button class="icon-btn" aria-label="Yopish" data-close>${ic('x')}</button></div><div class="sheet-b">${html}</div>`;
  document.body.append(bd, sh);
  const obj = {el: sh, bd, close(){ closeSheet(obj); }, onClose: opts.onClose};
  sheets.push(obj);
  bd.onclick = () => obj.close();
  sh.querySelector('[data-close]').onclick = () => obj.close();
  document.documentElement.style.setProperty('--sy', window.scrollY + 'px');
  requestAnimationFrame(() => requestAnimationFrame(() => { bd.classList.add('show'); sh.classList.add('show'); document.body.classList.add('sheet-open'); }));
  if (opts.focus){ setTimeout(() => { const f = sh.querySelector(opts.focus); if (f) f.focus(); }, 420); }
  return obj;
}
function closeSheet(obj){
  const i = sheets.indexOf(obj); if (i < 0) return;
  sheets.splice(i, 1);
  obj.el.classList.remove('show'); obj.bd.classList.remove('show');
  if (!sheets.length) document.body.classList.remove('sheet-open');
  setTimeout(() => { obj.el.remove(); obj.bd.remove(); }, 520);
  if (obj.onClose) obj.onClose();
}
function closeAllSheets(){ while (sheets.length) closeSheet(sheets[sheets.length - 1]); }
document.addEventListener('keydown', e => { if (e.key === 'Escape' && sheets.length) sheets[sheets.length - 1].close(); });

function confirmBox(title, text, ok='Ha', danger=false){
  return new Promise(res => {
    let done = false;
    const sh = sheet(title, `<p class="muted" style="margin:0 0 18px">${text}</p>
      <div class="btn-row"><button class="btn" data-no>Bekor qilish</button><button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-ok>${esc(ok)}</button></div>`,
      {onClose(){ if (!done) res(false); }});
    sh.el.querySelector('[data-no]').onclick = () => sh.close();
    sh.el.querySelector('[data-ok]').onclick = () => { done = true; res(true); sh.close(); };
  });
}

/* ---------- Kiritish maydonlari ---------- */
/** dec: kasr xonalar soni (0 — butun son) */
function fmtInput(v, dec){
  dec = dec === true ? 3 : (Number(dec) || 0);
  let s = String(v).replace(/[\s ]/g, '').replace(/\./g, ',');
  s = s.replace(dec ? /[^0-9,]/g : /[^0-9]/g, '');
  let [i, ...f] = s.split(',');
  i = i.replace(/^0+(?=\d)/, '');
  let out = group(i, ' ');
  if (dec && s.includes(',')) out += ',' + f.join('').slice(0, dec);
  return out;
}
/** data-money: dollar (2 xona), data-dec="4": kasr son */
function bindInputs(root){
  $$('input[data-money],input[data-dec]', root).forEach(inp => {
    if (inp._b) return; inp._b = true;
    const dec = () => inp.dataset.cur === 'som' ? 0 : inp.hasAttribute('data-money') ? 2 : (Number(inp.getAttribute('data-dec')) || 3);
    if (inp.value) inp.value = fmtInput(inp.value, dec());
    inp.addEventListener('input', () => {
      inp._typed = true;
      // har xil klaviatura vergullari (iOS: "٫", "·", ".") -> ","
      const before = inp.value.replace(/[.٫·]/g, ','), pos = inp.selectionStart;
      const next = fmtInput(before, dec());
      // qiymat o‘zgarmasa tegmaymiz: iPhone klaviaturasi chalg‘imaydi, vergul yo‘qolmaydi
      if (next === inp.value) return;
      const digitsBefore = before.slice(0, pos).replace(/[^0-9,]/g, '').length;
      inp.value = next;
      let k = 0, np = 0;
      while (np < next.length && k < digitsBefore){ if (/[0-9,]/.test(next[np])) k++; np++; }
      try { inp.setSelectionRange(np, np); } catch(e){}
    });
    // bosganda tayyor qiymat belgilanadi (ustidan yozish uchun) — faqat hali yozilmagan bo‘lsa
    inp.addEventListener('focus', () => setTimeout(() => {
      if (inp._noSel || inp._typed || !inp.value || document.activeElement !== inp) return;
      try { inp.select(); } catch(e){}
    }, 10));
    inp.addEventListener('blur', () => { inp._typed = false; });
  });
}
const val = (sel, root=document) => { const e = $(sel, root); return e ? e.value : ''; };

/* ---------- Valyutali summa maydoni ($ yoki so‘m) ---------- */
/** id — input id; usd — boshlang‘ich qiymat ($); cur — 'usd' | 'som' */
function curField(id, label, usd, cur='usd', extra=''){
  if (!(RATE() > 0)) cur = 'usd';
  const v = usd ? (cur === 'som' ? String(toSom(usd)) : String(rnd(usd)).replace('.', ',')) : '';
  return `<label class="field"><span>${label}</span><div class="inp-wrap cur-wrap">
      <input class="inp num" id="${id}" data-money data-cur="${cur}" inputmode="decimal" value="${esc(v)}" placeholder="0" ${extra}>
      <span class="cur-t" aria-hidden="true">$</span></div>
    <small class="cur-hint" data-hint="${id}"></small></label>`;
}
/** Maydon qiymatini $ ga o‘girib qaytaradi: {usd, fx} */
function readCur(root, id){
  const inp = $('#' + id, root); if (!inp) return {usd:0, fx:null};
  const n = parseNum(inp.value);
  if (inp.dataset.cur === 'som') return {usd: toUsd(n), fx: {cur:'som', som: rnd(n, 0), rate: RATE()}};
  return {usd: rnd(n), fx: null};
}
function setCur(root, id, usd){
  const inp = $('#' + id, root); if (!inp) return;
  inp.value = !usd ? '' : inp.dataset.cur === 'som' ? fmtInput(String(toSom(usd)), 0) : fmtInput(String(rnd(usd)), 2);
  curHint(root, id);
}
function curHint(root, id){
  const inp = $('#' + id, root), h = $(`[data-hint="${id}"]`, root); if (!inp || !h) return;
  const n = parseNum(inp.value);
  if (!(RATE() > 0)){ h.innerHTML = ''; return; }
  h.textContent = !n ? `Kurs: 1 $ = ${group(String(RATE()), ' ')} so‘m` : inp.dataset.cur === 'som' ? `= ${fms(toUsd(n))} (kurs ${group(String(RATE()), ' ')})` : `≈ ${fsom(n)}`;
}
/** Valyuta tugmalari va izohlarni ulash; onChange — qiymat o‘zgarganda */
function bindCur(root, onChange){
  // (v1.8) faqat dollar: valyuta almashtirish tugmasi yo‘q
  $$('input[data-cur]', root).forEach(inp => {
    const id = inp.id;
    inp.addEventListener('input', () => { curHint(root, id); if (onChange) onChange(id); });
    curHint(root, id);
  });
}
const nval = (sel, root=document) => parseNum(val(sel, root));
const inMoney = n => n ? fmtInput(String(rnd(n, 4)).replace('.', ','), 4) : '';

/* ---------- Ro‘yxat elementlari ---------- */
function ralChip(code){
  const r = ralOf(code);
  if (!r) return `<div class="chip-ral" style="background-color:#E8ECEF" title="Rang belgilanmagan"></div>`;
  return `<div class="chip-ral" style="background-color:${r.h}" title="RAL ${r.c} ${esc(r.n)}"></div>`;
}
function debtBadge(v){
  if (v > 0) return `<span class="badge b-recv">qarz</span>`;
  if (v < 0) return `<span class="badge b-ok">avans</span>`;
  return '';
}
function emptyBox(title, text, btn=''){ return `<div class="empty"><b>${title}</b>${text}${btn}</div>`; }

/* ---------- Router ---------- */
const routes = [];
function route(pattern, fn, tab){ routes.push({re: new RegExp('^' + pattern.replace(/:(\w+)/g, '([^/]+)') + '$'), fn, tab}); }
let currentTab = 'home';
let firstHome = true;
let lastHash = null;
function go(h){ if (location.hash === h) render(); else location.hash = h; }
/* Qayta chizishda yozilayotgan maydonni (fokus, kursor joyi) saqlab qolish */
function grabFocus(view){
  const a = document.activeElement;
  if (!a || !view.contains(a) || !/^(INPUT|TEXTAREA)$/.test(a.tagName)) return null;
  const all = $$('input,textarea', view);
  let s = null, e = null; try { s = a.selectionStart; e = a.selectionEnd; } catch(_){}
  return {id: a.id, idx: all.indexOf(a), tag: a.tagName, ph: a.getAttribute('placeholder') || '', s, e};
}
function restoreFocus(view, f){
  if (!f) return;
  let el = f.id ? $('#' + CSS.escape(f.id), view) : null;
  if (!el){ const all = $$('input,textarea', view); el = all[f.idx]; if (el && (el.getAttribute('placeholder') || '') !== f.ph) el = all.find(x => (x.getAttribute('placeholder') || '') === f.ph && x.tagName === f.tag) || null; }
  if (!el || el.tagName !== f.tag) return;
  el._noSel = true; el._typed = true;   // qayta chizilgan maydon: matn hech qachon to‘liq belgilanmaydi
  try { el.focus({preventScroll: true}); } catch(_){ el.focus(); }
  if (f.s != null){ try { el.setSelectionRange(Math.min(f.s, el.value.length), Math.min(f.e, el.value.length)); } catch(_){} }
  setTimeout(() => { el._noSel = false; }, 600);
}
/* Qidiruv: yozib bo‘lgach ro‘yxatni yangilash (kursor joyida qoladi) */
let composing = false;
document.addEventListener('compositionstart', () => { composing = true; });
document.addEventListener('compositionend', () => { composing = false; });
function searchRender(){ if (composing){ clearTimeout(window._srT); window._srT = setTimeout(searchRender, 250); return; } render(); }
function render(){
  closeAllSheets();
  const h = (location.hash || '#/').slice(1) || '/';
  const same = h === lastHash, y = window.scrollY; lastHash = h;
  const keep = same ? grabFocus($('#view')) : null;
  let res = null, tab = 'home';
  try {
    for (const r of routes){ const m = h.match(r.re); if (m){ res = r.fn(...m.slice(1).map(decodeURIComponent)); tab = r.tab; break; } }
  } catch(e){ console.error(e); res = {top: topBar('Xato', {back:'#/'}), body: emptyBox('Sahifani ochishda xato', esc(e.message))}; }
  if (!res){ res = routes[0].fn(); tab = 'home'; }
  currentTab = tab;
  document.body.classList.toggle('dash', !!res.dash);
  $('#top').innerHTML = res.top;
  $('#view').innerHTML = res.body;
  $$('.tabbar [data-tab]').forEach(a => { if (a.dataset.tab === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  $$('.tabbar .desk').forEach(a => { if (('#' + h).startsWith(a.getAttribute('href'))) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  if (tab === 'more' && $$('.tabbar .desk[aria-current]').length) $$('.tabbar [data-tab="more"]').forEach(a => a.removeAttribute('aria-current'));
  bindInputs($('#view'));
  if (res.after) res.after();
  window.scrollTo(0, same ? y : 0);
  restoreFocus($('#view'), keep);
  if (!same) pageIn();
  miniTop();
  cargoFx();
}
/* Eski brauzerlar uchun: pastdagi qatorlar ekranga kirganda yukdek kirib keladi */
let _cgIO = null;
function cargoFx(){
  if (!('IntersectionObserver' in window) || (window.CSS && CSS.supports('animation-timeline: view()'))) return;
  if (window.innerWidth > 979 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!_cgIO) _cgIO = new IntersectionObserver(es => {
    let i = 0;
    for (const e of es) if (e.isIntersecting){
      e.target.style.setProperty('--cd', Math.min(i++, 5) * 55 + 'ms');
      e.target.classList.add('cg-in'); _cgIO.unobserve(e.target);
    }
  }, {rootMargin: '0px 0px -30px 0px'});
  _cgIO.disconnect();
  const vh = window.innerHeight;
  for (const el of $$('#view .row, #view .line, #view .split > *, #view .sec'))
    if (el.getBoundingClientRect().top > vh){ el.classList.add('cg'); _cgIO.observe(el); }
}
/* Scroll: katta sarlavha yig‘ilib, ixcham shisha sarlavha paydo bo‘ladi (iOS uslubi) */
let _mt = null, _mtTick = false;
function miniTop(){
  if (!_mt){
    _mt = document.createElement('div'); _mt.className = 'mini-top'; _mt.setAttribute('aria-hidden', 'true');
    document.body.append(_mt);
    _mt.addEventListener('click', e => { if (e.target.closest('.mt-title')) window.scrollTo({top: 0, behavior: 'smooth'}); });
    window.addEventListener('scroll', () => { if (!_mtTick){ _mtTick = true; requestAnimationFrame(scrollFx); } }, {passive: true});
    window.addEventListener('resize', scrollFx, {passive: true});
  }
  const top = $('#top'), t = top && $('.page-title', top);
  const back = top && $('.top-row > a.icon-btn[aria-label="Orqaga"]', top);
  const btns = top ? $$('.top-row > .icon-btn', top).filter(b => b !== back) : [];
  const right = btns[btns.length - 1];
  _mt.innerHTML = (back ? `<a class="icon-btn" href="${esc(back.getAttribute('href'))}" aria-label="Orqaga">${back.innerHTML}</a>` : '')
    + (t ? `<div class="mt-title">${esc(t.textContent)}</div>` : `<div class="mt-title brand-t">TUNIKA</div>`)
    + `<div class="mt-road"><i class="mt-truck"><svg viewBox="0 0 30 16" aria-hidden="true">
        <rect class="ld ld1" x="2" y="7.5" width="16" height="3" rx=".6"/><rect class="ld ld2" x="2.5" y="4.5" width="15" height="3" rx=".6"/><rect class="ld ld3" x="3" y="1.5" width="14" height="3" rx=".6"/>
        <rect class="bed" x="1" y="10.5" width="18" height="2" rx=".5"/><path class="cab" d="M19 5h5.2l4.3 4.4V12.5H19z"/><path class="win" d="M20.4 6.2h3.3l2.9 3H20.4z"/>
        <circle class="wh" cx="6" cy="13.3" r="2.1"/><circle class="wh" cx="23.5" cy="13.3" r="2.1"/></svg></i></div>`;
  if (right){ const b = right.cloneNode(true); b.classList.add('r'); b.removeAttribute('onclick'); b.removeAttribute('id'); if (b.tagName !== 'A') b.addEventListener('click', () => right.click()); _mt.append(b); }
  scrollFx();
}
function scrollFx(){
  _mtTick = false;
  const top = $('#top'); if (!top || !_mt) return;
  const h = top.offsetHeight || 1, y = Math.max(0, window.scrollY);
  const R = document.documentElement.style, max = document.documentElement.scrollHeight - window.innerHeight;
  R.setProperty('--hp', Math.min(1, y / (h * .75)).toFixed(3));
  R.setProperty('--sp', (max > 0 ? Math.min(1, y / max) : 0).toFixed(3));
  R.setProperty('--hop', Math.floor(y / 36) % 2);
  const show = y > h - 64;
  if (show !== _mt._s){ _mt._s = show; _mt.classList.toggle('show', show); _mt.setAttribute('aria-hidden', show ? 'false' : 'true'); }
}
/* Sahifa almashganda yumshoq paydo bo‘lish */
function pageIn(){
  for (const el of [$('#view'), $('#top')]){
    if (!el) continue;
    el.classList.remove('page-in'); void el.offsetWidth; el.classList.add('page-in');
  }
}
window.addEventListener('hashchange', render);

/** Oddiy sahifa sarlavhasi */
function topBar(title, {back: b='#/', sub='', right='', extra=''} = {}){
  return `<div class="top-row">
      ${b ? `<a class="icon-btn" href="${b}" aria-label="Orqaga">${ic('back')}</a>` : ''}
      <h1 class="page-title">${esc(title)}</h1>${right}
    </div>${sub ? `<div class="page-sub">${sub}</div>` : ''}${extra}`;
}
