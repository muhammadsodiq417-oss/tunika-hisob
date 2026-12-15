/* ==========================================================
   Sozlamalar, PIN, zaxira, namuna ma’lumot
   ========================================================== */
route('/settings', function viewSettings(){
  const st = DB.settings;
  const top = topBar('Sozlamalar', {back:'#/more'});
  const body = `
    <div class="sec"><h2>Do‘kon</h2></div>
    <div class="panel pad">
      <label class="field"><span>Do‘kon nomi (chek va SMS’da chiqadi)</span><input class="inp" value="${esc(st.shop)}" placeholder="Masalan: Tunika Profil Farg‘ona" onchange="DB.settings.shop=this.value.trim();commit('Saqlandi')"></label>
      <label class="field" style="margin:0"><span>Telefoningiz</span><input class="inp num" type="tel" inputmode="tel" value="${esc(fPhone(st.phone))}" placeholder="+998 90 123 45 67" onchange="DB.settings.phone=normPhone(this.value);commit('Saqlandi')"></label>
    </div>

    <div class="sec"><h2>Ko‘rinish</h2></div>
    <div class="panel pad">
      <div class="theme-pick" role="group" aria-label="Mavzu">${[['auto','Avto','<i class="lt"></i><i class="dk"></i>'],['light','Oq','<i class="lt"></i>'],['dark','Qora','<i class="dk"></i>']].map(([k, l, pv]) => `<button type="button" aria-pressed="${Theme.pref() === k}" onclick="App.pickTheme(this, '${k}', event)"><span class="pv">${pv}</span>${l}</button>`).join('')}</div>
      <p class="small muted" style="margin:10px 0 0">Avto — telefon yoki kompyuter sozlamasiga qarab o‘zi oq yoki qora bo‘ladi (masalan, kechqurun qora).</p>
    </div>

    <div class="sec"><h2>Server</h2></div>
    <div class="panel pad" id="syncBox">${Sync.settingsHtml()}</div>

    <div class="sec"><h2>SMS matnlari</h2><button class="link" onclick="App.resetSms()">Asliga qaytarish</button></div>
    <div class="panel pad">
      <p class="small muted" style="margin-top:0">O‘rniga qo‘yiladi: {ism} {summa} {tolandi} {qarz} {jami_qarz} {muddat} {sana} {dokon} {tel}. SMS faqat dollarda ($) yuboriladi.</p>
      <label class="field"><span>Sotuvdan keyin</span><textarea class="inp" rows="3" onchange="DB.settings.sms.sale=this.value;commit('Saqlandi')">${esc(st.sms.sale)}</textarea></label>
      <label class="field"><span>Qarz eslatmasi</span><textarea class="inp" rows="3" onchange="DB.settings.sms.debt=this.value;commit('Saqlandi')">${esc(st.sms.debt)}</textarea></label>
      <label class="field" style="margin:0"><span>To‘lov qabul qilinganda</span><textarea class="inp" rows="3" onchange="DB.settings.sms.pay=this.value;commit('Saqlandi')">${esc(st.sms.pay)}</textarea></label>
    </div>

    <div class="sec"><h2>Hisob-kitob</h2></div>
    <div class="panel pad">
      <div class="field"><span>Tannarx qanday hisoblansin</span>${segHtml('cm', [['avg','O‘rtacha tannarx'],['last','Oxirgi kirim narxi']], st.costMethod)}
        <small style="margin-top:-8px">O‘rtacha — ombordagi eski va yangi kirim narxlarining o‘rtachasi (eng aniq foyda). Har bir sotuv o‘sha paytdagi tannarx bilan saqlanadi.</small></div>
      <label class="switch" style="padding-bottom:0"><span>Qoldiqdan ortiq sotishga ruxsat<br><small class="muted">Zavoddan keyin keladigan mahsulotni oldindan sotish uchun</small></span><input type="checkbox" ${st.oversell ? 'checked' : ''} onchange="DB.settings.oversell=this.checked;commit('Saqlandi')"></label>
    </div>

    <div class="sec"><h2>Xavfsizlik</h2></div>
    <div class="panel pad">
      <p class="small muted" style="margin-top:0">${st.pinHash ? 'PIN-kod o‘rnatilgan. Ilova ochilganda va 5 daqiqa ishlatilmasa so‘raladi.' : 'PIN-kod qo‘ysangiz, telefoningizni olgan odam hisobingizni ko‘ra olmaydi.'}</p>
      <div class="btn-row"><button class="btn" onclick="App.pinSheet()">${ic('lock')}${st.pinHash ? 'PIN’ni almashtirish' : 'PIN-kod qo‘yish'}</button>${st.pinHash ? `<button class="btn btn-danger" onclick="App.removePin()">Olib tashlash</button>` : ''}</div>
    </div>

    <div class="sec"><h2>Zaxira nusxa</h2></div>
    <div class="panel pad">
      <p class="small muted" style="margin-top:0">${st.lastBackup ? 'Oxirgi zaxira: ' + fd(dstr(new Date(st.lastBackup))) + ' ' + ftime(st.lastBackup) : 'Hali zaxira olinmagan.'} Server bo‘lsa ham, oyda bir marta faylga saqlab qo‘yish tavsiya etiladi.</p>
      <div class="btn-row"><button class="btn" onclick="App.exportBackup()">${ic('download')}Faylga saqlash</button><button class="btn" onclick="App.shareBackup()">${ic('share')}Telegramga yuborish</button></div>
      <label class="btn btn-block mt" style="cursor:pointer">${ic('upload')}Fayldan tiklash<input type="file" accept=".json,application/json" class="sr" onchange="App.importBackup(this.files[0]);this.value=''"></label>
    </div>

    <div class="sec"><h2>Ma’lumotlar</h2></div>
    <div class="panel pad">
      ${!DB.products.length && !DB.sales.length ? `<button class="btn btn-block" onclick="App.loadDemo()">Namuna ma’lumot yuklash</button><div class="mt-s"></div>` : ''}
      ${st.demo ? `<div class="note">Hozir namuna ma’lumot yuklangan. Ishni boshlashdan oldin uni o‘chiring.</div>` : ''}
      <button class="btn btn-danger btn-block" onclick="App.wipe()">${ic('trash')}Hamma ma’lumotni o‘chirish</button>
      <button class="btn btn-block mt-s" onclick="App.checkUpdate()">${ic('download')}Yangilanishni tekshirish</button>
      <p class="small muted" style="margin-bottom:0">Ilova versiyasi ${APP_VER}. Ma’lumot telefonda saqlanadi${Store.mode === 'idb' ? ' (IndexedDB)' : Store.mode === 'ls' ? ' (localStorage)' : ' — <b class="c-pay">saqlanmayapti!</b>'}${Sync.signedIn() ? ' va serverga yoziladi' : ''}.</p>
    </div>
    <div id="installBox"></div>`;
  return {top, body, after(){
    bindSeg($('#view'), 'cm', v => { DB.settings.costMethod = v; commit('Saqlandi'); });
    Sync.bindSettings();
    if (window._installEvt) $('#installBox').innerHTML = `<button class="btn btn-dark btn-block mt" onclick="App.install()">${ic('download')}Telefonga ilova qilib o‘rnatish</button>`;
  }};
}, 'more');

App.rateSheet = function(){
  const st = DB.settings, hist = (st.rateHist || []).slice(-6).reverse();
  const sh = sheet('Dollar kursi', `<label class="field"><span>1 $ necha so‘m</span><div class="inp-wrap"><input class="inp num" id="rt" data-dec="2" inputmode="decimal" value="${RATE() ? fmtInput(String(RATE()).replace('.', ','), 2) : ''}" placeholder="12 850"><span class="suf">so‘m</span></div>
      <small>Kursni o‘zingiz kiritasiz: bozordagi yoki zavod bilan kelishilgan kurs.</small></label>
    <div id="rtx" class="small muted" style="margin-bottom:10px"></div>
    ${hist.length ? `<div class="small muted">Oldingi kurslar: ${hist.map(h => `${fd(h.d)} — ${group(String(h.r), ' ')}`).join('; ')}</div>` : ''}
    <div class="foot"><button class="btn btn-primary btn-block" data-ok>Saqlash</button></div>`, {focus:'#rt'});
  bindInputs(sh.el);
  const ex = () => { const r = nval('#rt', sh.el); $('#rtx', sh.el).textContent = r > 0 ? `Masalan: 100 $ = ${group(String(rnd(100 * r, 0)), ' ')} so‘m; 1 000 000 so‘m = ${fm(rnd(1e6 / r))} $` : ''; };
  $('#rt', sh.el).addEventListener('input', ex); ex();
  $('[data-ok]', sh.el).onclick = async () => {
    const r = rnd(nval('#rt', sh.el), 2);
    if (!(r > 0)) return toast('Kursni kiriting', true);
    if (r < 1000 || r > 100000){ if (!(await confirmBox('Kurs to‘g‘rimi?', `1 $ = ${group(String(r), ' ')} so‘m. Odatda kurs 10 000 — 15 000 atrofida bo‘ladi.`, 'Ha, to‘g‘ri'))) return; }
    DB.settings.rate = r; DB.settings.rateTs = Date.now();
    DB.settings.rateHist = [...(DB.settings.rateHist || []), {d: today(), r}].slice(-60);
    sh.close(); await commit('Kurs saqlandi: 1 $ = ' + group(String(r), '\u00A0') + '\u00A0so‘m'); render();
  };
};
App.resetSms = async function(){ DB.settings.sms = {...DEFAULT_SMS}; await commit('SMS matnlari tiklandi'); render(); };
App.install = async function(){ const e = window._installEvt; if (!e) return; e.prompt(); await e.userChoice.catch(() => {}); window._installEvt = null; render(); };

/* ---------- PIN ---------- */
App.pinSheet = function(){
  const sh = sheet('PIN-kod', `<label class="field"><span>Yangi PIN (4–6 raqam)</span><input class="inp num" id="p1" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password"></label>
    <label class="field"><span>Yana bir marta</span><input class="inp num" id="p2" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password"></label>
    <p class="small muted">PIN’ni unutsangiz, server orqali login bilan kirib tiklaysiz.</p>
    <div class="foot"><button class="btn btn-primary btn-block" data-ok>Saqlash</button></div>`, {focus:'#p1'});
  $('[data-ok]', sh.el).onclick = async () => {
    const a = val('#p1', sh.el), b = val('#p2', sh.el);
    if (!/^\d{4,6}$/.test(a)) return toast('PIN 4–6 ta raqam bo‘lsin', true);
    if (a !== b) return toast('PIN’lar mos emas', true);
    DB.settings.pinHash = await hashPin(a); DB.settings.pinLen = a.length; sh.close(); await commit('PIN o‘rnatildi'); render();
  };
};
App.removePin = async function(){
  if (!(await confirmBox('PIN’ni olib tashlash', 'Ilova PIN so‘ramasdan ochiladi.', 'Olib tashlash', true))) return;
  DB.settings.pinHash = ''; await commit('PIN olib tashlandi'); render();
};
let lockedAt = 0;
App.lock = function(){
  if (!DB.settings.pinHash || $('.lock')) return;
  closeAllSheets();
  const el = document.createElement('div'); el.className = 'lock'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'PIN-kod');
  let code = '';
  el.innerHTML = `<div class="wordmark">TUNIKA</div><div style="color:var(--ink-2)">${esc(DB.settings.shop || 'PIN-kodni kiriting')}</div>
    <div class="dots">${'<i></i>'.repeat(4)}</div><div class="err"></div>
    <div class="pad-k">${[1,2,3,4,5,6,7,8,9,'',0,'⌫'].map(k => k === '' ? '<span></span>' : `<button data-k="${k}" aria-label="${k === '⌫' ? 'O‘chirish' : k}">${k}</button>`).join('')}</div>`;
  document.body.append(el);
  const len = DB.settings.pinLen || 4;
  const dots = () => { $('.dots', el).innerHTML = Array.from({length:len}, (_, i) => `<i class="${i < code.length ? 'on' : ''}"></i>`).join(''); };
  dots();
  const tryIt = async () => {
    if (await hashPin(code) === DB.settings.pinHash){ el.remove(); return; }
    $('.err', el).textContent = 'PIN noto‘g‘ri'; $('.dots', el).classList.add('shake');
    setTimeout(() => $('.dots', el).classList.remove('shake'), 400); code = ''; dots();
  };
  const press = k => { $('.err', el).textContent = '';
    if (k === '⌫') code = code.slice(0, -1); else if (code.length < len) code += k;
    dots(); if (code.length === len) tryIt(); };
  el.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) press(b.dataset.k); });
  document.addEventListener('keydown', function kh(e){ if (!document.body.contains(el)) return document.removeEventListener('keydown', kh);
    if (/^\d$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('⌫'); });
};
document.addEventListener('visibilitychange', () => {
  if (document.hidden) lockedAt = Date.now();
  else if (lockedAt && Date.now() - lockedAt > 5 * 60e3) App.lock();
});

/* ---------- Zaxira ---------- */
function backupBlob(){
  const data = {app:'tunika-hisob', v: APP_VER, exportedAt: new Date().toISOString(), db: DB};
  return new Blob([JSON.stringify(data)], {type:'application/json'});
}
const backupName = () => `tunika-zaxira-${today()}.json`;
App.exportBackup = async function(){
  const url = URL.createObjectURL(backupBlob());
  const a = document.createElement('a'); a.href = url; a.download = backupName(); document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  DB.settings.lastBackup = Date.now(); await commit('Zaxira fayli saqlandi'); render();
};
App.shareBackup = async function(){
  try {
    const file = new File([backupBlob()], backupName(), {type:'application/json'});
    if (navigator.canShare && navigator.canShare({files:[file]})){
      await navigator.share({files:[file], title:'Tunika zaxira'});
      DB.settings.lastBackup = Date.now(); await commit('Zaxira yuborildi'); render(); return;
    }
  } catch(e){ if (e && e.name === 'AbortError') return; }
  toast('Bu brauzer fayl ulashmaydi — “Faylga saqlash”ni bosing', true);
};
App.importBackup = async function(file){
  if (!file) return;
  try {
    const j = JSON.parse(await file.text());
    const d = j && j.db ? j.db : j;
    if (!d || !Array.isArray(d.products) || !d.settings) throw new Error('format');
    const n = (d.sales || []).length, c = (d.clients || []).length;
    if (!(await confirmBox('Zaxiradan tiklash', `Faylda ${c} ta mijoz va ${n} ta sotuv bor (${j.exportedAt ? fd(j.exportedAt.slice(0, 10)) : 'sana noma’lum'}). Hozirgi ma’lumot shu fayl bilan almashtiriladi${Sync.signedIn() ? ' va serverga ham yoziladi' : ''}.`, 'Tiklash', true))) return;
    DB = migrate(d); await commit('Ma’lumot tiklandi'); go('#/');
  } catch(e){ toast('Fayl o‘qilmadi: bu Tunika zaxira fayli emas', true); }
};
App.wipe = async function(){
  if (!(await confirmBox('Hammasini o‘chirish', `Mahsulotlar, mijozlar, sotuvlar, qarzlar — hammasi o‘chadi${Sync.signedIn() ? ', <b>serverdagi nusxa ham</b>' : ''}. Avval zaxira oling!`, 'Davom etish', true))) return;
  if (!(await confirmBox('Aniqmi?', 'Bu amalni qaytarib bo‘lmaydi.', 'Ha, o‘chirilsin', true))) return;
  const keep = {shop: DB.settings.shop, phone: DB.settings.phone, sms: DB.settings.sms, pinHash: DB.settings.pinHash, pinLen: DB.settings.pinLen, rate: DB.settings.rate, rateTs: DB.settings.rateTs, rateHist: DB.settings.rateHist};
  DB = freshDB(); Object.assign(DB.settings, keep);
  // boshqa qurilmalar ham shu paytgacha bo‘lgan ma’lumotni o‘chirsin
  DB.settings.wipeAt = Date.now(); Sync.meta.wipeSeen = DB.settings.wipeAt;
  SD = newSaleDraft(); keepSD(); PD = newPurDraft(); keepPD();
  await commit('Ma’lumotlar o‘chirildi'); go('#/');
};

/* ---------- Namuna ma’lumot ---------- */
App.loadDemo = async function(){
  if (DB.products.length || DB.sales.length) return toast('Namuna faqat bo‘sh ilovaga yuklanadi', true);
  if (Sync.signedIn() && !(await confirmBox('Namuna ma’lumot', 'Namuna serverga ham yoziladi. Keyin “Hamma ma’lumotni o‘chirish” bilan tozalaysiz.', 'Yuklash'))) return;
  const t = today(), d = k => addDays(t, -k);
  const mk = (o) => { const id = uid(); DB.products.push({id, created:d(30), stock:0, archived:false, minStock:0, thick:0, width:0, packSize:0, ral:'', ...o}); return id; };
  const p1 = mk({name:'Profnastil S-8 0,40 mm', cat:'Profnastil', unit:'m2', width:1.15, cost:4.2, price:4.9, ral:'3005', thick:0.4, minStock:80});
  const p2 = mk({name:'Profnastil NS-35 0,45 mm', cat:'Profnastil', unit:'m2', width:1.0, cost:4.7, price:5.4, ral:'ZN', thick:0.45});
  const p3 = mk({name:'Metallocherepitsa Monterrey', cat:'Metallocherepitsa', unit:'m2', width:1.1, cost:5.5, price:6.4, ral:'6005', thick:0.45});
  const p4 = mk({name:'CD profil 60×27', cat:'Profil', unit:'m', packSize:36, cost:0.52, price:0.63});
  const p5 = mk({name:'UD profil 28×27', cat:'Profil', unit:'m', packSize:60, cost:0.39, price:0.47});
  const p6 = mk({name:'Konyok 2 m', cat:'Aksessuar', unit:'dona', cost:3.05, price:3.9, ral:'3005', minStock:10});
  const p7 = mk({name:'Samorez 4,8×29 krovelniy', cat:'Samorez', unit:'dona', packSize:250, cost:0.018, price:0.025});
  const s1 = uid(), s2 = uid();
  DB.suppliers.push({id:s1, name:'Po‘lat Profil zavodi', phone:'+998900000101', openingDebt:0, note:'', created:d(30)},
                    {id:s2, name:'Rux-Metall', phone:'+998900000102', openingDebt:360, note:'', created:d(30)});
  const line = (pid, mode, f) => { const p = P(pid); const r = calcQty(p, mode, f); return {pid, name:p.name, unit:p.unit, mode, f, qty:r.qty, desc:r.desc}; };
  const pur = (sid, date, items, paid) => createPurchase({supplierId:sid, date, items, paid});
  pur(s1, d(20), [ {...line(p1, 'direct', {qty:'800'}), cost:4.2}, {...line(p2, 'direct', {qty:'300'}), cost:4.7} ], 3200);
  pur(s1, d(12), [ {...line(p3, 'direct', {qty:'250'}), cost:5.5}, {...line(p1, 'direct', {qty:'200'}), cost:4.3} ], 1200);
  pur(s2, d(18), [ {...line(p4, 'pack', {packs:'20'}), cost:0.52}, {...line(p5, 'pack', {packs:'10'}), cost:0.39}, {...line(p6, 'direct', {qty:'40'}), cost:3.05}, {...line(p7, 'pack', {packs:'20'}), cost:0.018} ], 320);
  const cl = [['Akmal usta', '+998900000001', 'Farg‘ona, Yangi hayot'], ['Shavkat aka', '+998900000002', 'Marg‘ilon'], ['Dilshod qurilish', '+998900000003', 'Quvasoy'], ['Rustam (dala hovli)', '+998900000004', 'Toshloq']]
    .map(([name, phone, address]) => { const id = uid(); DB.clients.push({id, name, phone, address, openingDebt:0, note:'', created:d(25)}); return id; });
  DB.clients[1].openingDebt = 95;
  const sale = (cid, date, items, paidK, due) => {
    const its = items.map(([pid, mode, f, price]) => { const l = line(pid, mode, f); return {...l, price: price || P(pid).price, cost: P(pid).cost}; });
    const total = sum(its, i => rnd(i.qty * i.price));
    const s = createSale({clientId:cid, date, items:its, paid: rnd(total * paidK), due});
    if (s){ const [y, m, dd] = date.split('-').map(Number); s.ts = new Date(y, m - 1, dd, 9 + (DB.sales.length * 5) % 10, 20).getTime(); }
    return s;
  };
  sale(cl[0], d(14), [[p1, 'sheet', {count:'24', len:'4.5'}], [p6, 'direct', {qty:'8'}], [p7, 'pack', {packs:'2'}]], 1);
  sale(cl[1], d(11), [[p3, 'sheet', {count:'30', len:'3.6'}], [p6, 'direct', {qty:'6'}]], 0.5, d(4));
  sale(null, d(9), [[p4, 'pack', {packs:'3'}], [p5, 'pack', {packs:'2'}]], 1);
  sale(cl[2], d(7), [[p2, 'sheet', {count:'40', len:'6'}], [p7, 'pack', {packs:'3'}]], 0.3, d(1));
  sale(cl[3], d(5), [[p1, 'sheet', {count:'16', len:'5'}, 4.8]], 1);
  sale(cl[0], d(3), [[p1, 'sheet', {count:'18', len:'4.2'}], [p6, 'direct', {qty:'5'}]], 0, addDays(t, 10));
  sale(null, d(1), [[p4, 'piece', {count:'15', len:'3'}]], 1);
  sale(cl[2], t, [[p3, 'sheet', {count:'12', len:'4'}], [p7, 'direct', {qty:'120'}]], 0.5, addDays(t, 7));
  addPayment(cl[1], 155, 'naqd', d(6), '');
  addPayment(cl[2], 240, 'karta', d(2), '');
  DB.supPayments.push({id:uid(), date:d(8), ts:Date.now(), supplierId:s2, amount:240, method:'otkazma', note:''});
  DB.expenses.push({id:uid(), date:d(14), ts:Date.now(), cat:'Transport', amount:28, note:'Zavoddan olib kelish'},
                   {id:uid(), date:d(7), ts:Date.now(), cat:'Yuk tushirish', amount:12, note:''},
                   {id:uid(), date:d(2), ts:Date.now(), cat:'Transport', amount:16, note:''});
  if (!DB.settings.shop) DB.settings.shop = 'Tunika Profil';
  DB.settings.demo = true; DB.settings.demoV = 2;
  await commit('Namuna ma’lumot yuklandi'); go('#/');
};

/* ---------- Mavzu (v1.9) ---------- */
App.pickTheme = function(b, k, e){
  $$('button', b.parentNode).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  const r = b.getBoundingClientRect();
  Theme.set(k, e && e.clientX ? e.clientX : r.left + r.width / 2, e && e.clientY ? e.clientY : r.top + r.height / 2);
};
App.toggleTheme = function(e){
  const next = Theme.eff() === 'dark' ? 'light' : 'dark';
  const b = e && e.currentTarget;
  Theme.set(next, e && e.clientX, e && e.clientY);
  if (b) b.innerHTML = ic(next === 'dark' ? 'sun' : 'moon');
};
