/* ==========================================================
   Sahifalar
   ========================================================== */
function shortNum(v){
  const a = Math.abs(v);
  if (a < 1e4) return fm(v);
  const s = a >= 1e9 ? rnd(a / 1e9, 1) + ' mlrd' : a >= 1e6 ? rnd(a / 1e6, 1) + ' mln' : rnd(a / 1e3, 1) + ' ming';
  return (v < 0 ? '−' : '') + s.replace('.', ',');
}
const profitCls = v => v < 0 ? 'c-loss' : 'c-profit';
const signed = v => (v > 0 ? '+' : '') + fm(v);
function saleSummary(s){
  if (!s.items.length) return '';
  const first = s.items[0].name;
  return s.items.length > 1 ? `${first} va yana ${s.items.length - 1} ta` : first;
}
function saleRow(s, rem){
  const c = s.clientId ? C(s.clientId) : null;
  const left = rem != null ? rem : 0;
  return `<a class="row" href="#/sale/${s.id}">
    <div class="avatar num" style="font-size:13px">№${s.no}</div>
    <div class="row-main"><div class="row-title">${esc(c ? c.name : 'Mijozsiz')}</div>
      <div class="row-sub">${esc(saleSummary(s))}</div></div>
    <div class="row-end"><div class="row-amt">${fm(s.total)}</div>
      <div class="row-amt-sub">${left > 0 ? `<span class="badge b-recv">nasiya ${fm(left)}</span>` : `<span class="${profitCls(s.profit)}">${signed(s.profit)}</span>`}</div></div>
  </a>`;
}
function remMap(){
  const m = {};
  const ids = new Set(DB.sales.map(s => s.clientId).filter(Boolean));
  for (const id of ids) Object.assign(m, clientLedger(id).rem);
  return m;
}

/* ---------- Bosh sahifa ---------- */
route('/', function viewHome(){
  const t = today();
  const R = report(t, t);
  const M = report(t.slice(0, 8) + '01', t);
  const recv = totalRecv(), pay = totalPay();
  const od = overdueList().slice(0, 4);
  const low = lowStock().slice(0, 5);
  const recent = DB.sales.slice().sort((a, b) => -byTime(a, b)).slice(0, 6);
  const rm = remMap();
  const isEmpty = !DB.products.length && !DB.sales.length;
  const needBackup = !Sync.signedIn() && DB.sales.length > 0 && Date.now() - (DB.settings.lastBackup || 0) > 7 * 864e5;

  const top = `<div class="top-row"><div class="brand"><span class="wordmark">TUNIKA</span><span class="shopname">${esc(DB.settings.shop || 'Hisob-kitob')}</span></div>
      ${Sync.badge()}${DB.settings.pinHash ? `<button class="icon-btn" onclick="App.lock()" aria-label="Qulflash">${ic('lock')}</button>` : ''}
      <a class="icon-btn" href="#/settings" aria-label="Sozlamalar">${ic('gear')}</a></div>
    <div class="hero">
      <div class="hero-label">Bugungi foyda, ${fdLong(t)}</div>
      <div class="hero-num ${R.profit < 0 ? 'c-loss' : ''}" id="heroNum" data-v="${R.profit}">${fm(R.profit)}<small>$</small></div>
      ${RATE() > 0 ? `<div class="hero-som">≈ ${fsom(R.profit)}</div>` : ''}
      <div class="hero-meta"><span>Savdo <b class="num">${fm(R.revenue)}</b></span><span><b>${R.count}</b> ta sotuv</span><span>Tushum <b class="num">${fm(R.received)}</b></span></div>
      <button class="rate-chip ${RATE() > 0 ? '' : 'need'}" onclick="App.rateSheet()">${RATE() > 0 ? `Kurs: 1 $ = ${group(String(RATE()), '\u00A0')} so‘m` : 'Dollar kursini kiriting'}${ic('edit')}</button>
    </div>`;

  let body = '';
  if (PREVIEW) body += `<div class="banner" style="background:var(--wine-soft);border-color:#E6C3C8">${ic('alert')}<div><b>Ko‘rib chiqish nusxasi</b>Bu yerda SMS, zaxira fayli va server ishlamaydi. Haqiqiy ish ilovaning o‘z manzilida bo‘ladi.</div></div>`;
  if (DB.settings.demo) body += `<div class="banner" style="background:var(--blue-soft);border-color:#C3D3E8">${ic('alert')}<div><b>Bu namuna ma’lumot</b>Ko‘rib chiqing, keyin o‘chirib, o‘zingiznikini kiriting.</div><button class="btn btn-sm btn-primary" onclick="App.wipe()">O‘chirish</button></div>`;
  if (needBackup) body += `<div class="banner">${ic('alert')}<div><b>Server ulanmagan</b>Ma’lumot faqat shu telefonda turibdi.</div><a class="btn btn-sm btn-dark" href="#/settings">Ulash</a></div>`;
  if (isEmpty) body += `<div class="panel pad">
      <h2 style="font-family:var(--f-num);font-size:26px;margin:0 0 6px">Boshlash</h2>
      <p class="muted small" style="margin:0 0 12px">Uch qadamda tayyor bo‘lasiz:</p>
      <ol style="margin:0 0 14px;padding-left:20px;line-height:1.9">
        <li><a href="#/suppliers">Zavodni qo‘shing</a> — qarzlaringizni yuritish uchun</li>
        <li><a href="#/products">Mahsulot qo‘shing</a> — narx, eni, pochkada necha metr</li>
        <li><a href="#/sale">Birinchi sotuvni kiriting</a></li>
      </ol>
      ${Sync.signedIn() ? '' : `<button class="btn btn-block" onclick="App.loadDemo()">Namuna ma’lumot bilan ko‘rib chiqish</button>`}</div>`;

  body += `<div class="panel split mt">
      <a href="#/debts"><div class="lbl">Mijozlar qarzi</div><div class="big c-recv">${fm(recv)}</div><div class="cap">${RATE() > 0 ? '≈ ' + fsom(recv) : 'menga qaytadi'}</div></a>
      <a href="#/suppliers"><div class="lbl">Zavodga qarzim</div><div class="big c-pay">${fm(pay)}</div><div class="cap">${RATE() > 0 ? '≈ ' + fsom(pay) : 'men to‘layman'}</div></a>
    </div>
    <div class="panel stats mt">
      <div><div class="lbl">Oy savdosi</div><div class="val">${shortNum(M.revenue)}</div></div>
      <div><div class="lbl">Oy foydasi</div><div class="val ${profitCls(M.profit)}">${shortNum(M.profit)}</div></div>
      <div><div class="lbl">Sof foyda</div><div class="val ${profitCls(M.net)}">${shortNum(M.net)}</div></div>
    </div>
    <div class="actions mt">
      <a class="act" href="#/sale">${ic('receipt')}Sotuv</a>
      <button class="act" onclick="App.quickPay()">${ic('coin')}To‘lov olish</button>
      <a class="act" href="#/purchase">${ic('truck')}Zavoddan kirim</a>
      <button class="act" onclick="App.expenseSheet()">${ic('cash')}Xarajat</button>
    </div>`;

  if (od.length) body += `<div class="sec"><h2>Muddati o‘tgan</h2><a href="#/debts">Hammasi</a></div><div class="panel">${od.map(o => `
      <a class="row" href="#/client/${o.c.id}"><div class="avatar">${esc(initials(o.c.name))}</div>
        <div class="row-main"><div class="row-title">${esc(o.c.name)}</div><div class="row-sub">${o.days} kun kechikdi</div></div>
        <div class="row-end"><div class="row-amt c-pay">${fm(o.late)}</div><div class="row-amt-sub">jami ${fm(o.debt)}</div></div></a>`).join('')}</div>`;

  if (low.length) body += `<div class="sec"><h2>Kam qolgan</h2><a href="#/products">Ombor</a></div><div class="panel">${low.map(p => `
      <a class="row" href="#/product/${p.id}">${ralChip(p.ral)}<div class="row-main"><div class="row-title">${esc(p.name)}</div><div class="row-sub stock-low">${esc(stockText(p))}</div></div><div class="row-end muted small">${p.minStock > 0 ? 'min ' + fq(p.minStock) : ''}</div></a>`).join('')}</div>`;

  body += `<div class="sec"><h2>Oxirgi sotuvlar</h2><a href="#/sales">Tarix</a></div>`;
  body += recent.length ? `<div class="panel">${recent.map(s => saleRow(s, rm[s.id])).join('')}</div>`
    : `<div class="panel">${emptyBox('Hali sotuv yo‘q', 'Birinchi sotuvni pastdagi sariq tugma bilan kiriting.')}</div>`;

  return {top, body, after(){
    const el = $('#heroNum'); if (!el || !firstHome) return; firstHome = false;
    const v = Number(el.dataset.v); if (!v || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t0 = performance.now(), dur = 700;
    const step = now => { const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.firstChild.nodeValue = fm(v * e); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }};
}, 'home');

/* ---------- Sotuvlar tarixi ---------- */
let salesFilter = {p:'today', q:''};
function periodRange(p){
  const t = today();
  switch (p){
    case 'today': return [t, t];
    case 'yest': { const y = addDays(t, -1); return [y, y]; }
    case 'week': return [addDays(t, -6), t];
    case 'month': return [t.slice(0, 8) + '01', t];
    case 'pmonth': { const [y, m] = t.split('-').map(Number); const pm = m === 1 ? 12 : m - 1, py = m === 1 ? y - 1 : y; const last = new Date(py, pm, 0).getDate(); return [`${py}-${pad2(pm)}-01`, `${py}-${pad2(pm)}-${pad2(last)}`]; }
    case 'year': return [t.slice(0, 5) + '01-01', t];
    default: return ['2000-01-01', '2999-12-31'];
  }
}
const PERIODS = [['today','Bugun'],['yest','Kecha'],['week','7 kun'],['month','Shu oy'],['pmonth','O‘tgan oy'],['year','Shu yil'],['all','Hammasi']];
route('/sales', function viewSales(){
  const [a, b] = periodRange(salesFilter.p);
  const q = salesFilter.q.trim().toLowerCase();
  const rm = remMap();
  let list = DB.sales.filter(s => s.date >= a && s.date <= b);
  if (q) list = list.filter(s => ((C(s.clientId) || {}).name || 'mijozsiz').toLowerCase().includes(q) || s.items.some(i => i.name.toLowerCase().includes(q)) || String(s.no) === q.replace('№',''));
  list.sort((x, y) => -byTime(x, y));
  const tot = sum(list, s => s.total), pr = sum(list, s => s.profit);
  const top = topBar('Sotuvlar', {back:'#/more', sub:`${list.length} ta sotuv, ${fms(tot)}, foyda ${fm(pr)}`});
  const body = `<div class="pill-row">${PERIODS.map(([k, n]) => `<button class="pill" aria-pressed="${salesFilter.p === k}" onclick="salesFilter.p='${k}';render()">${n}</button>`).join('')}</div>
    <div class="search">${ic('search')}<input class="inp" placeholder="Mijoz, mahsulot yoki № bo‘yicha" value="${esc(salesFilter.q)}" oninput="salesFilter.q=this.value;clearTimeout(window._sq);window._sq=setTimeout(searchRender,350)"></div>
    <div class="panel">${list.length ? list.map(s => saleRow(s, rm[s.id])).join('') : emptyBox('Bu davrda sotuv yo‘q', 'Boshqa davrni tanlang yoki yangi sotuv kiriting.')}</div>`;
  return {top, body};
}, 'more');

/* ---------- Chek (sotuv ko‘rinishi) ---------- */
route('/sale/:id', function viewSale(id){
  const s = DB.sales.find(x => x.id === id);
  if (!s) return {top: topBar('Topilmadi', {back:'#/sales'}), body: emptyBox('Sotuv topilmadi', 'U o‘chirilgan bo‘lishi mumkin.')};
  const c = s.clientId ? C(s.clientId) : null;
  const L = c ? clientLedger(c.id) : null;
  const rem = L ? L.rem[s.id] : Math.max(0, s.total - s.paid);
  const top = topBar(`Sotuv №${s.no}`, {back:'#/sales', sub:`${fd(s.date)}, ${ftime(s.ts)}`});
  const body = `<div class="receipt" id="receipt">
      <div class="rh"><div class="wordmark">${esc(DB.settings.shop || 'TUNIKA')}</div><div class="s">${esc(fPhone(DB.settings.phone))}</div>
        <div class="s">Chek №${s.no}, ${fd(s.date)} ${ftime(s.ts)}</div></div>
      ${c ? `<div class="small" style="margin-bottom:8px">Mijoz: <b>${esc(c.name)}</b> ${c.phone ? esc(fPhone(c.phone)) : ''}</div>` : ''}
      ${s.items.map(it => `<div class="it"><div class="n">${esc(it.name)}</div>
        <div class="f"><span>${esc(it.desc)}</span></div>
        <div class="f"><span>${fq(it.qty)} ${us(it.unit)} × ${fu(it.price)}</span><b>${fm(it.sum)}</b></div></div>`).join('')}
      <div class="totals" style="border-top:1px dashed var(--line);padding-top:8px">
        ${s.discount ? `<div class="t"><span>Jami</span><span>${fm(s.gross)}</span></div><div class="t"><span>Chegirma</span><span>${fm(-s.discount)}</span></div>` : ''}
        <div class="t grand"><span>To‘lanadi</span><span>${fms(s.total)}</span></div>
        ${(s.rate || RATE()) > 0 ? `<div class="t"><span>So‘mda (kurs ${group(String(s.rate || RATE()), ' ')})</span><span style="font-weight:700">${fsom(s.total, s.rate || RATE())}</span></div>` : ''}
        <div class="t"><span>To‘landi (${METHODS[s.method] || 'Naqd'})</span><span>${fm(s.paid)}</span></div>
        ${rem > 0 ? `<div class="t"><span>Shu chekdan qarz</span><span class="c-recv" style="font-weight:700">${fm(rem)}</span></div>` : ''}
        ${s.due && rem > 0 ? `<div class="t"><span>To‘lov muddati</span><span>${fd(s.due)}</span></div>` : ''}
        ${L ? `<div class="t"><span>Mijozning umumiy qarzi</span><span style="font-weight:700">${fms(L.debt)}</span></div>${RATE() > 0 && L.debt ? `<div class="t"><span>So‘mda (bugungi kurs)</span><span>${fsom(L.debt)}</span></div>` : ''}` : ''}
      </div>
      ${s.note ? `<div class="small muted mt-s">Izoh: ${esc(s.note)}</div>` : ''}
    </div>
    <div class="btn-row mt no-print">
      <button class="btn btn-primary" onclick="App.smsSale('${s.id}')" ${c && c.phone ? '' : 'disabled'}>${ic('sms')}SMS</button>
      <button class="btn" onclick="App.shareSaleMenu('${s.id}')">${ic('share')}PDF / Word</button>
      <button class="btn" onclick="print()">${ic('print')}Chop etish</button>
    </div>
    <div class="sec no-print"><h2>Foyda</h2><span class="small muted">faqat sizga ko‘rinadi</span></div>
    <div class="panel no-print"><div class="tbl-wrap"><table class="tbl">
      <tr><th>Mahsulot</th><th class="r">Tannarx</th><th class="r">Foyda</th></tr>
      ${s.items.map(it => { const share = s.gross > 0 ? it.sum / s.gross : 0; const pf = rnd(it.sum - s.discount * share - it.costSum);
        return `<tr><td>${esc(it.name)}<div class="small muted">${fu(it.cost)} → ${fu(it.price)} / ${us(it.unit)}</div></td><td class="r">${fm(it.costSum)}</td><td class="r ${profitCls(pf)}">${fm(pf)}</td></tr>`; }).join('')}
      <tr><td><b>Jami</b>${s.discount ? `<div class="small muted">chegirma hisobga olingan</div>` : ''}</td><td class="r"><b>${fm(s.costTotal)}</b></td><td class="r ${profitCls(s.profit)}"><b>${fm(s.profit)}</b></td></tr>
    </table></div><div class="pad small muted" style="padding-top:0">Ustama: ${s.costTotal > 0 ? fq(markup(s.costTotal, s.total), 1) + '%' : '—'}</div></div>
    <div class="btn-row mt no-print">
      ${c ? `<a class="btn" href="#/client/${c.id}">${ic('users')}Mijoz sahifasi</a>` : ''}
      <button class="btn btn-danger" onclick="App.delSale('${s.id}')">${ic('trash')}O‘chirish</button>
    </div>`;
  return {top, body};
}, 'more');

/* ---------- Mijozlar ---------- */
let clientFilter = {q:'', only:false};
route('/clients', function viewClients(){
  const debts = allClientDebts();
  const q = clientFilter.q.trim().toLowerCase();
  let list = DB.clients.slice();
  if (q) list = list.filter(c => c.name.toLowerCase().includes(q) || String(c.phone || '').replace(/\D/g, '').includes(q.replace(/\D/g, '') || '§'));
  if (clientFilter.only) list = list.filter(c => debts[c.id] > 0);
  list.sort(clientFilter.only ? (a, b) => debts[b.id] - debts[a.id] : (a, b) => a.name.localeCompare(b.name, 'uz'));
  const recv = sum(Object.values(debts), v => v > 0 ? v : 0);
  const top = topBar('Mijozlar', {back:'', sub:`${DB.clients.length} ta mijoz, qarzlari ${fms(recv)}`,
    right:`<button class="icon-btn" onclick="App.clientSheet()" aria-label="Mijoz qo‘shish">${ic('plus')}</button>`});
  const body = `<div class="search">${ic('search')}<input class="inp" placeholder="Ism yoki telefon" value="${esc(clientFilter.q)}" oninput="clientFilter.q=this.value;clearTimeout(window._cq);window._cq=setTimeout(searchRender,300)"></div>
    <div class="seg"><button aria-pressed="${!clientFilter.only}" onclick="clientFilter.only=false;render()">Hammasi</button><button aria-pressed="${clientFilter.only}" onclick="clientFilter.only=true;render()">Qarzdorlar</button></div>
    <div class="panel">${list.length ? list.map(c => { const d = debts[c.id] || 0; return `
      <a class="row" href="#/client/${c.id}"><div class="avatar">${esc(initials(c.name))}</div>
        <div class="row-main"><div class="row-title">${esc(c.name)}</div><div class="row-sub">${esc(fPhone(c.phone) || c.address || 'telefon yo‘q')}</div></div>
        <div class="row-end">${d ? `<div class="row-amt ${d > 0 ? 'c-recv' : 'c-profit'}">${fm(Math.abs(d))}</div><div class="row-amt-sub">${d > 0 ? 'qarz' : 'avans'}</div>` : '<span class="small muted">qarzi yo‘q</span>'}</div></a>`; }).join('')
      : emptyBox(DB.clients.length ? 'Topilmadi' : 'Mijozlar yo‘q', DB.clients.length ? 'Boshqa so‘z bilan qidiring.' : 'Mijozni qo‘shing yoki sotuv paytida qo‘shiladi.', DB.clients.length ? '' : `<br><button class="btn btn-primary" onclick="App.clientSheet()">Mijoz qo‘shish</button>`)}</div>`;
  return {top, body};
}, 'clients');

function ledgerRows(entries){
  // entries: [{date, ts, title, sub, delta, href}], o‘sish tartibida; balans hisoblab, teskari ko‘rsatamiz
  let bal = 0;
  const rows = entries.map(e => { bal = rnd(bal + e.delta); return {...e, bal}; });
  return rows.reverse().map(e => `<${e.href ? `a href="${e.href}"` : 'div'} class="led" style="text-decoration:none;color:inherit">
      <div><div class="t">${esc(e.title)}</div><div class="d">${[fd(e.date), e.sub].filter(Boolean).map(esc).join(', ')}</div></div>
      <div><div class="a ${e.delta > 0 ? '' : 'c-profit'}">${e.delta > 0 ? '+' : '−'}${fm(Math.abs(e.delta))}</div><div class="bal">qoldiq ${fm(e.bal)}</div></div>
    </${e.href ? 'a' : 'div'}>`).join('');
}
function clientEntries(L){
  const e = [];
  if (L.opening) e.push({date:'', ts:0, title:'Eski qarz', sub:'boshlang‘ich qoldiq', delta: L.opening});
  for (const s of L.sales) e.push({date:s.date, ts:s.ts, title:`Sotuv №${s.no}`, sub: saleSummary(s), delta:s.total, href:`#/sale/${s.id}`});
  for (const p of L.pays) e.push({date:p.date, ts:p.ts + 1, title:'To‘lov', sub:[METHODS[p.method] || '', fxNote(p), p.note].filter(Boolean).join(', '), delta:-p.amount, pid:p.id});
  return e.sort(byTime);
}
route('/client/:id', function viewClient(id){
  const c = C(id);
  if (!c) return {top: topBar('Topilmadi', {back:'#/clients'}), body: emptyBox('Mijoz topilmadi', '')};
  const L = clientLedger(id);
  const e = clientEntries(L);
  const profit = sum(L.sales, s => s.profit);
  const late = L.sales.filter(s => L.rem[s.id] > 0 && s.due && s.due < today());
  const top = `<div class="top-row"><a class="icon-btn" href="#/clients" aria-label="Orqaga">${ic('back')}</a><div style="flex:1"></div>
      <button class="icon-btn" onclick="App.clientSheet('${id}')" aria-label="Tahrirlash">${ic('edit')}</button></div>
    <div class="prof mt-s"><div class="avatar">${esc(initials(c.name))}</div><div style="min-width:0"><h1 class="page-title" style="white-space:normal">${esc(c.name)}</h1>
      <div class="page-sub">${esc(fPhone(c.phone) || 'telefon yo‘q')}${c.address ? ', ' + esc(c.address) : ''}</div></div></div>
    <div class="prof-debt"><div class="lbl">${L.debt > 0 ? 'Qarzi' : L.debt < 0 ? 'Avans (oldindan to‘lagan)' : 'Qarzi yo‘q'}</div>
      <div class="big" style="color:${L.debt > 0 ? 'var(--yellow)' : '#fff'}">${fm(Math.abs(L.debt))}<small style="font-size:20px;color:#C5CCD2"> $</small></div>${RATE() > 0 ? `<div class="page-sub">≈ ${fsom(Math.abs(L.debt))}, kurs ${group(String(RATE()), ' ')}</div>` : ''}</div>`;
  const body = `${late.length ? `<div class="warn">${ic('alert')} Muddati o‘tgan: ${late.map(s => `№${s.no} (${fd(s.due)})`).join(', ')}</div>` : ''}
    <div class="actions">
      <button class="act" onclick="App.paySheet('${id}')">${ic('coin')}To‘lov olish</button>
      <button class="act" onclick="App.saleFor('${id}')">${ic('receipt')}Sotuv</button>
      <button class="act" onclick="App.smsDebt('${id}')" ${c.phone ? '' : 'disabled'}>${ic('sms')}SMS eslatma</button>
      ${c.phone ? `<a class="act" href="tel:${esc(normPhone(c.phone))}">${ic('phone')}Qo‘ng‘iroq</a>` : `<button class="act" disabled>${ic('phone')}Qo‘ng‘iroq</button>`}
    </div>
    <div class="panel stats mt">
      <div><div class="lbl">Jami xarid</div><div class="val">${shortNum(sum(L.sales, s => s.total))}</div></div>
      <div><div class="lbl">To‘lagan</div><div class="val">${shortNum(L.paid)}</div></div>
      <div><div class="lbl">Foydam</div><div class="val ${profitCls(profit)}">${shortNum(profit)}</div></div>
    </div>
    <div class="sec"><h2>Akt sverka</h2><button class="link" onclick="App.shareClientAkt('${id}')">Ulashish</button></div>
    <div class="panel">${e.length ? ledgerRows(e) : emptyBox('Harakat yo‘q', 'Sotuv yoki to‘lov kiritilganda shu yerda ko‘rinadi.')}</div>
    ${L.pays.length ? `<div class="sec"><h2>To‘lovlar</h2></div><div class="panel">${L.pays.slice().reverse().map(p => `
      <div class="row"><div class="row-main"><div class="row-title num">${fms(p.amount)}</div><div class="row-sub">${[fd(p.date), METHODS[p.method] || '', fxNote(p), p.note].filter(Boolean).map(esc).join(', ')}</div></div>
      ${p.saleId ? '' : `<button class="icon-btn" onclick="App.delPayment('${p.id}')" aria-label="To‘lovni o‘chirish">${ic('trash')}</button>`}</div>`).join('')}</div>` : ''}
    ${c.note ? `<div class="note mt">${esc(c.note)}</div>` : ''}
    ${!L.sales.length && !L.pays.length ? `<button class="btn btn-danger btn-block mt" onclick="App.delClient('${id}')">${ic('trash')}Mijozni o‘chirish</button>` : ''}`;
  return {top, body};
}, 'clients');

/* ---------- Nasiyalar ---------- */
route('/debts', function viewDebts(){
  const debts = allClientDebts();
  const list = DB.clients.filter(c => debts[c.id] > 0).sort((a, b) => debts[b.id] - debts[a.id]);
  const od = new Map(overdueList().map(o => [o.c.id, o]));
  const recv = sum(list, c => debts[c.id]);
  const top = topBar('Nasiyalar', {back:'#/more', sub:`${list.length} ta qarzdor`,
    extra:`<div class="prof-debt"><div class="lbl">Menga qaytishi kerak</div><div class="big" style="color:var(--yellow)">${fm(recv)}<small style="font-size:20px;color:#C5CCD2"> $</small></div>${RATE() > 0 ? `<div class="page-sub">≈ ${fsom(recv)}</div>` : ''}</div>`});
  const body = `<div class="panel">${list.length ? list.map(c => { const o = od.get(c.id); return `
    <div class="row"><a href="#/client/${c.id}" style="display:flex;gap:12px;align-items:center;flex:1;min-width:0;text-decoration:none;color:inherit">
      <div class="avatar">${esc(initials(c.name))}</div>
      <div class="row-main"><div class="row-title">${esc(c.name)}</div><div class="row-sub">${o ? `<span class="badge b-late">${o.days} kun kechikdi</span>` : esc(fPhone(c.phone) || 'telefon yo‘q')}</div></div>
      <div class="row-end"><div class="row-amt c-recv">${fm(debts[c.id])}</div>${RATE() > 0 ? `<div class="row-amt-sub">${fsom(debts[c.id])}</div>` : ''}</div></a>
      <button class="icon-btn" style="color:var(--blue)" onclick="App.smsDebt('${c.id}')" ${c.phone ? '' : 'disabled'} aria-label="SMS eslatma">${ic('sms')}</button></div>`; }).join('')
    : emptyBox('Nasiya yo‘q', 'Hamma mijozlar hisob-kitobni yopgan.')}</div>`;
  return {top, body};
}, 'more');

/* ---------- Zavodlar ---------- */
route('/suppliers', function viewSuppliers(){
  const debts = allSupplierDebts();
  const pay = sum(Object.values(debts), v => v > 0 ? v : 0);
  const list = DB.suppliers.slice().sort((a, b) => (debts[b.id] || 0) - (debts[a.id] || 0));
  const top = topBar('Zavodlar', {back:'', sub:'Zavoddan olingan mahsulot va qarzlarim',
    right:`<button class="icon-btn" onclick="App.supplierSheet()" aria-label="Zavod qo‘shish">${ic('plus')}</button>`,
    extra:`<div class="prof-debt"><div class="lbl">Zavodlarga qarzim</div><div class="big" style="color:#FFB3BC">${fm(pay)}<small style="font-size:20px;color:#C5CCD2"> $</small></div>${RATE() > 0 ? `<div class="page-sub">≈ ${fsom(pay)}</div>` : ''}</div>`});
  const body = `<div class="btn-row"><a class="btn btn-primary" href="#/purchase">${ic('truck')}Zavoddan kirim</a><button class="btn" onclick="App.supPaySheet()">${ic('coin')}Zavodga to‘lash</button></div>
    <a class="row panel mt" href="#/purchases" onclick="purFilter.s=''" style="text-decoration:none;color:inherit"><div class="avatar" style="color:var(--blue)">${ic('truck')}</div><div class="row-main"><div class="row-title">Olingan mahsulotlar tarixi</div><div class="row-sub">${DB.purchases.length} ta kirim, mahsulotlar bo‘yicha jami</div></div>${ic('chev')}</a>
    <div class="panel mt">${list.length ? list.map(s => { const d = debts[s.id] || 0; return `
      <a class="row" href="#/supplier/${s.id}"><div class="avatar" style="background:var(--graphite);color:#fff">${ic('factory')}</div>
        <div class="row-main"><div class="row-title">${esc(s.name)}</div><div class="row-sub">${esc(fPhone(s.phone) || s.note || '')}</div></div>
        <div class="row-end">${d ? `<div class="row-amt ${d > 0 ? 'c-pay' : 'c-profit'}">${fm(Math.abs(d))}</div><div class="row-amt-sub">${d > 0 ? 'qarzim' : 'oldindan to‘langan'}</div>` : '<span class="small muted">qarz yo‘q</span>'}</div></a>`; }).join('')
      : emptyBox('Zavod qo‘shilmagan', 'Mahsulot oladigan zavodni qo‘shing.', `<br><button class="btn btn-primary" onclick="App.supplierSheet()">Zavod qo‘shish</button>`)}</div>`;
  return {top, body};
}, 'sup');

route('/supplier/:id', function viewSupplier(id){
  const s = S(id);
  if (!s) return {top: topBar('Topilmadi', {back:'#/suppliers'}), body: emptyBox('Zavod topilmadi', '')};
  const L = supplierLedger(id);
  const e = [];
  if (L.opening) e.push({date:'', ts:0, title:'Eski qarz', sub:'boshlang‘ich qoldiq', delta:L.opening});
  for (const p of L.purs) e.push({date:p.date, ts:p.ts, title:`Kirim №${p.no}`, sub: p.items.length ? p.items[0].name + (p.items.length > 1 ? ` va yana ${p.items.length - 1}` : '') : '', delta:p.total, href:`#/purchase-view/${p.id}`});
  for (const p of L.pays) e.push({date:p.date, ts:p.ts + 1, title:'To‘lov', sub:[METHODS[p.method] || '', fxNote(p), p.note].filter(Boolean).join(', '), delta:-p.amount});
  e.sort(byTime);
  const top = `<div class="top-row"><a class="icon-btn" href="#/suppliers" aria-label="Orqaga">${ic('back')}</a><div style="flex:1"></div>
      <button class="icon-btn" onclick="App.supplierSheet('${id}')" aria-label="Tahrirlash">${ic('edit')}</button></div>
    <div class="prof mt-s"><div class="avatar">${ic('factory')}</div><div style="min-width:0"><h1 class="page-title" style="white-space:normal">${esc(s.name)}</h1>
      <div class="page-sub">${esc(fPhone(s.phone) || 'telefon yo‘q')}</div></div></div>
    <div class="prof-debt"><div class="lbl">${L.debt >= 0 ? 'Mening qarzim' : 'Oldindan to‘laganim'}</div>
      <div class="big" style="color:${L.debt > 0 ? '#FFB3BC' : '#fff'}">${fm(Math.abs(L.debt))}<small style="font-size:20px;color:#C5CCD2"> $</small></div>${RATE() > 0 ? `<div class="page-sub">≈ ${fsom(Math.abs(L.debt))}, kurs ${group(String(RATE()), ' ')}</div>` : ''}</div>`;
  const body = `<div class="actions">
      <a class="act" href="#/purchase/${id}">${ic('truck')}Kirim</a>
      <button class="act" onclick="App.supPaySheet('${id}')">${ic('coin')}To‘lash</button>
      ${s.phone ? `<a class="act" href="tel:${esc(normPhone(s.phone))}">${ic('phone')}Qo‘ng‘iroq</a>` : `<button class="act" disabled>${ic('phone')}Qo‘ng‘iroq</button>`}
      <button class="act" onclick="App.shareSupAkt('${id}')">${ic('share')}Akt</button>
    </div>
    <div class="panel stats mt">
      <div><div class="lbl">Jami olindi</div><div class="val">${shortNum(sum(L.purs, p => p.total))}</div></div>
      <div><div class="lbl">To‘landi</div><div class="val">${shortNum(L.paid)}</div></div>
      <div><div class="lbl">Kirimlar</div><div class="val">${L.purs.length}</div></div>
    </div>
    ${L.purs.length ? `<div class="sec"><h2>Olingan mahsulotlar</h2><a href="#/purchases" onclick="purFilter.s='${id}';purFilter.p='all'">Tarix</a></div>` : ''}
    <div class="sec"><h2>Akt sverka</h2></div>
    <div class="panel">${e.length ? ledgerRows(e) : emptyBox('Harakat yo‘q', 'Zavoddan kirim yoki to‘lov kiritilganda ko‘rinadi.')}</div>
    ${L.pays.length ? `<div class="sec"><h2>To‘lovlar</h2></div><div class="panel">${L.pays.slice().reverse().map(p => `
      <div class="row"><div class="row-main"><div class="row-title num">${fms(p.amount)}</div><div class="row-sub">${[fd(p.date), METHODS[p.method] || '', fxNote(p), p.note].filter(Boolean).map(esc).join(', ')}</div></div>
      ${p.purchaseId ? '' : `<button class="icon-btn" onclick="App.delSupPayment('${p.id}')" aria-label="To‘lovni o‘chirish">${ic('trash')}</button>`}</div>`).join('')}</div>` : ''}
    ${!L.purs.length && !L.pays.length ? `<button class="btn btn-danger btn-block mt" onclick="App.delSupplier('${id}')">${ic('trash')}Zavodni o‘chirish</button>` : ''}`;
  return {top, body};
}, 'sup');

route('/purchase-view/:id', function viewPurchase(id){
  const p = DB.purchases.find(x => x.id === id);
  if (!p) return {top: topBar('Topilmadi', {back:'#/suppliers'}), body: emptyBox('Kirim topilmadi', '')};
  const s = S(p.supplierId) || {name:'—'};
  const top = topBar(`Kirim №${p.no}`, {back:`#/supplier/${p.supplierId}`, sub:`${esc(s.name)}, ${fd(p.date)}`});
  const body = `<div class="panel">${p.items.map(it => `<div class="line"><div class="row-main"><div class="row-title">${esc(it.name)}</div><div class="desc">${esc(it.desc)}</div><div class="desc">${fq(it.qty)} ${us(it.unit)} × ${fu(it.cost)}</div></div><div class="row-amt">${fm(it.sum)}</div></div>`).join('')}</div>
    <div class="panel pad mt totals"><div class="t grand" style="margin:0;border:0;padding-top:0"><span>Jami</span><span>${fms(p.total)}</span></div><div class="t"><span>Shu zahoti to‘langan</span><span>${fm(p.paid)}</span></div></div>
    ${p.note ? `<div class="note mt">${esc(p.note)}</div>` : ''}
    <button class="btn btn-danger btn-block mt" onclick="App.delPurchase('${p.id}')">${ic('trash')}Kirimni o‘chirish</button>
    <p class="small muted">O‘chirilsa, mahsulot ombordan ayiriladi va zavod qarzi kamayadi. O‘rtacha tannarx o‘zgarmaydi.</p>`;
  return {top, body};
}, 'sup');

/* ---------- Zavoddan kirimlar tarixi ---------- */
let purFilter = {p:'all', q:'', s:'', v:'list'};
route('/purchases', function viewPurchases(){
  const [a, b] = periodRange(purFilter.p);
  const q = purFilter.q.trim().toLowerCase();
  if (purFilter.s && !S(purFilter.s)) purFilter.s = '';
  let list = DB.purchases.filter(p => p.date >= a && p.date <= b && (!purFilter.s || p.supplierId === purFilter.s));
  if (q) list = list.filter(p => ((S(p.supplierId) || {}).name || '').toLowerCase().includes(q) || p.items.some(i => i.name.toLowerCase().includes(q)) || String(p.no) === q.replace('№', ''));
  list.sort((x, y) => -byTime(x, y));
  const tot = sum(list, p => p.total);
  // mahsulotlar bo‘yicha jamlash
  const agg = {};
  for (const p of list) for (const it of p.items){
    if (q && !it.name.toLowerCase().includes(q) && !((S(p.supplierId) || {}).name || '').toLowerCase().includes(q) && String(p.no) !== q.replace('№', '')) continue;
    const k = (it.pid || it.name) + '|' + it.unit;
    const g = agg[k] || (agg[k] = {pid:it.pid, name:it.name, unit:it.unit, qty:0, sum:0, n:0, last:''});
    g.qty = rnd(g.qty + it.qty, 4); g.sum = rnd(g.sum + it.sum); g.n++; if (p.date > g.last) g.last = p.date;
  }
  const prods = Object.values(agg).sort((x, y) => y.sum - x.sum);
  const sups = DB.suppliers.filter(s => DB.purchases.some(p => p.supplierId === s.id));
  const sName = purFilter.s ? S(purFilter.s).name : '';
  const top = topBar('Zavoddan olinganlar', {back:'#/suppliers', sub:`${sName ? esc(sName) + ': ' : ''}${list.length} ta kirim, ${fms(tot)}`});
  const pill = (on, js, t) => `<button class="pill" aria-pressed="${on}" onclick="${js};render()">${t}</button>`;
  const rows = purFilter.v === 'prod'
    ? (prods.length ? prods.map(g => `<${g.pid && P(g.pid) ? `a href="#/product/${g.pid}"` : 'div'} class="row" style="text-decoration:none;color:inherit">
        <div class="row-main"><div class="row-title">${esc(g.name)}</div>
          <div class="row-sub">${g.n} marta, oxirgisi ${fd(g.last)}, o‘rtacha ${fu(g.qty ? g.sum / g.qty : 0)}/${us(g.unit)}</div></div>
        <div class="row-end"><div class="row-amt">${fq(g.qty)} <span class="small muted">${us(g.unit)}</span></div><div class="row-amt-sub">${fm(g.sum)} $</div></div>
      </${g.pid && P(g.pid) ? 'a' : 'div'}>`).join('') : emptyBox('Bu davrda kirim yo‘q', 'Boshqa davrni tanlang.'))
    : (list.length ? list.map(p => { const s = S(p.supplierId) || {name:'—'}; return `
      <a class="row" href="#/purchase-view/${p.id}" style="align-items:flex-start">
        <div class="avatar num" style="font-size:13px;background:var(--graphite);color:#fff">№${p.no}</div>
        <div class="row-main"><div class="row-title">${esc(s.name)}</div>
          <div class="row-sub">${fd(p.date)}${p.ts ? ', ' + ftime(p.ts) : ''}</div>
          ${p.items.map(it => `<div class="row-sub" style="white-space:normal">• ${esc(it.name)} — ${fq(it.qty)} ${us(it.unit)} × ${fu(it.cost)}</div>`).join('')}</div>
        <div class="row-end"><div class="row-amt">${fm(p.total)}</div>
          <div class="row-amt-sub">${p.paid >= p.total ? '<span class="c-profit">to‘langan</span>' : p.paid > 0 ? `to‘landi ${fm(p.paid)}` : '<span class="c-pay">nasiyaga</span>'}</div></div>
      </a>`; }).join('') : emptyBox('Bu davrda kirim yo‘q', 'Boshqa davrni tanlang yoki zavoddan kirim kiriting.'));
  const body = `<div class="pill-row">${pill(purFilter.v !== 'prod', "purFilter.v='list'", 'Kirimlar')}${pill(purFilter.v === 'prod', "purFilter.v='prod'", 'Mahsulotlar bo‘yicha')}</div>
    <div class="pill-row">${PERIODS.map(([k, n]) => pill(purFilter.p === k, `purFilter.p='${k}'`, n)).join('')}</div>
    ${sups.length > 1 ? `<div class="pill-row">${pill(!purFilter.s, "purFilter.s=''", 'Hamma zavodlar')}${sups.map(s => pill(purFilter.s === s.id, `purFilter.s='${s.id}'`, esc(s.name))).join('')}</div>` : ''}
    <div class="search">${ic('search')}<input class="inp" placeholder="Mahsulot, zavod yoki № bo‘yicha" value="${esc(purFilter.q)}" oninput="purFilter.q=this.value;clearTimeout(window._uq);window._uq=setTimeout(searchRender,350)"></div>
    <div class="panel stats">
      <div><div class="lbl">Kirimlar</div><div class="val">${list.length}</div></div>
      <div><div class="lbl">Jami summa</div><div class="val">${shortNum(tot)}</div></div>
      <div><div class="lbl">Kirimda to‘langan</div><div class="val">${shortNum(sum(list, p => Math.min(p.paid || 0, p.total)))}</div></div>
    </div>
    <div class="panel mt">${rows}</div>`;
  return {top, body};
}, 'sup');

/* ---------- Ombor ---------- */
let prodFilter = {q:'', cat:''};
route('/products', function viewProducts(){
  const q = prodFilter.q.trim().toLowerCase();
  const cats = [...new Set(DB.products.filter(p => !p.archived).map(p => p.cat).filter(Boolean))];
  let list = DB.products.filter(p => !p.archived);
  if (prodFilter.cat) list = list.filter(p => p.cat === prodFilter.cat);
  if (q) list = list.filter(p => p.name.toLowerCase().includes(q));
  list.sort((a, b) => a.name.localeCompare(b.name, 'uz'));
  const sv = stockValue();
  const top = topBar('Ombor', {back:'#/more', sub:`Qoldiq: tannarxda ${fms(sv.atCost)}, sotuv narxida ${fms(sv.atPrice)}`,
    right:`<button class="icon-btn" onclick="App.productSheet()" aria-label="Mahsulot qo‘shish">${ic('plus')}</button>`});
  const body = `<div class="search">${ic('search')}<input class="inp" placeholder="Mahsulot qidirish" value="${esc(prodFilter.q)}" oninput="prodFilter.q=this.value;clearTimeout(window._pq);window._pq=setTimeout(searchRender,300)"></div>
    ${cats.length > 1 ? `<div class="pill-row"><button class="pill" aria-pressed="${!prodFilter.cat}" onclick="prodFilter.cat='';render()">Hammasi</button>${cats.map(c => `<button class="pill" aria-pressed="${prodFilter.cat === c}" onclick="prodFilter.cat=${esc(JSON.stringify(c))};render()">${esc(c)}</button>`).join('')}</div>` : ''}
    <div class="panel">${list.length ? list.map(p => { const low = p.stock <= 0 || (p.minStock > 0 && p.stock <= p.minStock); return `
      <a class="row" href="#/product/${p.id}">${ralChip(p.ral)}
        <div class="row-main"><div class="row-title">${esc(p.name)}</div><div class="row-sub ${low ? 'stock-low' : ''}">${esc(stockText(p))}</div></div>
        <div class="row-end"><div class="row-amt">${fu(p.price)}<span class="small muted"> /${us(p.unit)}</span></div><div class="row-amt-sub">tannarx ${fu(p.cost)}, +${fq(markup(p.cost, p.price), 1)}%</div></div></a>`; }).join('')
      : emptyBox(DB.products.length ? 'Topilmadi' : 'Mahsulot yo‘q', DB.products.length ? '' : 'Zavoddan olinadigan mahsulotlarni qo‘shing: profnastil, tunika, profil, aksessuarlar.', DB.products.length ? '' : `<br><button class="btn btn-primary" onclick="App.productSheet()">Mahsulot qo‘shish</button>`)}</div>
    ${DB.products.some(p => p.archived) ? `<p class="small muted center mt">Arxivda: ${DB.products.filter(p => p.archived).map(p => `<a href="#/product/${p.id}">${esc(p.name)}</a>`).join(', ')}</p>` : ''}`;
  return {top, body};
}, 'more');

route('/product/:id', function viewProduct(id){
  const p = P(id);
  if (!p) return {top: topBar('Topilmadi', {back:'#/products'}), body: emptyBox('Mahsulot topilmadi', '')};
  const sold = [], bought = [];
  for (const s of DB.sales) for (const it of s.items) if (it.pid === id) sold.push({s, it});
  for (const pu of DB.purchases) for (const it of pu.items) if (it.pid === id) bought.push({pu, it});
  const soldQty = sum(sold, x => x.it.qty), soldProfit = sum(sold, x => { const sh = x.s.gross > 0 ? x.it.sum / x.s.gross : 0; return x.it.sum - x.s.discount * sh - x.it.costSum; });
  const moves = [
    ...sold.map(x => ({date:x.s.date, ts:x.s.ts, t:`Sotuv №${x.s.no}`, q:-x.it.qty, href:`#/sale/${x.s.id}`})),
    ...bought.map(x => ({date:x.pu.date, ts:x.pu.ts, t:`Kirim №${x.pu.no}`, q:x.it.qty, href:`#/purchase-view/${x.pu.id}`})),
    ...DB.adjustments.filter(a => a.pid === id).map(a => ({date:a.date, ts:a.ts, t:'Tuzatish' + (a.reason ? ': ' + a.reason : ''), q:a.delta})),
  ].sort((a, b) => b.date === a.date ? b.ts - a.ts : (b.date > a.date ? 1 : -1)).slice(0, 30);
  const r = ralOf(p.ral);
  const top = topBar(p.name, {back:'#/products', sub:[p.cat, r ? `RAL ${r.c} ${r.n}` : '', p.thick ? p.thick + ' mm' : ''].filter(Boolean).join(', '),
    right:`<button class="icon-btn" onclick="App.productSheet('${id}')" aria-label="Tahrirlash">${ic('edit')}</button>`,
    extra:`<div class="prof-debt"><div class="lbl">Qoldiq</div><div class="big" style="color:${p.stock <= 0 ? '#FFB3BC' : '#fff'}">${fq(p.stock)}<small style="font-size:20px;color:#C5CCD2"> ${us(p.unit)}</small></div>${p.packSize > 0 ? `<div class="page-sub">${esc(stockText(p))}</div>` : ''}</div>`});
  const body = `<div class="panel kpi">
      <div><div class="lbl">Tannarx (1 ${us(p.unit)})</div><div class="val">${fu(p.cost)}</div></div>
      <div><div class="lbl">Sotuv narxi</div><div class="val">${fu(p.price)}</div>${RATE() > 0 ? `<div class="som">≈ ${fsom(p.price)}</div>` : ''}</div>
      <div><div class="lbl">1 ${us(p.unit)} dan foyda</div><div class="val ${profitCls(p.price - p.cost)}">${fu(p.price - p.cost)}</div></div>
      <div><div class="lbl">Ustama</div><div class="val">${fq(markup(p.cost, p.price), 1)}%</div></div>
      ${p.packSize > 0 ? `<div><div class="lbl">Pochkada</div><div class="val">${fq(p.packSize)} ${us(p.unit)}</div></div><div><div class="lbl">1 pochka narxi</div><div class="val">${shortNum(p.packSize * p.price)}</div></div>` : ''}
      ${p.unit === 'm2' && p.width > 0 ? `<div><div class="lbl">Foydali eni</div><div class="val">${fq(p.width)} m</div></div><div><div class="lbl">1 pogon metr</div><div class="val">${shortNum(p.width * p.price)}</div></div>` : ''}
      <div><div class="lbl">Jami sotildi</div><div class="val">${fq(soldQty, 2)} ${us(p.unit)}</div></div>
      <div><div class="lbl">Shu mahsulotdan foyda</div><div class="val ${profitCls(soldProfit)}">${shortNum(soldProfit)}</div></div>
    </div>
    <div class="btn-row mt"><button class="btn" onclick="App.adjustSheet('${id}')">${ic('layers')}Qoldiqni tuzatish</button>
      <button class="btn" onclick="App.archiveProduct('${id}')">${p.archived ? 'Arxivdan chiqarish' : 'Arxivlash'}</button></div>
    <div class="sec"><h2>Harakatlar</h2></div>
    <div class="panel">${moves.length ? moves.map(m => `<${m.href ? `a href="${m.href}"` : 'div'} class="row"><div class="row-main"><div class="row-title">${esc(m.t)}</div><div class="row-sub">${fd(m.date)}</div></div><div class="row-amt ${m.q < 0 ? '' : 'c-profit'}">${m.q > 0 ? '+' : ''}${fq(m.q)} ${us(p.unit)}</div></${m.href ? 'a' : 'div'}>`).join('') : emptyBox('Harakat yo‘q', '')}</div>
    ${!sold.length && !bought.length ? `<button class="btn btn-danger btn-block mt" onclick="App.delProduct('${id}')">${ic('trash')}Mahsulotni o‘chirish</button>` : ''}`;
  return {top, body};
}, 'more');

/* ---------- Hisobot ---------- */
let repFilter = {p:'month', a:'', b:''};
function barChart(series){
  const data = series.data; const n = data.length;
  if (!n) return '';
  const W = 340, H = 160, padL = 44, padB = 22, padT = 8;
  const maxV = Math.max(0, ...data.map(d => d.v)), minV = Math.min(0, ...data.map(d => d.v));
  const niceStep = v => { if (v <= 0) return 1; const e = Math.pow(10, Math.floor(Math.log10(v))); const f = v / e; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * e; };
  const step = niceStep((maxV - minV) / 3 || 1);
  const top = Math.ceil(maxV / step) * step || step, bot = Math.floor(minV / step) * step;
  const y = v => padT + (top - v) / (top - bot) * (H - padT - padB);
  const bw = (W - padL) / n, gap = Math.min(2, bw * .25), w = Math.max(1, bw - gap);
  let ticks = ''; for (let v = bot; v <= top + 1e-6; v += step) ticks += `<line x1="${padL}" x2="${W}" y1="${y(v)}" y2="${y(v)}"/><text x="${padL - 6}" y="${y(v) + 4}" text-anchor="end">${shortNum(v)}</text>`;
  const lbl = k => series.monthly ? MONTHS[Number(k.slice(5)) - 1].slice(0, 3) : k.slice(8) + '.' + k.slice(5, 7);
  const idxs = n <= 7 ? data.map((_, i) => i) : [0, Math.floor((n - 1) / 2), n - 1];
  const bars = data.map((d, i) => {
    const x = padL + i * bw + gap / 2, y0 = y(0), y1 = y(d.v), h = Math.abs(y0 - y1);
    if (!d.v) return '';
    const r = Math.min(4, w / 2, h);
    // yuqori uchi yumaloq, poydevorga tekis
    const path = d.v >= 0
      ? `M${x},${y0}V${y1 + r}Q${x},${y1} ${x + r},${y1}H${x + w - r}Q${x + w},${y1} ${x + w},${y1 + r}V${y0}Z`
      : `M${x},${y0}V${y1 - r}Q${x},${y1} ${x + r},${y1}H${x + w - r}Q${x + w},${y1} ${x + w},${y1 - r}V${y0}Z`;
    return `<path class="bar${d.v < 0 ? ' neg' : ''}" data-i="${i}" d="${path}"/>`;
  }).join('');
  return `<div class="chart" id="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${series.monthly ? 'Oylik' : 'Kunlik'} foyda grafigi">
      <g class="grid axis">${ticks}</g>${bars}
      <g class="axis">${idxs.map(i => `<text x="${padL + i * bw + bw / 2}" y="${H - 5}" text-anchor="middle">${lbl(data[i].k)}</text>`).join('')}</g>
      <rect id="hit" x="${padL}" y="0" width="${W - padL}" height="${H - padB}" fill="transparent"/>
    </svg><div class="tip" id="tip"></div></div>`;
}
function bindChart(series){
  const box = $('#chart'); if (!box) return;
  const svg = box.querySelector('svg'), tip = $('#tip'), n = series.data.length;
  const W = 340, padL = 44, bw = (W - padL) / n;
  const show = ev => {
    const r = svg.getBoundingClientRect(), sx = (ev.clientX - r.left) / r.width * W;
    const i = Math.max(0, Math.min(n - 1, Math.floor((sx - padL) / bw)));
    const d = series.data[i];
    $$('.bar', svg).forEach(b => b.classList.toggle('hot', Number(b.dataset.i) === i));
    tip.innerHTML = `${series.monthly ? MONTHS[Number(d.k.slice(5)) - 1] + ' ' + d.k.slice(0, 4) : fd(d.k)}<br><b>${fms(d.v)}</b> foyda`;
    const px = (padL + i * bw + bw / 2) / W * r.width;
    tip.style.left = Math.max(60, Math.min(r.width - 60, px)) + 'px'; tip.style.top = '6px'; tip.classList.add('show');
  };
  const hide = () => { tip.classList.remove('show'); $$('.bar', svg).forEach(b => b.classList.remove('hot')); };
  svg.addEventListener('pointermove', show); svg.addEventListener('pointerdown', show); svg.addEventListener('pointerleave', hide);
}
route('/reports', function viewReports(){
  let [a, b] = repFilter.p === 'custom' ? [repFilter.a || today(), repFilter.b || today()] : periodRange(repFilter.p);
  if (repFilter.p === 'all'){ const ds = DB.sales.map(s => s.date).sort(); a = ds[0] || today(); b = today(); }
  if (a > b) [a, b] = [b, a];
  const R = report(a, b);
  const ser = dailySeries(a, b);
  const debts = totalRecv(), pay = totalPay(), sv = stockValue();
  const expByCat = {}; for (const e of R.exps) expByCat[e.cat] = (expByCat[e.cat] || 0) + e.amount;
  const top = topBar('Hisobot', {back:'#/more', sub: a === b ? fd(a) : `${fd(a)} — ${fd(b)}`});
  const body = `<div class="pill-row">${[['today','Bugun'],['week','7 kun'],['month','Shu oy'],['pmonth','O‘tgan oy'],['year','Shu yil'],['all','Hammasi'],['custom','Sana tanlash']].map(([k, n]) => `<button class="pill" aria-pressed="${repFilter.p === k}" onclick="repFilter.p='${k}';render()">${n}</button>`).join('')}</div>
    ${repFilter.p === 'custom' ? `<div class="grid2"><label class="field"><span>Dan</span><input class="inp" type="date" value="${a}" onchange="repFilter.a=this.value;render()"></label><label class="field"><span>Gacha</span><input class="inp" type="date" value="${b}" onchange="repFilter.b=this.value;render()"></label></div>` : ''}
    <div class="panel kpi">
      <div class="wide"><div class="lbl">Sof foyda (foyda − xarajat)</div><div class="val ${R.net < 0 ? 'c-loss' : ''}">${fm(R.net)}<small style="font-size:20px;color:#C5CCD2"> $</small></div>${RATE() > 0 ? `<div class="hero-som">≈ ${fsom(R.net)} (bugungi kurs)</div>` : ''}</div>
      <div><div class="lbl">Savdo</div><div class="val">${shortNum(R.revenue)}</div></div>
      <div><div class="lbl">Tannarx</div><div class="val">${shortNum(R.cost)}</div></div>
      <div><div class="lbl">Yalpi foyda</div><div class="val ${profitCls(R.profit)}">${shortNum(R.profit)}</div></div>
      <div><div class="lbl">Xarajatlar</div><div class="val c-pay">${shortNum(R.expense)}</div></div>
      <div><div class="lbl">Foyda ulushi</div><div class="val">${fq(R.margin, 1)}%</div></div>
      <div><div class="lbl">Sotuvlar</div><div class="val">${R.count} ta</div></div>
      <div><div class="lbl">Olingan to‘lovlar</div><div class="val">${shortNum(R.received)}</div></div>
      <div><div class="lbl">Nasiyaga berildi</div><div class="val c-recv">${shortNum(R.nasiyaGiven)}</div></div>
      <div><div class="lbl">Zavoddan kirim</div><div class="val">${shortNum(R.purchased)}</div></div>
      <div><div class="lbl">Zavodga to‘landi</div><div class="val">${shortNum(R.paidSup)}</div></div>
    </div>
    <div class="sec"><h2>${ser.monthly ? 'Oylik' : 'Kunlik'} foyda</h2></div>
    <div class="panel pad">${R.count ? barChart(ser) : emptyBox('Bu davrda sotuv yo‘q', '')}
      ${R.count ? `<details class="small mt-s"><summary class="muted">Jadval ko‘rinishi</summary><table class="tbl mt-s">${ser.data.filter(d => d.v).map(d => `<tr><td>${ser.monthly ? MONTHS[Number(d.k.slice(5)) - 1] + ' ' + d.k.slice(0, 4) : fd(d.k)}</td><td class="r ${profitCls(d.v)}">${fm(d.v)}</td></tr>`).join('')}</table></details>` : ''}</div>
    <div class="sec"><h2>Sotilgan hajm</h2></div>
    <div class="panel stats">
      <div><div class="lbl">Kv. metr</div><div class="val">${fq(R.vol.m2, 2)}</div></div>
      <div><div class="lbl">Metr</div><div class="val">${fq(R.vol.m, 2)}</div></div>
      <div><div class="lbl">Dona</div><div class="val">${fq(R.vol.dona, 2)}</div></div>
    </div>
    ${R.byProd.length ? `<div class="sec"><h2>Mahsulotlar bo‘yicha</h2></div><div class="panel">
      ${R.byProd.map(x => `<div class="row"><div class="row-main"><div class="row-title">${esc(x.name)}</div><div class="row-sub num">${fq(x.qty, 2)} ${us(x.unit)}, savdo ${fm(x.rev)}</div></div>
        <div class="row-end"><div class="row-amt ${profitCls(x.profit)}">${fm(x.profit)}</div><div class="row-amt-sub">foyda</div></div></div>`).join('')}</div>` : ''}
    ${R.byClient.length ? `<div class="sec"><h2>Mijozlar bo‘yicha</h2></div><div class="panel">
      ${R.byClient.slice(0, 15).map(x => `<div class="row"><div class="row-main"><div class="row-title">${esc(x.name)}</div><div class="row-sub num">${x.n} ta sotuv, savdo ${fm(x.rev)}</div></div>
        <div class="row-end"><div class="row-amt ${profitCls(x.profit)}">${fm(x.profit)}</div><div class="row-amt-sub">foyda</div></div></div>`).join('')}</div>` : ''}
    ${R.exps.length ? `<div class="sec"><h2>Xarajatlar</h2><a href="#/expenses">Batafsil</a></div><div class="panel tbl-wrap"><table class="tbl">
      ${Object.entries(expByCat).sort((x, y) => y[1] - x[1]).map(([k, v]) => `<tr><td>${esc(k)}</td><td class="r">${fm(v)}</td></tr>`).join('')}</table></div>` : ''}
    <div class="sec"><h2>Hozirgi holat</h2></div>
    <div class="panel tbl-wrap"><table class="tbl">
      <tr><td>Mijozlar qarzi (menga)</td><td class="r c-recv"><b>${fm(debts)}</b>${RATE() > 0 ? `<div class="som">${fsom(debts)}</div>` : ''}</td></tr>
      <tr><td>Zavodlarga qarzim</td><td class="r c-pay"><b>${fm(pay)}</b>${RATE() > 0 ? `<div class="som">${fsom(pay)}</div>` : ''}</td></tr>
      <tr><td>Ombor qoldig‘i, tannarxda</td><td class="r">${fm(sv.atCost)}</td></tr>
      <tr><td>Ombor qoldig‘i, sotuv narxida</td><td class="r">${fm(sv.atPrice)}</td></tr>
      <tr><td>Ombordagi kutilayotgan foyda</td><td class="r c-profit">${fm(sv.atPrice - sv.atCost)}</td></tr>
    </table></div>`;
  return {top, body, after(){ bindChart(ser); }};
}, 'more');

/* ---------- Xarajatlar ---------- */
let expFilter = {p:'month'};
route('/expenses', function viewExpenses(){
  const [a, b] = periodRange(expFilter.p);
  const list = DB.expenses.filter(e => e.date >= a && e.date <= b).sort((x, y) => y.date === x.date ? y.ts - x.ts : (y.date > x.date ? 1 : -1));
  const top = topBar('Xarajatlar', {back:'#/more', sub:`Jami ${fms(sum(list, e => e.amount))}`,
    right:`<button class="icon-btn" onclick="App.expenseSheet()" aria-label="Xarajat qo‘shish">${ic('plus')}</button>`});
  const body = `<div class="pill-row">${PERIODS.map(([k, n]) => `<button class="pill" aria-pressed="${expFilter.p === k}" onclick="expFilter.p='${k}';render()">${n}</button>`).join('')}</div>
    <div class="panel">${list.length ? list.map(e => `<div class="row"><div class="avatar">${ic('cash')}</div><div class="row-main"><div class="row-title">${esc(e.cat)}</div><div class="row-sub">${fd(e.date)}${e.note ? ', ' + esc(e.note) : ''}${e.cur === 'som' ? ', ' + esc(fxNote(e)) : ''}</div></div>
      <div class="row-amt c-pay">${fm(e.amount)}</div><button class="icon-btn" onclick="App.delExpense('${e.id}')" aria-label="O‘chirish">${ic('trash')}</button></div>`).join('')
      : emptyBox('Xarajat yo‘q', 'Transport, yuk tushirish kabi xarajatlarni kiritsangiz, sof foyda aniq chiqadi.', `<br><button class="btn btn-primary" onclick="App.expenseSheet()">Xarajat qo‘shish</button>`)}</div>`;
  return {top, body};
}, 'more');

/* ---------- Yana ---------- */
route('/more', function viewMore(){
  const items = [
    ['#/sales','receipt','Sotuvlar tarixi','Barcha cheklar, qidiruv'],
    ['#/debts','wallet','Nasiyalar','Kim qancha qarz, SMS eslatma'],
    ['#/purchases','truck','Zavoddan olinganlar','Kirimlar tarixi, mahsulotlar bo‘yicha'],
    ['#/products','box','Ombor','Mahsulotlar, qoldiq, narxlar'],
    ['#/reports','chart','Hisobot','Foyda, savdo, hajm'],
    ['#/expenses','cash','Xarajatlar','Transport, ijara va boshqalar'],
    ['#/settings','gear','Sozlamalar','Server, SMS, PIN, zaxira'],
  ];
  const top = topBar('Yana', {back:''});
  const body = `<div class="panel">${items.map(([h, i, t, s]) => `<a class="row" href="${h}"><div class="avatar" style="color:var(--blue)">${ic(i)}</div><div class="row-main"><div class="row-title">${t}</div><div class="row-sub">${s}</div></div>${ic('chev')}</a>`).join('')}</div>
    ${DB.settings.pinHash ? `<button class="btn btn-block mt" onclick="App.lock()">${ic('lock')}Qulflash</button>` : ''}`;
  return {top, body};
}, 'more');
