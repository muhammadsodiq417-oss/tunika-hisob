/* ==========================================================
   Formalar: sotuv, kirim, mijoz, zavod, mahsulot, to‘lovlar
   ========================================================== */
const App = {};
async function commit(msg){ await save(); if (msg) toast(msg); }
const LSX = {
  get(k){ try { return JSON.parse(localStorage.getItem('th_' + k)); } catch(e){ return null; } },
  set(k, v){ try { localStorage.setItem('th_' + k, JSON.stringify(v)); } catch(e){} },
  del(k){ try { localStorage.removeItem('th_' + k); } catch(e){} },
};
const segHtml = (name, opts, cur) => `<div class="seg" data-seg="${name}">${opts.map(([k, n]) => `<button type="button" data-v="${k}" aria-pressed="${k === cur}">${n}</button>`).join('')}</div>`;
function bindSeg(root, name, cb){
  const s = $(`[data-seg="${name}"]`, root); if (!s) return;
  s.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
    $$('button', s).forEach(x => x.setAttribute('aria-pressed', x === b)); cb(b.dataset.v); });
}
const segVal = (root, name) => { const b = $(`[data-seg="${name}"] [aria-pressed="true"]`, root); return b ? b.dataset.v : ''; };
const methodSeg = cur => segHtml('method', Object.entries(METHODS), cur || 'naqd');

/* ================= SOTUV ================= */
const newSaleDraft = () => ({clientId:null, date:today(), items:[], discount:'', paid:'', paidCur:'usd', paidTouched:false, method:'naqd', due:'', note:''});
let SD = LSX.get('saleDraft') || newSaleDraft();
const keepSD = () => LSX.set('saleDraft', SD);

function saleTotals(){
  const gross = rnd(sum(SD.items, i => rnd(i.qty * i.price)));
  const discount = Math.min(rnd(parseNum(SD.discount)), gross);
  const total = rnd(gross - discount);
  const cost = rnd(sum(SD.items, i => rnd(i.qty * i.cost)));
  const som = SD.paidCur === 'som' && RATE() > 0;
  const paid = !SD.paidTouched ? total : som ? toUsd(parseNum(SD.paid)) : rnd(parseNum(SD.paid));
  const paidSom = !som ? 0 : SD.paidTouched ? rnd(parseNum(SD.paid), 0) : toSom(total);
  return {gross, discount, total, cost, profit: rnd(total - cost), paid, rest: rnd(total - paid), payFx: som ? {cur:'som', som: paidSom, rate: RATE()} : null};
}
function linesHtml(kind){
  const D = kind === 'sale' ? SD : PD;
  return D.items.map((it, i) => {
    const s = rnd(it.qty * (kind === 'sale' ? it.price : it.cost));
    const pf = kind === 'sale' ? rnd(it.qty * it.price) - rnd(it.qty * it.cost) : 0;
    return `<div class="line"><div class="row-main" onclick="App.editLine('${kind}',${i})" style="cursor:pointer">
        <div class="row-title">${esc(it.name)}</div><div class="desc">${esc(it.desc)}</div>
        <div class="desc">${fq(it.qty)} ${us(it.unit)} × ${fu(kind === 'sale' ? it.price : it.cost)}</div></div>
      <div class="row-end"><div class="row-amt">${fm(s)}</div>${kind === 'sale' ? `<div class="row-amt-sub ${profitCls(pf)}">${signed(pf)}</div>` : ''}</div>
      <button class="x" onclick="App.removeLine('${kind}',${i})" aria-label="Olib tashlash">${ic('x')}</button></div>`;
  }).join('') + `<button class="row" onclick="App.addLine('${kind}')" style="color:var(--blue);font-weight:600">${ic('plus')}Mahsulot qo‘shish</button>`;
}
route('/sale', function viewSaleNew(){
  const c = SD.clientId ? C(SD.clientId) : null;
  const debt = c ? clientLedger(c.id).debt : 0;
  const top = topBar('Yangi sotuv', {back:'#/', right: SD.items.length || SD.clientId ? `<button class="icon-btn" onclick="App.clearSale()" aria-label="Tozalash">${ic('trash')}</button>` : ''});
  const body = `<div class="panel"><button class="row" onclick="App.pickClient()">
      <div class="avatar">${c ? esc(initials(c.name)) : ic('users')}</div>
      <div class="row-main"><div class="row-title">${c ? esc(c.name) : 'Mijoz tanlang'}</div>
        <div class="row-sub">${c ? (debt > 0 ? `Hozirgi qarzi: ${fm(debt)}` : debt < 0 ? `Avansi: ${fm(-debt)}` : esc(fPhone(c.phone) || 'qarzi yo‘q')) : 'Mijozsiz sotuv faqat to‘liq to‘lov bilan'}</div></div>${ic('chev')}</button></div>
    <div class="sec"><h2>Mahsulotlar</h2><label class="small muted">Sana <input type="date" value="${SD.date}" onchange="SD.date=this.value||today();keepSD()" style="border:1px solid var(--line);border-radius:8px;padding:4px 6px;background:var(--card);color:var(--ink)"></label></div>
    <div class="panel" id="lines">${linesHtml('sale')}</div>
    <div class="panel pad mt">
      <label class="field"><span>Chegirma</span><div class="inp-wrap"><input class="inp num" data-money inputmode="decimal" value="${esc(SD.discount)}" oninput="SD.discount=this.value;App.updSale()" placeholder="0"><span class="suf">$</span></div></label>
      <div class="totals" id="stot"></div>
    </div>
    <div class="sec"><h2>To‘lov</h2></div>
    <div class="panel pad">
      ${curField('paidInp', 'Hozir to‘landi', 0, SD.paidCur)}
      <div class="quick"><button onclick="App.setPaid('full')">To‘liq</button><button onclick="App.setPaid('half')">Yarmi</button><button onclick="App.setPaid('zero')">Hammasi nasiyaga</button></div>
      ${methodSeg(SD.method)}
      <div id="nasiyaBox"></div>
      <label class="field"><span>Izoh</span><input class="inp" value="${esc(SD.note)}" oninput="SD.note=this.value;keepSD()" placeholder="Masalan: manzilga yetkazib berildi"></label>
    </div>
    <button class="btn btn-yellow btn-block mt" style="min-height:56px;font-size:17px" onclick="App.saveSale()">${ic('check')}Sotuvni saqlash</button>`;
  return {top, body, after(){
    const v = $('#view');
    bindSeg(v, 'method', m => { SD.method = m; keepSD(); });
    const pi = $('#paidInp', v);
    if (SD.paidTouched) pi.value = fmtInput(SD.paid, pi.dataset.cur === 'som' ? 0 : 2);
    pi.addEventListener('input', () => { SD.paid = pi.value; SD.paidTouched = true; });
    bindCur(v, () => { SD.paidCur = pi.dataset.cur; SD.paid = pi.value; App.updSale(); });
    App.updSale();
  }};
}, 'sale');

App.updSale = function(){
  const T = saleTotals(); keepSD();
  const pi = $('#paidInp');
  if (pi && !SD.paidTouched){ setCur($('#view'), 'paidInp', T.total); }
  const st = $('#stot');
  if (st) st.innerHTML = `${T.discount ? `<div class="t"><span>Jami</span><span>${fm(T.gross)}</span></div><div class="t"><span>Chegirma</span><span>${fm(-T.discount)}</span></div>` : ''}
    <div class="t grand"><span>To‘lanadi</span><span>${fms(T.total)}</span></div>
    ${RATE() > 0 ? `<div class="t"><span>So‘mda (kurs ${group(String(RATE()), ' ')})</span><span style="font-weight:700">${fsom(T.total)}</span></div>` : ''}
    <div class="t"><span>Tannarx</span><span>${fm(T.cost)}</span></div>
    <div class="t"><span>Foyda</span><span class="${profitCls(T.profit)}" style="font-weight:700">${fm(T.profit)}${T.cost > 0 ? ` (${fq(markup(T.cost, T.total), 1)}%)` : ''}</span></div>`;
  const nb = $('#nasiyaBox');
  if (nb){
    if (T.rest > 0) nb.innerHTML = `<div class="note" style="background:var(--yellow-soft);color:var(--amber-ink)">Nasiyaga qoladi: <b>${fms(T.rest)}</b>${RATE() > 0 ? ` (≈ ${fsom(T.rest)})` : ''}${SD.clientId ? '' : '<br>Nasiya uchun mijoz tanlang.'}</div>
      <label class="field"><span>To‘lov muddati</span><input class="inp" type="date" value="${SD.due}" onchange="SD.due=this.value;keepSD()"></label>
      <div class="quick">${[7, 15, 30].map(k => `<button onclick="SD.due=addDays(today(),${k});keepSD();App.updSale()">${k} kun</button>`).join('')}</div>`;
    else if (T.rest < 0) nb.innerHTML = `<div class="note">Ortiqcha ${fms(-T.rest)} ${SD.clientId ? 'mijoz avansiga yoziladi.' : '— qaytim bering yoki mijoz tanlang.'}</div>`;
    else nb.innerHTML = '';
  }
};
App.setPaid = function(k){
  const T = saleTotals();
  SD.paidTouched = k !== 'full';
  const usd = k === 'full' ? T.total : k === 'half' ? rnd(T.total / 2) : 0;
  setCur($('#view'), 'paidInp', usd);
  const pi = $('#paidInp'); if (pi){ SD.paid = pi.value || '0'; if (k === 'zero') pi.value = '0'; }
  App.updSale();
};
App.clearSale = async function(){
  if (!(await confirmBox('Tozalash', 'Kiritilgan mahsulotlar va mijoz tozalanadi.', 'Tozalash', true))) return;
  SD = newSaleDraft(); keepSD(); render();
};
App.saleFor = function(cid){ if (SD.items.length && SD.clientId !== cid) toast('Joriy sotuv qoralamasiga mijoz qo‘yildi'); SD.clientId = cid; keepSD(); go('#/sale'); };
App.saveSale = async function(){
  const T = saleTotals();
  if (!SD.items.length) return toast('Kamida bitta mahsulot qo‘shing', true);
  if (T.rest > 0 && !SD.clientId) return toast('Nasiya qolsa, mijoz tanlanishi shart', true);
  if (T.rest < 0 && !SD.clientId) return toast('To‘lov summadan ko‘p. Summani to‘g‘rilang', true);
  if (!DB.settings.oversell){
    const need = {}; for (const it of SD.items) need[it.pid] = rnd((need[it.pid] || 0) + it.qty, 3);
    for (const pid in need){ const p = P(pid); if (p && need[pid] > p.stock + 1e-9) return toast(`${p.name}: omborda ${fq(p.stock)} ${us(p.unit)} bor`, true); }
  }
  if (T.profit < 0 && !(await confirmBox('Zararga sotuv', `Bu sotuvdan ${fms(-T.profit)} zarar ko‘rasiz. Baribir saqlaysizmi?`, 'Saqlash', true))) return;
  const sale = createSale({clientId:SD.clientId, date:SD.date, items:SD.items, discount:T.discount, paid:T.paid, payFx:T.payFx, method:SD.method, due:T.rest > 0 ? SD.due : '', note:SD.note});
  SD = newSaleDraft(); keepSD();
  await commit(`Sotuv №${sale.no} saqlandi`);
  go('#/sale/' + sale.id);
  const c = C(sale.clientId);
  if (c && c.phone) setTimeout(() => App.smsSale(sale.id), 350);
};

/* ---------- Mijoz tanlash ---------- */
App.pickClient = function(onPick){
  const debts = allClientDebts();
  const lastBuy = {}; for (const s of DB.sales) if (s.clientId) lastBuy[s.clientId] = Math.max(lastBuy[s.clientId] || 0, s.ts);
  const list = DB.clients.slice().sort((a, b) => (lastBuy[b.id] || 0) - (lastBuy[a.id] || 0) || a.name.localeCompare(b.name, 'uz'));
  const rows = q => { q = q.trim().toLowerCase(); const dq = q.replace(/\D/g, '');
    const f = list.filter(c => !q || c.name.toLowerCase().includes(q) || (dq && String(c.phone || '').replace(/\D/g, '').includes(dq)));
    return f.slice(0, 60).map(c => `<button class="row" data-id="${c.id}"><div class="avatar">${esc(initials(c.name))}</div><div class="row-main"><div class="row-title">${esc(c.name)}</div><div class="row-sub">${esc(fPhone(c.phone))}</div></div>
      ${debts[c.id] > 0 ? `<div class="row-end"><div class="row-amt c-recv">${fm(debts[c.id])}</div><div class="row-amt-sub">qarz</div></div>` : ''}</button>`).join('') || `<div class="empty">Topilmadi</div>`; };
  const sh = sheet('Mijoz', `<div class="search">${ic('search')}<input class="inp" id="cq" placeholder="Ism yoki telefon"></div>
    <div class="btn-row" style="margin-bottom:12px"><button class="btn btn-primary" data-new>${ic('plus')}Yangi mijoz</button>${onPick ? '' : '<button class="btn" data-none>Mijozsiz</button>'}</div>
    <div class="panel" id="clist">${rows('')}</div>`, {focus: DB.clients.length > 8 ? '#cq' : null});
  const pick = id => { sh.close(); if (onPick) return onPick(id); SD.clientId = id; keepSD(); render(); };
  $('#cq', sh.el).oninput = e => { $('#clist', sh.el).innerHTML = rows(e.target.value); };
  $('#clist', sh.el).onclick = e => { const b = e.target.closest('[data-id]'); if (b) pick(b.dataset.id); };
  $('[data-new]', sh.el).onclick = () => { const q = $('#cq', sh.el).value; sh.close(); App.clientSheet(null, id => { if (onPick) onPick(id); else { SD.clientId = id; keepSD(); render(); } }, q); };
  const nb = $('[data-none]', sh.el); if (nb) nb.onclick = () => pick(null);
};

/* ================= ZAVODDAN KIRIM ================= */
const newPurDraft = sid => ({supplierId: sid || null, date: today(), items: [], paid: '', paidCur: 'usd', method: 'naqd', note: ''});
const purPaid = () => PD.paidCur === 'som' && RATE() > 0 ? toUsd(parseNum(PD.paid)) : rnd(parseNum(PD.paid));
let PD = LSX.get('purDraft') || newPurDraft();
const keepPD = () => LSX.set('purDraft', PD);
function purView(sid){
  if (sid && PD.supplierId !== sid){ if (!PD.items.length) PD = newPurDraft(sid); else PD.supplierId = sid; keepPD(); }
  const s = PD.supplierId ? S(PD.supplierId) : null;
  const total = sum(PD.items, i => rnd(i.qty * i.cost));
  const top = topBar('Zavoddan kirim', {back: s ? `#/supplier/${s.id}` : '#/suppliers'});
  const body = `<div class="panel"><button class="row" onclick="App.pickSupplier()">
      <div class="avatar" style="background:var(--graphite);color:#fff">${ic('factory')}</div>
      <div class="row-main"><div class="row-title">${s ? esc(s.name) : 'Zavodni tanlang'}</div><div class="row-sub">${s ? 'Hozirgi qarzim: ' + fm(supplierLedger(s.id).debt) : 'Qaysi zavoddan olindi?'}</div></div>${ic('chev')}</button></div>
    <div class="sec"><h2>Olingan mahsulot</h2><label class="small muted">Sana <input type="date" value="${PD.date}" onchange="PD.date=this.value||today();keepPD()" style="border:1px solid var(--line);border-radius:8px;padding:4px 6px;background:var(--card);color:var(--ink)"></label></div>
    <div class="panel" id="lines">${linesHtml('pur')}</div>
    <div class="panel pad mt totals"><div class="t grand" style="margin:0;border:0;padding-top:0"><span>Jami</span><span id="ptot">${fms(total)}</span></div>${RATE() > 0 ? `<div class="t"><span>So‘mda</span><span>${fsom(total)}</span></div>` : ''}</div>
    <div class="sec"><h2>To‘lov</h2></div>
    <div class="panel pad">
      ${curField('purPaid', 'Zavodga hozir to‘ladim', 0, PD.paidCur)}
      <div class="quick"><button onclick="App.setPurPaid(1)">To‘liq to‘ladim</button><button onclick="App.setPurPaid(0)">Qarzga oldim</button></div>
      ${methodSeg(PD.method)}
      <div id="pdebt"></div>
      <label class="field"><span>Izoh</span><input class="inp" value="${esc(PD.note)}" oninput="PD.note=this.value;keepPD()" placeholder="Masalan: nakladnoy №"></label>
    </div>
    <button class="btn btn-primary btn-block mt" style="min-height:56px;font-size:17px" onclick="App.savePur()">${ic('check')}Kirimni saqlash</button>`;
  return {top, body, after(){
    const v = $('#view');
    bindSeg(v, 'method', m => { PD.method = m; keepPD(); });
    const pi = $('#purPaid', v); if (PD.paid) pi.value = fmtInput(PD.paid, pi.dataset.cur === 'som' ? 0 : 2);
    bindCur(v, () => { PD.paid = pi.value; PD.paidCur = pi.dataset.cur; keepPD(); App.updPur(); });
    App.updPur();
  }};
}
route('/purchase', () => purView(), 'sup');
route('/purchase/:sid', sid => purView(sid), 'sup');
App.updPur = function(){
  const total = rnd(sum(PD.items, i => rnd(i.qty * i.cost))), paid = purPaid();
  const el = $('#pdebt'); if (!el) return;
  const r = rnd(total - paid);
  el.innerHTML = r > 0 ? `<div class="note" style="background:var(--wine-soft);color:var(--wine)">Zavodga qarzim oshadi: <b>${fms(r)}</b></div>` : '';
};
App.setPurPaid = function(full){
  const total = sum(PD.items, i => rnd(i.qty * i.cost));
  PD.paid = !full ? '' : PD.paidCur === 'som' && RATE() > 0 ? String(toSom(total)) : String(total).replace('.', ','); keepPD(); render();
};
App.pickSupplier = function(onPick){
  const debts = allSupplierDebts();
  const sh = sheet('Zavod', `<button class="btn btn-primary btn-block" data-new style="margin-bottom:12px">${ic('plus')}Yangi zavod</button>
    <div class="panel">${DB.suppliers.map(s => `<button class="row" data-id="${s.id}"><div class="avatar" style="background:var(--graphite);color:#fff">${ic('factory')}</div><div class="row-main"><div class="row-title">${esc(s.name)}</div><div class="row-sub">${esc(fPhone(s.phone))}</div></div>
      ${debts[s.id] > 0 ? `<div class="row-amt c-pay">${fm(debts[s.id])}</div>` : ''}</button>`).join('') || '<div class="empty">Zavod yo‘q</div>'}</div>`);
  const pick = id => { sh.close(); if (onPick) return onPick(id); PD.supplierId = id; keepPD(); render(); };
  $('.panel', sh.el).onclick = e => { const b = e.target.closest('[data-id]'); if (b) pick(b.dataset.id); };
  $('[data-new]', sh.el).onclick = () => { sh.close(); App.supplierSheet(null, id => { if (onPick) onPick(id); else { PD.supplierId = id; keepPD(); render(); } }); };
};
App.savePur = async function(){
  if (!PD.supplierId) return toast('Zavodni tanlang', true);
  if (!PD.items.length) return toast('Kamida bitta mahsulot qo‘shing', true);
  const pfx = PD.paidCur === 'som' && RATE() > 0 && parseNum(PD.paid) > 0 ? {cur:'som', som: rnd(parseNum(PD.paid), 0), rate: RATE()} : null;
  const pur = createPurchase({supplierId:PD.supplierId, date:PD.date, items:PD.items, paid:purPaid(), payFx:pfx, method:PD.method, note:PD.note});
  const sid = PD.supplierId;
  PD = newPurDraft(); keepPD();
  await commit(`Kirim №${pur.no} saqlandi, omborga qo‘shildi`);
  go('#/supplier/' + sid);
};

/* ================= MAHSULOT QATORI (sotuv/kirim) ================= */
App.addLine = function(kind){
  pickProduct(kind, p => qtySheet(kind, p, null, null));
};
App.editLine = function(kind, i){
  const D = kind === 'sale' ? SD : PD; const it = D.items[i]; const p = P(it.pid);
  if (!p) return toast('Mahsulot topilmadi', true);
  qtySheet(kind, p, it, i);
};
App.removeLine = function(kind, i){
  const D = kind === 'sale' ? SD : PD; D.items.splice(i, 1);
  kind === 'sale' ? keepSD() : keepPD(); render();
};
function pickProduct(kind, cb){
  const list = DB.products.filter(p => !p.archived).sort((a, b) => a.name.localeCompare(b.name, 'uz'));
  const rows = q => { q = q.trim().toLowerCase(); const f = list.filter(p => !q || p.name.toLowerCase().includes(q) || (p.cat || '').toLowerCase().includes(q));
    return f.map(p => `<button class="row" data-id="${p.id}">${ralChip(p.ral)}<div class="row-main"><div class="row-title">${esc(p.name)}</div><div class="row-sub ${p.stock <= 0 ? 'stock-low' : ''}">${esc(stockText(p))}</div></div>
      <div class="row-end"><div class="row-amt">${fu(kind === 'sale' ? p.price : p.cost)}</div><div class="row-amt-sub">1 ${us(p.unit)}</div></div></button>`).join('') || `<div class="empty">Topilmadi</div>`; };
  const sh = sheet('Mahsulot tanlang', `<div class="search">${ic('search')}<input class="inp" id="pq" placeholder="Nomi yoki turi"></div>
    <div class="panel" id="plist">${rows('')}</div><button class="btn btn-block mt" data-new>${ic('plus')}Yangi mahsulot</button>`, {focus: list.length > 8 ? '#pq' : null});
  $('#pq', sh.el).oninput = e => { $('#plist', sh.el).innerHTML = rows(e.target.value); };
  $('#plist', sh.el).onclick = e => { const b = e.target.closest('[data-id]'); if (b){ sh.close(); setTimeout(() => cb(P(b.dataset.id)), 120); } };
  $('[data-new]', sh.el).onclick = () => { sh.close(); App.productSheet(null, id => setTimeout(() => cb(P(id)), 120)); };
}
function qtySheet(kind, p, ex, idx){
  const D = kind === 'sale' ? SD : PD;
  const modes = modesFor(p);
  let mode = ex && modes.some(m => m.k === ex.mode) ? ex.mode : modes[0].k;
  const f = Object.assign({count:'', len:'', qty:'', packs:''}, ex ? ex.f : {});
  const U = us(p.unit);
  const priceDefault = ex ? (kind === 'sale' ? ex.price : ex.cost) : (kind === 'sale' ? p.price : p.cost);
  const others = sum(D.items.filter((x, i) => x.pid === p.id && i !== idx), x => x.qty);
  const avail = rnd(p.stock - others, 3);
  const html = `<div class="row" style="padding:0 0 12px;border:0">${ralChip(p.ral)}<div class="row-main"><div class="row-title" style="white-space:normal">${esc(p.name)}</div>
      <div class="row-sub">Omborda: ${esc(stockText(p, kind === 'sale' ? avail : p.stock))}</div></div></div>
    ${modes.length > 1 ? segHtml('mode', modes.map(m => [m.k, m.n]), mode) : ''}
    <div id="qf"></div>
    <label class="field"><span>${kind === 'sale' ? `Sotuv narxi, 1 ${U}` : `Zavod narxi, 1 ${U}`}</span><div class="inp-wrap"><input class="inp num" id="qprice" data-dec="4" inputmode="decimal" value="${inMoney(priceDefault)}"><span class="suf">$</span></div>
      <small>${kind === 'sale' ? `Tannarx: ${fu(p.cost)} $ / ${U}${RATE() > 0 ? ', narx ≈ ' + fsom(priceDefault) + ' / ' + U : ''}` : `Oldingi tannarx: ${fu(p.cost)} $, sotuv narxi: ${fu(p.price)} $`}</small></label>
    ${kind === 'pur' ? `<label class="field"><span>Yangi sotuv narxi, 1 ${U} (ixtiyoriy)</span><div class="inp-wrap"><input class="inp num" id="qnp" data-dec="4" inputmode="decimal" value="${ex && ex.newPrice ? inMoney(ex.newPrice) : ''}" placeholder="${fu(p.price).replace(/\u00A0/g, ' ')}"><span class="suf">$</span></div><small>Bo‘sh qoldirsangiz, sotuv narxi o‘zgarmaydi.</small></label>` : ''}
    <div class="calc" id="qc"></div><div id="qw"></div>
    <div class="foot"><div class="btn-row">${ex ? `<button class="btn btn-danger" data-del style="flex:0 0 auto">${ic('trash')}</button>` : ''}<button class="btn ${kind === 'sale' ? 'btn-yellow' : 'btn-primary'}" data-ok>${ex ? 'Saqlash' : 'Qo‘shish'}</button></div></div>`;
  const sh = sheet(kind === 'sale' ? 'Miqdor va narx' : 'Kirim miqdori', html);
  const root = sh.el;
  const fieldsHtml = () => {
    const inp = (k, label, suf, ph='') => `<label class="field"><span>${label}</span><div class="inp-wrap"><input class="inp num" data-k="${k}" data-dec inputmode="decimal" value="${esc(f[k])}" placeholder="${ph}"><span class="suf">${suf}</span></div></label>`;
    if (mode === 'sheet') return `<div class="grid2">${inp('count', 'List soni', 'ta')}${inp('len', 'Uzunligi', 'm', '4,5')}</div><small class="muted small" style="display:block;margin:-6px 0 12px">Foydali eni ${fq(p.width)} m — m² o‘zi hisoblanadi</small>`;
    if (mode === 'piece') return `<div class="grid2">${inp('count', 'Dona soni', 'ta')}${inp('len', 'Uzunligi', 'm', '3')}</div>`;
    if (mode === 'pack') return `${inp('packs', 'Pochka soni', 'pochka')}<small class="muted small" style="display:block;margin:-6px 0 12px">1 pochka = ${fq(p.packSize)} ${U}</small>`;
    return inp('qty', `Miqdor (${U})`, U);
  };
  const draw = () => { $('#qf', root).innerHTML = fieldsHtml(); bindInputs($('#qf', root)); $$('#qf [data-k]', root).forEach(i => i.addEventListener('input', () => { f[i.dataset.k] = i.value; upd(); })); upd(); };
  let cur = null;
  const upd = () => {
    const r = calcQty(p, mode, f);
    const price = rnd(nval('#qprice', root), 4);
    const s = rnd(r.qty * price);
    const ok = $('[data-ok]', root);
    let w = '';
    let html;
    if (kind === 'sale'){
      const cs = rnd(r.qty * p.cost), pf = s - cs;
      html = `<div class="formula">${esc(r.desc)}</div><div class="res">${fm(s)} <small>$</small></div>${RATE() > 0 ? `<div class="formula">≈ ${fsom(s)}</div>` : ''}
        <div class="pf"><span>Tannarx ${fm(cs)}</span><span>Foyda <b class="${pf < 0 ? 'neg' : ''}">${fm(pf)}</b>${p.cost > 0 ? ` (${fq(markup(p.cost, price), 1)}%)` : ''}</span></div>
        ${mode === 'pack' ? `<div class="pf"><span>1 pochka narxi</span><span>${fm(p.packSize * price)}</span></div>` : ''}
        ${mode === 'sheet' ? `<div class="pf"><span>1 list narxi</span><span>${fm(parseNum(f.len) * p.width * price)}</span></div>` : ''}`;
      if (price < p.cost && price > 0) w += `<div class="warn">Narx tannarxdan past — zarar!</div>`;
      if (r.qty > avail + 1e-9) w += `<div class="warn">Omborda faqat ${fq(avail)} ${U} bor.${DB.settings.oversell ? ' Qoldiq minusga ketadi.' : ' Sozlamalarda ruxsat berish mumkin.'}</div>`;
      ok.disabled = !r.ok || (!DB.settings.oversell && r.qty > avail + 1e-9);
    } else {
      const np = rnd(nval('#qnp', root), 4);
      html = `<div class="formula">${esc(r.desc)}</div><div class="res">${fm(s)} <small>$</small></div>
        ${np > 0 && price > 0 ? `<div class="pf"><span>Yangi ustama</span><span><b>${fq(markup(price, np), 1)}%</b>, 1 ${U} dan ${fu(np - price)} $</span></div>` : ''}`;
      ok.disabled = !r.ok || !(price > 0);
    }
    $('#qc', root).innerHTML = html; $('#qw', root).innerHTML = w;
    cur = {r, price};
  };
  bindInputs(root);
  $('#qprice', root).addEventListener('input', upd);
  const npI = $('#qnp', root); if (npI) npI.addEventListener('input', upd);
  bindSeg(root, 'mode', v => { mode = v; draw(); });
  draw();
  setTimeout(() => { const first = $('#qf input', root); if (first && !first.value) first.focus(); }, 260);
  $('[data-ok]', root).onclick = () => {
    upd(); if (!cur.r.ok) return;
    const line = {pid:p.id, name:p.name, unit:p.unit, mode, f:{...f}, qty:cur.r.qty, desc:cur.r.desc};
    if (kind === 'sale'){ line.price = cur.price; line.cost = p.cost; }
    else { line.cost = cur.price; line.newPrice = rnd(nval('#qnp', root), 4) || 0; }
    if (ex) D.items[idx] = line; else D.items.push(line);
    kind === 'sale' ? keepSD() : keepPD();
    sh.close(); render();
  };
  const del = $('[data-del]', root); if (del) del.onclick = () => { sh.close(); App.removeLine(kind, idx); };
}

/* ================= MIJOZ / ZAVOD ================= */
App.clientSheet = function(id, cb, preset=''){
  const c = id ? C(id) : null;
  const sh = sheet(c ? 'Mijozni tahrirlash' : 'Yangi mijoz', `
    <label class="field"><span>Ism yoki nomi</span><input class="inp" id="cn" value="${esc(c ? c.name : (/\d{5,}/.test(preset) ? '' : preset))}" placeholder="Masalan: Akmal usta" autocomplete="off"></label>
    <label class="field"><span>Telefon</span><input class="inp num" id="cp" type="tel" inputmode="tel" value="${esc(c ? fPhone(c.phone) : (/\d{5,}/.test(preset) ? preset : ''))}" placeholder="+998 90 123 45 67"><small>SMS va qo‘ng‘iroq uchun</small></label>
    <label class="field"><span>Manzil</span><input class="inp" id="ca" value="${esc(c ? c.address : '')}" placeholder="Shahar, mahalla"></label>
    <label class="field"><span>Eski qarzi (ilovagacha bo‘lgan)</span><div class="inp-wrap"><input class="inp num" id="co" data-money inputmode="decimal" value="${c && c.openingDebt ? fm(c.openingDebt, ' ') : ''}" placeholder="0"><span class="suf">$</span></div></label>
    <label class="field"><span>Izoh</span><input class="inp" id="cnote" value="${esc(c ? c.note : '')}"></label>
    <div class="foot"><button class="btn btn-primary btn-block" data-ok>Saqlash</button></div>`, {focus:'#cn'});
  bindInputs(sh.el);
  $('[data-ok]', sh.el).onclick = async () => {
    const name = val('#cn', sh.el).trim(); if (!name) return toast('Ismni kiriting', true);
    const phone = normPhone(val('#cp', sh.el));
    const dup = phone && DB.clients.find(x => x.phone === phone && x.id !== id);
    if (dup && !(await confirmBox('Telefon takrorlandi', `${esc(dup.name)} ham shu raqamda. Baribir saqlaysizmi?`, 'Saqlash'))) return;
    const data = {name, phone, address: val('#ca', sh.el).trim(), openingDebt: rnd(nval('#co', sh.el)), note: val('#cnote', sh.el).trim()};
    let cid = id;
    if (c) Object.assign(c, data); else { cid = uid(); DB.clients.push({id:cid, created: today(), cts: Date.now(), ...data}); }
    sh.close(); await commit(c ? 'Saqlandi' : 'Mijoz qo‘shildi');
    if (cb) cb(cid); else render();
  };
};
App.delClient = async function(id){
  if (!(await confirmBox('Mijozni o‘chirish', 'Mijoz ro‘yxatdan o‘chiriladi.', 'O‘chirish', true))) return;
  DB.clients = DB.clients.filter(c => c.id !== id); await commit('O‘chirildi'); go('#/clients');
};
App.supplierSheet = function(id, cb){
  const s = id ? S(id) : null;
  const sh = sheet(s ? 'Zavodni tahrirlash' : 'Yangi zavod', `
    <label class="field"><span>Zavod nomi</span><input class="inp" id="sn" value="${esc(s ? s.name : '')}" placeholder="Masalan: Profil zavodi (Qo‘qon)"></label>
    <label class="field"><span>Telefon</span><input class="inp num" id="sp" type="tel" inputmode="tel" value="${esc(s ? fPhone(s.phone) : '')}" placeholder="+998"></label>
    <label class="field"><span>Eski qarzim (ilovagacha)</span><div class="inp-wrap"><input class="inp num" id="so" data-money inputmode="decimal" value="${s && s.openingDebt ? fm(s.openingDebt, ' ') : ''}" placeholder="0"><span class="suf">$</span></div></label>
    <label class="field"><span>Izoh</span><input class="inp" id="snote" value="${esc(s ? s.note : '')}" placeholder="Menejer ismi, karta raqami emas"></label>
    <div class="foot"><button class="btn btn-primary btn-block" data-ok>Saqlash</button></div>`, {focus:'#sn'});
  bindInputs(sh.el);
  $('[data-ok]', sh.el).onclick = async () => {
    const name = val('#sn', sh.el).trim(); if (!name) return toast('Nomini kiriting', true);
    const data = {name, phone: normPhone(val('#sp', sh.el)), openingDebt: rnd(nval('#so', sh.el)), note: val('#snote', sh.el).trim()};
    let sid = id;
    if (s) Object.assign(s, data); else { sid = uid(); DB.suppliers.push({id:sid, created: today(), cts: Date.now(), ...data}); }
    sh.close(); await commit(s ? 'Saqlandi' : 'Zavod qo‘shildi');
    if (cb) cb(sid); else render();
  };
};
App.delSupplier = async function(id){
  if (!(await confirmBox('Zavodni o‘chirish', 'Zavod ro‘yxatdan o‘chiriladi.', 'O‘chirish', true))) return;
  DB.suppliers = DB.suppliers.filter(s => s.id !== id); await commit('O‘chirildi'); go('#/suppliers');
};

/* ================= MAHSULOT ================= */
App.productSheet = function(id, cb){
  const p = id ? P(id) : null;
  const used = p && (DB.sales.some(s => s.items.some(i => i.pid === id)) || DB.purchases.some(x => x.items.some(i => i.pid === id)));
  let unit = p ? p.unit : 'm2', ral = p ? p.ral || '' : '', last = 'price';
  const sh = sheet(p ? 'Mahsulotni tahrirlash' : 'Yangi mahsulot', `
    <label class="field"><span>Nomi</span><input class="inp" id="pn" value="${esc(p ? p.name : '')}" placeholder="Masalan: Profnastil S-8 0,45 mm"></label>
    <label class="field"><span>Turi</span><select class="inp" id="pc">${CATS.map(c => `<option ${p && p.cat === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
    <div class="field"><span>O‘lchov birligi</span>${segHtml('unit', [['m2','m² (kv. metr)'],['m','Metr'],['dona','Dona']], unit)}
      ${used ? '<small style="margin-top:-8px">Bu mahsulotda harakat bor — birlikni o‘zgartirib bo‘lmaydi.</small>' : ''}</div>
    <div id="wBox"><label class="field"><span>Foydali eni (1 list), metr</span><div class="inp-wrap"><input class="inp num" id="pw" data-dec inputmode="decimal" value="${p && p.width ? fq(p.width) : ''}" placeholder="1,15"><span class="suf">m</span></div>
      <small>List soni × uzunligi kiritilganda m² o‘zi hisoblanadi. Masalan S-8: 1,15 m, NS-35: 1,0 m.</small></label></div>
    <label class="field"><span>1 pochkada qancha (<b class="u"></b>)</span><div class="inp-wrap"><input class="inp num" id="pk" data-dec inputmode="decimal" value="${p && p.packSize ? fq(p.packSize) : ''}" placeholder="Bo‘sh — pochka yo‘q"><span class="suf u"></span></div>
      <small>Masalan: profil 12 dona × 3 m = 36 m</small></label>
    <div class="grid2">
      <label class="field"><span>Zavod narxi (1 <b class="u"></b>)</span><input class="inp num" id="pcost" data-dec="4" inputmode="decimal" value="${p ? inMoney(p.cost) : ''}" placeholder="0"></label>
      <label class="field"><span>Ustama, %</span><input class="inp num" id="pmk" data-dec="2" inputmode="decimal" value="${p && p.cost ? fq(markup(p.cost, p.price), 1) : ''}" placeholder="15"></label>
    </div>
    <label class="field"><span>Sotuv narxi (1 <b class="u"></b>)</span><div class="inp-wrap"><input class="inp num" id="pprice" data-dec="4" inputmode="decimal" value="${p ? inMoney(p.price) : ''}" placeholder="0"><span class="suf">$</span></div><small id="pprofit"></small></label>
    <div class="grid2">
      ${p ? '' : `<label class="field"><span>Hozirgi qoldiq</span><input class="inp num" id="pst" data-dec inputmode="decimal" placeholder="0"></label>`}
      <label class="field"><span>Kam qolsa ogohlantir</span><input class="inp num" id="pmin" data-dec inputmode="decimal" value="${p && p.minStock ? fq(p.minStock) : ''}" placeholder="0"></label>
      <label class="field"><span>Qalinligi, mm</span><input class="inp num" id="pth" data-dec inputmode="decimal" value="${p && p.thick ? fq(p.thick) : ''}" placeholder="0,45"></label>
    </div>
    <div class="field"><span>Rangi (RAL)</span><div class="ral-pick" id="ralp"><button type="button" class="none" data-r="" aria-pressed="${!ral}">yo‘q</button>${RAL.map(r => `<button type="button" data-r="${r.c}" aria-pressed="${ral === r.c}" style="background:${r.h}" title="${r.c} ${esc(r.n)}" aria-label="RAL ${r.c} ${esc(r.n)}"></button>`).join('')}</div><small id="raln"></small></div>
    <div class="foot"><button class="btn btn-primary btn-block" data-ok>Saqlash</button></div>`, {focus: p ? null : '#pn'});
  const root = sh.el;
  bindInputs(root);
  const segEl = $('[data-seg="unit"]', root); if (used) segEl.style.pointerEvents = 'none', segEl.style.opacity = .6;
  const updUnit = () => { $$('.u', root).forEach(e => e.textContent = us(unit)); $('#wBox', root).classList.toggle('hidden', unit !== 'm2'); };
  const updPrice = src => {
    const cost = nval('#pcost', root);
    if (src === 'cost' || src === 'mk'){
      if (src === 'mk') last = 'mk';
      if (last === 'mk' && $('#pmk', root).value !== ''){ const pr = rnd(cost * (1 + nval('#pmk', root) / 100), 4); $('#pprice', root).value = pr ? fmtInput(String(pr), 4) : ''; }
      else if (cost > 0 && $('#pprice', root).value) $('#pmk', root).value = fq(markup(cost, nval('#pprice', root)), 1).replace(/ /g, '');
    } else { last = 'price'; $('#pmk', root).value = cost > 0 ? fq(markup(cost, nval('#pprice', root)), 1).replace(/ /g, '') : ''; }
    const pr = nval('#pprice', root);
    $('#pprofit', root).innerHTML = cost > 0 || pr > 0 ? `1 ${us(unit)} dan foyda: <b class="${profitCls(pr - cost)}">${fu(pr - cost)} $</b>` : '';
  };
  bindSeg(root, 'unit', v => { unit = v; updUnit(); updPrice('price'); });
  $('#pcost', root).addEventListener('input', () => updPrice('cost'));
  $('#pmk', root).addEventListener('input', () => updPrice('mk'));
  $('#pprice', root).addEventListener('input', () => updPrice('price'));
  const ralName = () => { const r = ralOf(ral); $('#raln', root).textContent = r ? `RAL ${r.c} — ${r.n}` : 'Rang ko‘rsatilmagan'; };
  $('#ralp', root).onclick = e => { const b = e.target.closest('[data-r]'); if (!b) return; ral = b.dataset.r; $$('#ralp button', root).forEach(x => x.setAttribute('aria-pressed', x === b)); ralName(); };
  updUnit(); updPrice('init'); ralName();
  $('[data-ok]', root).onclick = async () => {
    const name = val('#pn', root).trim(); if (!name) return toast('Nomini kiriting', true);
    const cost = rnd(nval('#pcost', root), 4), price = rnd(nval('#pprice', root), 4);
    if (price <= 0) return toast('Sotuv narxini kiriting', true);
    if (price < cost && !(await confirmBox('Narx past', 'Sotuv narxi zavod narxidan past. Baribir saqlaysizmi?', 'Saqlash', true))) return;
    const data = {name, cat: val('#pc', root), unit, width: unit === 'm2' ? rnd(nval('#pw', root), 4) : 0, packSize: rnd(nval('#pk', root), 3),
      cost, price, minStock: rnd(nval('#pmin', root), 3), thick: rnd(nval('#pth', root), 3), ral};
    let pid = id;
    if (p) Object.assign(p, data);
    else { pid = uid(); DB.products.push({id: pid, created: today(), cts: Date.now(), stock: rnd(nval('#pst', root), 3), archived:false, ...data}); }
    sh.close(); await commit(p ? 'Saqlandi' : 'Mahsulot qo‘shildi');
    if (cb) cb(pid); else render();
  };
};
App.adjustSheet = function(id){
  const p = P(id);
  const sh = sheet('Qoldiqni tuzatish', `<p class="muted small" style="margin-top:0">Hozir ilovada: <b>${esc(stockText(p))}</b>. Omborni sanab, haqiqiy qoldiqni kiriting.</p>
    <label class="field"><span>Haqiqiy qoldiq (${us(p.unit)})</span><input class="inp num" id="aq" data-dec inputmode="decimal" value="${fq(p.stock).replace(/ /g, ' ')}"></label>
    <label class="field"><span>Sababi</span><input class="inp" id="ar" placeholder="Masalan: inventarizatsiya, brak"></label>
    <div class="foot"><button class="btn btn-primary btn-block" data-ok>Saqlash</button></div>`);
  bindInputs(sh.el);
  $('[data-ok]', sh.el).onclick = async () => {
    const nq = rnd(nval('#aq', sh.el), 3), delta = rnd(nq - p.stock, 3);
    if (!delta) return sh.close();
    DB.adjustments.push({id: uid(), date: today(), ts: Date.now(), pid: id, delta, reason: val('#ar', sh.el).trim()});
    p.stock = nq; sh.close(); await commit('Qoldiq yangilandi'); render();
  };
};
App.archiveProduct = async function(id){ const p = P(id); p.archived = !p.archived; await commit(p.archived ? 'Arxivlandi' : 'Arxivdan chiqarildi'); render(); };
App.delProduct = async function(id){
  if (!(await confirmBox('Mahsulotni o‘chirish', 'Mahsulot butunlay o‘chiriladi.', 'O‘chirish', true))) return;
  DB.products = DB.products.filter(p => p.id !== id); DB.adjustments = DB.adjustments.filter(a => a.pid !== id);
  await commit('O‘chirildi'); go('#/products');
};

/* ================= TO‘LOVLAR ================= */
App.quickPay = function(){
  App.pickClient(id => { if (id) App.paySheet(id); });
};
App.paySheet = function(cid){
  const c = C(cid); const L = clientLedger(cid);
  const sh = sheet('To‘lov olish', `<div class="row" style="padding:0 0 12px;border:0"><div class="avatar">${esc(initials(c.name))}</div><div class="row-main"><div class="row-title">${esc(c.name)}</div>
      <div class="row-sub">${L.debt > 0 ? 'Qarzi: <b class="c-recv">' + fms(L.debt) + '</b>' + (RATE() > 0 ? ' ≈ ' + fsom(L.debt) : '') : 'Qarzi yo‘q'}</div></div></div>
    ${curField('pa', 'Summa', L.debt > 0 ? L.debt : 0, 'usd')}
    ${L.debt > 0 ? `<div class="quick"><button data-q="1">To‘liq ${fm(L.debt)}</button><button data-q=".5">Yarmi</button></div>` : ''}
    ${methodSeg('naqd')}
    <div class="grid2"><label class="field"><span>Sana</span><input class="inp" type="date" id="pd" value="${today()}"></label>
      <label class="field"><span>Izoh</span><input class="inp" id="pn" placeholder="ixtiyoriy"></label></div>
    <div id="prest" class="small muted" style="margin-bottom:8px"></div>
    ${c.phone ? `<label class="switch"><span>Mijozga SMS yuborish</span><input type="checkbox" id="psms" checked></label>` : ''}
    <div class="foot"><button class="btn btn-primary btn-block" data-ok>${ic('check')}To‘lovni saqlash</button></div>`, {focus:'#pa'});
  bindInputs(sh.el); bindSeg(sh.el, 'method', () => {});
  const rest = () => { const a = readCur(sh.el, 'pa').usd, r = rnd(L.debt - a); $('#prest', sh.el).innerHTML = a > 0 ? `To‘lovdan keyin: ${r > 0 ? 'qarz <b>' + fms(r) + '</b>' : r < 0 ? 'avans <b>' + fms(-r) + '</b>' : '<b>qarz to‘liq yopiladi</b>'}` : ''; };
  bindCur(sh.el, rest); rest();
  $$('[data-q]', sh.el).forEach(b => b.onclick = () => { setCur(sh.el, 'pa', rnd(L.debt * Number(b.dataset.q))); rest(); });
  $('[data-ok]', sh.el).onclick = async () => {
    const {usd: a, fx} = readCur(sh.el, 'pa'); if (a <= 0) return toast('Summani kiriting', true);
    const p = addPayment(cid, a, segVal(sh.el, 'method'), val('#pd', sh.el) || today(), val('#pn', sh.el).trim(), fx);
    const wantSms = $('#psms', sh.el) && $('#psms', sh.el).checked;
    sh.close(); await commit('To‘lov saqlandi');
    go('#/payment/' + p.id);
    if (wantSms) setTimeout(() => App.smsPay(p.id), 350);
  };
};
App.delPayment = async function(id){
  if (!(await confirmBox('To‘lovni o‘chirish', 'To‘lov o‘chirilsa, mijoz qarzi shuncha oshadi.', 'O‘chirish', true))) return;
  DB.payments = DB.payments.filter(p => p.id !== id); await commit('O‘chirildi'); render();
};
App.supPaySheet = function(sid){
  if (!sid){ if (!DB.suppliers.length) return App.supplierSheet(); return App.pickSupplier(id => App.supPaySheet(id)); }
  const s = S(sid); const L = supplierLedger(sid);
  const sh = sheet('Zavodga to‘lash', `<div class="row" style="padding:0 0 12px;border:0"><div class="avatar" style="background:var(--graphite);color:#fff">${ic('factory')}</div><div class="row-main"><div class="row-title">${esc(s.name)}</div>
      <div class="row-sub">${L.debt > 0 ? 'Qarzim: <b class="c-pay">' + fms(L.debt) + '</b>' + (RATE() > 0 ? ' ≈ ' + fsom(L.debt) : '') : 'Qarzim yo‘q'}</div></div></div>
    ${curField('sa', 'Summa', L.debt > 0 ? L.debt : 0, 'usd')}
    ${methodSeg('naqd')}
    <div class="grid2"><label class="field"><span>Sana</span><input class="inp" type="date" id="sd" value="${today()}"></label>
      <label class="field"><span>Izoh</span><input class="inp" id="sn" placeholder="ixtiyoriy"></label></div>
    <div class="foot"><button class="btn btn-primary btn-block" data-ok>${ic('check')}To‘lovni saqlash</button></div>`, {focus:'#sa'});
  bindInputs(sh.el); bindCur(sh.el); bindSeg(sh.el, 'method', () => {});
  $('[data-ok]', sh.el).onclick = async () => {
    const {usd: a, fx} = readCur(sh.el, 'sa'); if (a <= 0) return toast('Summani kiriting', true);
    DB.supPayments.push({id: uid(), date: val('#sd', sh.el) || today(), ts: Date.now(), supplierId: sid, amount: a, method: segVal(sh.el, 'method'), note: val('#sn', sh.el).trim(), ...fxOf(fx)});
    sh.close(); await commit('Zavodga to‘lov saqlandi'); render();
  };
};
App.delSupPayment = async function(id){
  if (!(await confirmBox('To‘lovni o‘chirish', 'O‘chirilsa, zavodga qarzingiz shuncha oshadi.', 'O‘chirish', true))) return;
  DB.supPayments = DB.supPayments.filter(p => p.id !== id); await commit('O‘chirildi'); render();
};
App.delSale = async function(id){
  const s = DB.sales.find(x => x.id === id);
  if (!(await confirmBox(`Sotuv №${s.no} ni o‘chirish`, 'Mahsulot omborga qaytadi, shu sotuvdagi to‘lov ham o‘chadi.', 'O‘chirish', true))) return;
  deleteSale(id); await commit('Sotuv o‘chirildi'); go('#/sales');
};
App.delPurchase = async function(id){
  const p = DB.purchases.find(x => x.id === id);
  if (!(await confirmBox(`Kirim №${p.no} ni o‘chirish`, 'Mahsulot ombordan ayiriladi, zavod qarzi kamayadi.', 'O‘chirish', true))) return;
  const sid = p.supplierId; deletePurchase(id); await commit('Kirim o‘chirildi'); go('#/supplier/' + sid);
};

/* ================= XARAJAT ================= */
App.expenseSheet = function(){
  const sh = sheet('Xarajat', `${curField('ea', 'Summa', 0, 'usd')}
    <label class="field"><span>Turi</span><select class="inp" id="ec">${EXP_CATS.map(c => `<option>${c}</option>`).join('')}</select></label>
    <div class="grid2"><label class="field"><span>Sana</span><input class="inp" type="date" id="ed" value="${today()}"></label>
      <label class="field"><span>Izoh</span><input class="inp" id="en" placeholder="ixtiyoriy"></label></div>
    <div class="foot"><button class="btn btn-primary btn-block" data-ok>Saqlash</button></div>`, {focus:'#ea'});
  bindInputs(sh.el); bindCur(sh.el);
  $('[data-ok]', sh.el).onclick = async () => {
    const {usd: a, fx} = readCur(sh.el, 'ea'); if (a <= 0) return toast('Summani kiriting', true);
    DB.expenses.push({id: uid(), date: val('#ed', sh.el) || today(), ts: Date.now(), cat: val('#ec', sh.el), amount: a, note: val('#en', sh.el).trim(), ...fxOf(fx)});
    sh.close(); await commit('Xarajat saqlandi'); render();
  };
};
App.delExpense = async function(id){
  if (!(await confirmBox('Xarajatni o‘chirish', '', 'O‘chirish', true))) return;
  DB.expenses = DB.expenses.filter(e => e.id !== id); await commit('O‘chirildi'); render();
};

/* ================= SMS va ulashish ================= */
function smsPreview(c, text){
  const sh = sheet('SMS', `<p class="small muted" style="margin-top:0">${esc(c.name)}, ${esc(fPhone(c.phone))}</p>
    <textarea class="inp" id="smst" rows="5">${esc(text)}</textarea><div class="small muted mt-s" id="smsc"></div>
    <p class="small muted">SMS telefoningizdagi SMS ilovasida ochiladi va sizning raqamingizdan, operator tarifi bo‘yicha yuboriladi.</p>
    <div class="foot"><a class="btn btn-primary btn-block" id="smsgo" href="#">${ic('sms')}SMS ilovasini ochish</a></div>`);
  const upd = () => { const t = smsText($('#smst', sh.el).value, {}); const pr = smsParts(t);
    $('#smsc', sh.el).textContent = `${pr.len} belgi, ${pr.n} ta SMS${pr.uni ? ' (maxsus belgilar bor)' : ''}`;
    $('#smsgo', sh.el).href = smsHref(c.phone, t); };
  $('#smst', sh.el).addEventListener('input', upd); upd();
  $('#smsgo', sh.el).addEventListener('click', () => setTimeout(() => sh.close(), 400));
}
App.smsSale = function(id){
  const s = DB.sales.find(x => x.id === id); const c = s && C(s.clientId);
  if (!c || !c.phone) return toast('Mijozning telefoni yo‘q', true);
  const d = clientLedger(c.id).debt;
  smsPreview(c, smsText(DB.settings.sms.sale, {ism:c.name, ...smsFx('summa', s.total), ...smsFx('tolandi', s.paid), ...smsFx('qarz', Math.max(0, s.total - s.paid)), ...smsFx('jami_qarz', Math.max(0, d)), muddat: s.due ? fd(s.due) : '', sana: fd(s.date)}));
};
App.smsDebt = function(cid){
  const c = C(cid); if (!c || !c.phone) return toast('Mijozning telefoni yo‘q', true);
  const L = clientLedger(cid);
  const dues = L.sales.filter(s => L.rem[s.id] > 0 && s.due).map(s => s.due).sort();
  smsPreview(c, smsText(DB.settings.sms.debt, {ism:c.name, ...smsFx('jami_qarz', Math.max(0, L.debt)), muddat: dues[0] ? fd(dues[0]) : ''}));
};
async function shareText(title, text){
  try { if (navigator.share){ await navigator.share({title, text}); return; } } catch(e){ if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text); toast('Matn nusxalandi'); }
  catch(e){ const sh = sheet(title, `<textarea class="inp" rows="12">${esc(text)}</textarea>`); }
}
const plain = s => String(s).replace(/[  ]/g, ' ').replace(/−/g, '-');
App.shareSale = function(id){
  const s = DB.sales.find(x => x.id === id); const c = C(s.clientId);
  const L = c ? clientLedger(c.id) : null;
  let t = `${DB.settings.shop || 'TUNIKA'}${DB.settings.phone ? ' ' + fPhone(DB.settings.phone) : ''}\nChek №${s.no}, ${fd(s.date)} ${ftime(s.ts)}\n${c ? 'Mijoz: ' + c.name + '\n' : ''}\n`;
  s.items.forEach((it, i) => { t += `${i + 1}) ${it.name}\n   ${it.desc}\n   ${fq(it.qty)} ${us(it.unit)} × ${fu(it.price)} = ${fm(it.sum)}\n`; });
  if (s.discount) t += `\nJami: ${fm(s.gross)}\nChegirma: ${fm(s.discount)}`;
  t += `\nTo‘lanadi: ${fms(s.total)}\nTo‘landi${s.paid > 0 ? ' (' + (METHODS[s.method] || 'Naqd') + ')' : ''}: ${fm(s.paid)}`;
  if (L && L.rem[s.id] > 0) t += `\nShu chekdan qarz: ${fm(L.rem[s.id])}`;
  if (L) t += `\nUmumiy qarz: ${fms(L.debt)}${RATE() > 0 ? ' (' + fsom(L.debt) + ')' : ''}`;
  shareText(`Chek №${s.no}`, plain(t));
};
/* ================= Chek: PDF va Word (.docx) fayl ================= */
function receiptData(s){
  const c = s.clientId ? C(s.clientId) : null, L = c ? clientLedger(c.id) : null;
  const rem = L ? L.rem[s.id] : Math.max(0, s.total - s.paid);
  const P = x => plain(String(x == null ? '' : x)).trim();
  const pre = s.discount ? [['Jami', fms(s.gross)], ['Chegirma', fms(-s.discount)]] : [];
  const chips = [];
  if (s.paid > 0) chips.push({k:'paid', l:`To‘landi · ${METHODS[s.method] || 'Naqd'}`, v:fms(s.paid)});
  if (rem > 0) chips.push({k:'debt', l: s.due ? `Nasiya · ${fd(s.due)} gacha` : 'Nasiyaga qoldi', v:fms(rem)});
  if (!chips.length) chips.push({k:'paid', l:'To‘landi', v:fms(s.paid)});
  const post = [];
  if (L){ post.push([L.debt < 0 ? 'Mijozning avansi' : 'Mijozning umumiy qarzi', fms(Math.abs(L.debt)), 1]); if (RATE() > 0 && L.debt) post.push(['So‘mda (bugungi kurs)', fsom(Math.abs(L.debt))]); }
  return {
    no: s.no, shop: P(DB.settings.shop || 'TUNIKA'), phone: P(fPhone(DB.settings.phone) || ''),
    date: P(`${fd(s.date)} ${ftime(s.ts)}`), title: P(`Chek №${s.no}, ${fd(s.date)} ${ftime(s.ts)}`),
    client: c ? {name: P(c.name), phone: P(c.phone ? fPhone(c.phone) : ''), ini: P(initials(c.name))} : null,
    items: s.items.map(it => ({name: P(it.name), desc: P(it.desc), calc: P(`${fq(it.qty)} ${us(it.unit)} × ${fu(it.price)}`), sum: P(fms(it.sum))})),
    pre: pre.map(([l, v]) => [P(l), P(v)]), grand: ['To‘lanadi', P(fms(s.total))],
    chips: chips.map(x => ({k: x.k, l: P(x.l), v: P(x.v)})), post: post.map(([l, v, b]) => [P(l), P(v), b || 0]),
    note: P(s.note || '')
  };
}
/* Nasiyadan to‘lov cheki: o‘sha paytdagi qarz (oldin / keyin) */
function payDebtAfter(p){
  const L = clientLedger(p.clientId);
  let after = L.opening || 0;
  for (const s of L.sales) if (byTime(s, p) <= 0) after += s.total;
  for (const x of L.pays) if (x.id === p.id || byTime(x, p) < 0) after -= x.amount;
  return rnd(after);
}
function payReceiptData(p){
  const c = C(p.clientId) || {name: '—'}, P = x => plain(String(x == null ? '' : x)).trim();
  const after = payDebtAfter(p), before = rnd(after + p.amount);
  const post = []; const fx = fxNote(p); if (fx) post.push(['Valyutada', fx]);
  return {
    no: '', label: 'To‘lov cheki', shop: P(DB.settings.shop || 'TUNIKA'), phone: P(fPhone(DB.settings.phone) || ''),
    date: P(`${fd(p.date)} ${ftime(p.ts)}`), title: P(`To‘lov cheki, ${fd(p.date)} ${ftime(p.ts)}`),
    client: {name: P(c.name), phone: P(c.phone ? fPhone(c.phone) : ''), ini: P(initials(c.name))},
    items: [], pre: [['To‘lovdan oldin qarz', P(fms(Math.max(0, before)))]], grand: ['Qabul qilindi', P(fms(p.amount))],
    chips: [{k: 'paid', l: 'To‘lov usuli', v: P(METHODS[p.method] || 'Naqd')},
      after > 0 ? {k: 'debt', l: 'Qolgan qarz', v: P(fms(after))} : {k: 'paid', l: after < 0 ? 'Avans' : 'Qarz to‘liq yopildi', v: P(fms(Math.abs(after)))}],
    post: post.map(([l, v]) => [P(l), P(v), 0]), note: P(p.note || ''), after
  };
}
const receiptText = d => [d.shop + (d.phone ? ' ' + d.phone : ''), d.title, d.client ? 'Mijoz: ' + d.client.name : '', '',
  ...d.items.map((it, i) => `${i + 1}) ${it.name}\n   ${it.desc ? it.desc + '\n   ' : ''}${it.calc} = ${it.sum}`),
  ...d.pre.map(([l, v]) => `${l}: ${v}`), `${d.grand[0]}: ${d.grand[1]}`, ...d.chips.map(x => `${x.l}: ${x.v}`), ...d.post.map(([l, v]) => `${l}: ${v}`),
  d.note ? 'Izoh: ' + d.note : '', '', 'Rahmat!'].filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n');
App.smsPay = function(id){
  const p = DB.payments.find(x => x.id === id), c = p && C(p.clientId);
  if (!c || !c.phone) return toast('Mijozning telefoni yo‘q', true);
  smsPreview(c, smsText(DB.settings.sms.pay, {ism: c.name, ...smsFx('summa', p.amount), ...smsFx('jami_qarz', Math.max(0, payDebtAfter(p)))}));
};
App.sharePayMenu = function(id){
  const p = DB.payments.find(x => x.id === id); if (!p) return;
  const d = payReceiptData(p);
  shareReceiptMenu(d, `Tolov-cheki-${p.date}`, 'To‘lov chekini yuborish', () => shareText('To‘lov cheki', receiptText(d)));
};
/* Ekrandagi chek — ilova dizaynida (binafsha + laym) */
function receiptHtml(d){
  const row = ([l, v, b]) => `<div class="rc-row${b ? ' b' : ''}"><span>${esc(l)}</span><b>${esc(v)}</b></div>`;
  return `<div class="rc-head"><div class="rc-shop">${esc(d.shop)}</div>${d.phone ? `<div class="rc-phone">${esc(d.phone)}</div>` : ''}
      <div class="rc-meta"><span class="rc-pill">${esc(d.label || 'Chek №' + d.no)}</span><span class="rc-pill">${esc(d.date)}</span></div></div>
    ${d.client ? `<div class="rc-client"><div class="rc-av">${esc(d.client.ini)}</div><div class="rc-cl"><div class="rc-cl-l">Mijoz</div><div class="rc-cl-n">${esc(d.client.name)}</div>${d.client.phone ? `<div class="rc-cl-p">${esc(d.client.phone)}</div>` : ''}</div></div>` : ''}
    <div class="rc-items">${d.items.map(it => `<div class="rc-it"><div class="rc-it-m"><div class="rc-it-n">${esc(it.name)}</div>${it.desc ? `<div class="rc-it-d">${esc(it.desc)}</div>` : ''}<span class="rc-it-c">${esc(it.calc)}</span></div><div class="rc-it-s">${esc(it.sum)}</div></div>`).join('')}</div>
    ${d.pre.length ? `<div class="rc-rows">${d.pre.map(row).join('')}</div>` : ''}
    <div class="rc-grand"><span>${esc(d.grand[0])}</span><b>${esc(d.grand[1])}</b></div>
    <div class="rc-pay">${d.chips.map(x => `<div class="rc-chip ${x.k}"><span>${esc(x.l)}</span><b>${esc(x.v)}</b></div>`).join('')}</div>
    ${d.post.length ? `<div class="rc-rows">${d.post.map(row).join('')}</div>` : ''}
    ${d.note ? `<div class="rc-note">Izoh: ${esc(d.note)}</div>` : ''}
    <div class="rc-foot">Xaridingiz uchun rahmat!</div>`;
}
/* Chek rasmi (PDF uchun) — ekrandagi chek bilan bir xil dizayn, oq fonda */
const RC = {ink:'#0B0B0F', ink2:'#6C6C72', ink3:'#8E8E93', line:'#E3E3E8', card2:'#F2F2F7', acc:'#6D32E8', acc2:'#8B55FF', limeSoft:'#EFF9D2', limeInk:'#4C7A00', red:'#D6334B', redSoft:'#FCE6EA'};
function receiptCanvas(d){
  const W = 560, PAD = 30, SC = 2, F = '"Onest",-apple-system,"Segoe UI",Roboto,Arial,sans-serif';
  const cv = document.createElement('canvas'), x = cv.getContext('2d');
  const wrap = (t, font, max) => { x.font = font; const out = []; let line = '';
    for (const w of String(t).split(/\s+/)){ const tryL = line ? line + ' ' + w : w;
      if (x.measureText(tryL).width > max && line){ out.push(line); line = w; } else line = tryL; }
    if (line) out.push(line); return out; };
  const tw = (t, font) => { x.font = font; return x.measureText(t).width; };
  const draw = paint => {
    let y = 0;
    const T = (t, font, col, X, Y, al = 'left') => { if (!paint) return; x.font = font; x.fillStyle = col; x.textAlign = al; x.fillText(t, X, Y); };
    const R = (X, Y, w, h, r, fill) => { if (!paint) return; x.fillStyle = fill; x.beginPath(); if (x.roundRect) x.roundRect(X, Y, w, h, r); else x.rect(X, Y, w, h); x.fill(); };
    const grad = () => { const g = x.createLinearGradient(0, 0, W, 0); g.addColorStop(0, RC.acc); g.addColorStop(1, RC.acc2); return g; };
    const rows = list => { for (const [l, v, b] of list){ T(l, `${b ? 600 : 400} 15px ${F}`, b ? RC.ink : RC.ink2, PAD + 2, y + 19); T(v, `${b ? 700 : 600} 15px ${F}`, RC.ink, W - PAD - 2, y + 19, 'right'); y += 28; } };
    if (paint){ x.fillStyle = '#fff'; x.fillRect(0, 0, W, cv.height / SC); x.fillStyle = grad(); x.fillRect(0, 0, W, 8); }
    y = 30;
    for (const l of wrap(d.shop, `700 26px ${F}`, W - PAD * 2)){ T(l, `700 26px ${F}`, RC.ink, W / 2, y + 26, 'center'); y += 32; }
    if (d.phone){ T(d.phone, `15px ${F}`, RC.ink2, W / 2, y + 16, 'center'); y += 22; }
    y += 10;
    const pills = [d.label || `Chek №${d.no}`, d.date], pf = `500 13px ${F}`, pws = pills.map(p => tw(p, pf) + 24), gap = 8;
    let px = (W - pws.reduce((a, b) => a + b, 0) - gap) / 2;
    pills.forEach((p, i) => { R(px, y, pws[i], 28, 14, RC.card2); T(p, pf, RC.ink2, px + pws[i] / 2, y + 19, 'center'); px += pws[i] + gap; });
    y += 28 + 18;
    if (d.client){
      const lines = wrap(d.client.name, `600 17px ${F}`, W - PAD * 2 - 90);
      const h = 30 + lines.length * 22 + (d.client.phone ? 20 : 0) + 10;
      R(PAD, y, W - PAD * 2, h, 16, RC.card2);
      if (paint){ x.fillStyle = RC.acc; x.beginPath(); x.arc(PAD + 34, y + h / 2, 21, 0, Math.PI * 2); x.fill(); }
      T(d.client.ini, `600 15px ${F}`, '#fff', PAD + 34, y + h / 2 + 5, 'center');
      let yy = y + 26; T('MIJOZ', `600 11px ${F}`, RC.ink3, PAD + 68, yy);
      for (const l of lines){ yy += 22; T(l, `600 17px ${F}`, RC.ink, PAD + 68, yy); }
      if (d.client.phone){ yy += 20; T(d.client.phone, `14px ${F}`, RC.ink2, PAD + 68, yy); }
      y += h + 6;
    }
    d.items.forEach(it => {
      y += 14;
      const sf = `700 16px ${F}`, sw = tw(it.sum, sf);
      const nl = wrap(it.name, `600 17px ${F}`, W - PAD * 2 - sw - 20);
      T(it.sum, sf, RC.ink, W - PAD, y + 18, 'right');
      for (const l of nl){ T(l, `600 17px ${F}`, RC.ink, PAD, y + 18); y += 23; }
      if (it.desc) for (const l of wrap(it.desc, `14px ${F}`, W - PAD * 2)){ T(l, `14px ${F}`, RC.ink2, PAD, y + 15); y += 19; }
      const cf = `13px ${F}`, cw = tw(it.calc, cf) + 20;
      y += 5; R(PAD, y, cw, 26, 13, RC.card2); T(it.calc, cf, RC.ink2, PAD + 10, y + 17.5); y += 26 + 14;
      R(PAD, y, W - PAD * 2, 1, 0, RC.line);
    });
    y += 12;
    rows(d.pre);
    y += 4; const gh = 66;
    if (paint){ x.fillStyle = grad(); x.beginPath(); if (x.roundRect) x.roundRect(PAD, y, W - PAD * 2, gh, 18); else x.rect(PAD, y, W - PAD * 2, gh); x.fill(); }
    T(d.grand[0], `500 15px ${F}`, 'rgba(255,255,255,.85)', PAD + 18, y + 39);
    T(d.grand[1], `700 26px ${F}`, '#fff', W - PAD - 18, y + 43, 'right');
    y += gh + 10;
    const n = d.chips.length, cg = 10, chW = (W - PAD * 2 - cg * (n - 1)) / n, chH = 64;
    d.chips.forEach((c, i) => {
      const cx = PAD + i * (chW + cg), fg = c.k === 'debt' ? RC.red : RC.limeInk;
      R(cx, y, chW, chH, 14, c.k === 'debt' ? RC.redSoft : RC.limeSoft);
      T(c.l, `500 13px ${F}`, fg, cx + 14, y + 25); T(c.v, `700 19px ${F}`, fg, cx + 14, y + 51);
    });
    y += chH + 10;
    rows(d.post);
    if (d.note){ y += 4; for (const l of wrap('Izoh: ' + d.note, `italic 14px ${F}`, W - PAD * 2)){ T(l, `italic 14px ${F}`, RC.ink2, PAD, y + 16); y += 20; } }
    y += 14;
    if (paint){ x.strokeStyle = RC.line; x.setLineDash([5, 5]); x.lineWidth = 1; x.beginPath(); x.moveTo(PAD, y); x.lineTo(W - PAD, y); x.stroke(); x.setLineDash([]); }
    y += 28; T('Xaridingiz uchun rahmat!', `500 14px ${F}`, RC.ink3, W / 2, y, 'center');
    return y + 28;
  };
  cv.width = W * SC; cv.height = 10;
  x.scale(SC, SC); const H = Math.ceil(draw(false));
  cv.width = W * SC; cv.height = H * SC; x.scale(SC, SC); draw(true);
  return cv;
}
const enc = s => new TextEncoder().encode(s);
function concatBytes(parts){ const n = parts.reduce((a, p) => a + p.length, 0), out = new Uint8Array(n); let o = 0; for (const p of parts){ out.set(p, o); o += p.length; } return out; }
/* Bitta sahifali PDF: chek rasmi (JPEG) bilan */
async function receiptPdf(d){
  try { if (document.fonts) await Promise.all(['500 15px Onest', '600 17px Onest', '700 26px Onest'].map(f => document.fonts.load(f))); } catch(e){}
  const cv = receiptCanvas(d);
  const jpg = new Uint8Array(await (await new Promise(r => cv.toBlob(r, 'image/jpeg', .92))).arrayBuffer());
  const pw = 420, ph = Math.round(pw * cv.height / cv.width);
  const content = `q ${pw} 0 0 ${ph} 0 0 cm /Im0 Do Q`;
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`,
    null,
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`
  ];
  const parts = [enc('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n')], offs = []; let pos = parts[0].length;
  objs.forEach((o, i) => {
    offs.push(pos);
    const p = i === 3
      ? concatBytes([enc(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${cv.width} /Height ${cv.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`), jpg, enc('\nendstream\nendobj\n')])
      : enc(`${i + 1} 0 obj\n${o}\nendobj\n`);
    parts.push(p); pos += p.length;
  });
  let xref = `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (const o of offs) xref += String(o).padStart(10, '0') + ' 00000 n \n';
  parts.push(enc(`${xref}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${pos}\n%%EOF`));
  return new Blob([concatBytes(parts)], {type: 'application/pdf'});
}
/* Oddiy ZIP (siqishsiz) — .docx uchun */
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++){ let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = b => { let c = ~0; for (let i = 0; i < b.length; i++) c = CRC_T[(c ^ b[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
function zipStore(files){
  const loc = [], cen = []; let off = 0;
  const dt = new Date(), dosT = (dt.getHours() << 11) | (dt.getMinutes() << 5) | (dt.getSeconds() >> 1), dosD = ((dt.getFullYear() - 1980) << 9) | ((dt.getMonth() + 1) << 5) | dt.getDate();
  for (const [name, data] of files){
    const nm = enc(name), d = typeof data === 'string' ? enc(data) : data, crc = crc32(d);
    const h = new DataView(new ArrayBuffer(30));
    [[0,0x04034b50,4],[4,20,2],[6,0x0800,2],[8,0,2],[10,dosT,2],[12,dosD,2],[14,crc,4],[18,d.length,4],[22,d.length,4],[26,nm.length,2],[28,0,2]].forEach(([o,v,s]) => s === 4 ? h.setUint32(o, v, true) : h.setUint16(o, v, true));
    const c = new DataView(new ArrayBuffer(46));
    [[0,0x02014b50,4],[4,20,2],[6,20,2],[8,0x0800,2],[10,0,2],[12,dosT,2],[14,dosD,2],[16,crc,4],[20,d.length,4],[24,d.length,4],[28,nm.length,2],[30,0,2],[32,0,2],[34,0,2],[36,0,2],[38,0,4],[42,off,4]].forEach(([o,v,s]) => s === 4 ? c.setUint32(o, v, true) : c.setUint16(o, v, true));
    loc.push(new Uint8Array(h.buffer), nm, d); cen.push(new Uint8Array(c.buffer), nm);
    off += 30 + nm.length + d.length;
  }
  const cd = concatBytes(cen), e = new DataView(new ArrayBuffer(22));
  [[0,0x06054b50,4],[4,0,2],[6,0,2],[8,files.length,2],[10,files.length,2],[12,cd.length,4],[16,off,4],[20,0,2]].forEach(([o,v,s]) => s === 4 ? e.setUint32(o, v, true) : e.setUint16(o, v, true));
  return concatBytes([...loc, cd, new Uint8Array(e.buffer)]);
}
function receiptDocx(d){
  const X = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const run = (t, o = {}) => `<w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/>${o.b ? '<w:b/>' : ''}${o.i ? '<w:i/>' : ''}${o.color ? `<w:color w:val="${o.color}"/>` : ''}<w:sz w:val="${o.sz || 22}"/></w:rPr><w:t xml:space="preserve">${X(t)}</w:t></w:r>`;
  const par = (inner, o = {}) => `<w:p><w:pPr><w:spacing w:before="${o.before || 0}" w:after="${o.after == null ? 60 : o.after}"/>${o.al ? `<w:jc w:val="${o.al}"/>` : ''}${o.shd ? `<w:shd w:val="clear" w:color="auto" w:fill="${o.shd}"/>` : ''}</w:pPr>${inner}</w:p>`;
  const B = 'w:val="single" w:sz="4" w:space="0" w:color="E3E3E8"';
  const cell = (inner, w, o = {}) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${o.shd ? `<w:shd w:val="clear" w:color="auto" w:fill="${o.shd}"/>` : ''}</w:tcPr>${inner}</w:tc>`;
  const tbl = (rows, grid, borders) => `<w:tbl><w:tblPr><w:tblW w:w="${grid.reduce((a, b) => a + b, 0)}" w:type="dxa"/>${borders ? `<w:tblBorders><w:top ${B}/><w:bottom ${B}/><w:insideH ${B}/></w:tblBorders>` : ''}<w:tblCellMar><w:top w:w="60" w:type="dxa"/><w:bottom w:w="60" w:type="dxa"/><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${grid.map(g => `<w:gridCol w:w="${g}"/>`).join('')}</w:tblGrid>${rows.join('')}</w:tbl>`;
  const G = [500, 4100, 2600, 1800];
  const head = `<w:tr>${['№', 'Mahsulot', 'Miqdor × narx', 'Summa'].map((h, i) => cell(par(run(h, {b: 1, sz: 20, color: 'FFFFFF'}), {after: 0, al: i === 3 ? 'right' : null}), G[i], {shd: '6D32E8'})).join('')}</w:tr>`;
  const rows = d.items.map((it, i) => `<w:tr>${cell(par(run(String(i + 1), {sz: 20}), {after: 0}), G[0])}${cell(par(run(it.name, {b: 1, sz: 20}), {after: 0}) + (it.desc ? par(run(it.desc, {sz: 18, color: '6B7680'}), {after: 0}) : ''), G[1])}${cell(par(run(it.calc, {sz: 20}), {after: 0}), G[2])}${cell(par(run(it.sum, {b: 1, sz: 20}), {after: 0, al: 'right'}), G[3])}</w:tr>`);
  const TG = [6000, 3000];
  const trow = (l, v, o = {}) => `<w:tr>${cell(par(run(l, {b: o.b, sz: o.sz || 20, color: o.color || (o.b ? null : '6C6C72')}), {after: 0}), TG[0], {shd: o.shd})}${cell(par(run(v, {b: 1, sz: o.sz || 20, color: o.color}), {after: 0, al: 'right'}), TG[1], {shd: o.shd})}</w:tr>`;
  const trows = [
    ...d.pre.map(([l, v]) => trow(l, v)),
    trow(d.grand[0], d.grand[1], {b: 1, sz: 28, color: 'FFFFFF', shd: '6D32E8'}),
    ...d.chips.map(c => trow(c.l, c.v, {b: 1, sz: 22, color: c.k === 'debt' ? 'D6334B' : '4C7A00', shd: c.k === 'debt' ? 'FCE6EA' : 'EFF9D2'})),
    ...d.post.map(([l, v, b]) => trow(l, v, {b}))
  ];
  const body = par(run(d.shop, {b: 1, sz: 36, color: '0B0B0F'}), {al: 'center', after: 40})
    + (d.phone ? par(run(d.phone, {sz: 20, color: '6C6C72'}), {al: 'center', after: 20}) : '')
    + par(run(d.title, {sz: 20, color: '6D32E8', b: 1}), {al: 'center', after: 200})
    + (d.client ? par(run('Mijoz: ', {sz: 22, color: '6C6C72'}) + run(d.client.name, {b: 1, sz: 22}) + (d.client.phone ? run('   ' + d.client.phone, {sz: 20, color: '6C6C72'}) : ''), {after: 160}) : '')
    + (d.items.length ? tbl([head, ...rows], G, true) + par('', {after: 120}) : '') + tbl(trows, TG, false)
    + (d.note ? par(run('Izoh: ' + d.note, {i: 1, sz: 20, color: '6C6C72'}), {before: 160}) : '')
    + par(run('Xaridingiz uchun rahmat!', {sz: 20, color: '8E8E93'}), {al: 'center', before: 300});
  const doc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1000" w:right="1100" w:bottom="1000" w:left="1100" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const bytes = zipStore([
    ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
    ['word/document.xml', doc]
  ]);
  return new Blob([bytes], {type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
}
/* Faylni Telegram va boshqa ilovalarga ulashish; bo‘lmasa yuklab olish */
async function shareFile(file, title){
  try {
    if (navigator.canShare && navigator.canShare({files: [file]})){ await navigator.share({files: [file], title}); return true; }
  } catch(e){ if (e && e.name === 'AbortError') return false; }
  const url = URL.createObjectURL(file), a = document.createElement('a');
  a.href = url; a.download = file.name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  toast('Fayl yuklab olindi. Telegramda 📎 orqali yuboring');
  return true;
}
App.shareSaleMenu = function(id){
  const s = DB.sales.find(x => x.id === id); if (!s) return;
  shareReceiptMenu(receiptData(s), `Chek-${s.no}-${s.date}`, `Chek №${s.no}ni yuborish`, () => App.shareSale(id));
};
function shareReceiptMenu(d, name, title, txt){
  const files = {};
  const sh = sheet(title, `<p class="small muted" style="margin-top:0">Fayl tayyorlanadi. Ochilgan oynada <b>Telegram</b>ni tanlang.</p>
    <div class="share-grid">
      <button class="share-opt" data-k="pdf" disabled><span class="so-ic so-pdf">PDF</span><b>PDF fayl</b><small>Hamma telefonda ochiladi</small></button>
      <button class="share-opt" data-k="docx" disabled><span class="so-ic so-doc">W</span><b>Word fayl</b><small>.docx, tahrirlasa bo‘ladi</small></button>
      <button class="share-opt" data-k="txt"><span class="so-ic so-txt">Aa</span><b>Matn</b><small>Xabar sifatida</small></button>
    </div>`);
  (async () => {
    try {
      files.pdf = new File([await receiptPdf(d)], name + '.pdf', {type: 'application/pdf'});
      files.docx = new File([receiptDocx(d)], name + '.docx', {type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
      $$('.share-opt[disabled]', sh.el).forEach(b => b.disabled = false);
    } catch(e){ console.error(e); toast('Fayl tayyorlashda xato', true); }
  })();
  sh.el.addEventListener('click', async e => {
    const b = e.target.closest('.share-opt'); if (!b || b.disabled) return;
    if (b.dataset.k === 'txt'){ sh.close(); return txt(); }
    if (await shareFile(files[b.dataset.k], d.label || `Chek №${d.no}`)) sh.close();
  });
}
App.shareClientAkt = function(cid){
  const c = C(cid); const L = clientLedger(cid); const e = clientEntries(L);
  let bal = 0, t = `Akt sverka: ${c.name}\n${DB.settings.shop || 'TUNIKA'}, ${fd(today())}\n\n`;
  for (const x of e){ bal = rnd(bal + x.delta); t += `${x.date ? fd(x.date) : 'Boshida'}  ${x.title}  ${x.delta > 0 ? '+' : '-'}${fm(Math.abs(x.delta))}  (qoldiq ${fm(bal)})\n`; }
  t += `\nJami olindi: ${fm(L.billed)}\nJami to‘landi: ${fm(L.paid)}\n${L.debt >= 0 ? 'Qarz' : 'Avans'}: ${fms(Math.abs(L.debt))}`;
  shareText('Akt sverka', plain(t));
};
App.shareSupAkt = function(sid){
  const s = S(sid); const L = supplierLedger(sid);
  const e = []; if (L.opening) e.push({date:'', ts:0, title:'Eski qarz', delta:L.opening});
  for (const p of L.purs) e.push({date:p.date, ts:p.ts, title:`Kirim №${p.no}`, delta:p.total});
  for (const p of L.pays) e.push({date:p.date, ts:p.ts + 1, title:'To‘lov', delta:-p.amount});
  e.sort(byTime);
  let bal = 0, t = `Akt sverka: ${s.name}\n${DB.settings.shop || 'TUNIKA'}, ${fd(today())}\n\n`;
  for (const x of e){ bal = rnd(bal + x.delta); t += `${x.date ? fd(x.date) : 'Boshida'}  ${x.title}  ${x.delta > 0 ? '+' : '-'}${fm(Math.abs(x.delta))}  (qoldiq ${fm(bal)})\n`; }
  t += `\nJami olindi: ${fm(L.billed)}\nJami to‘landi: ${fm(L.paid)}\nQarzim: ${fms(L.debt)}`;
  shareText('Akt sverka', plain(t));
};
