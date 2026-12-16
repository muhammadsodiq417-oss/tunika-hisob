'use strict';
/* ==========================================================
   TUNIKA HISOB — yadro: yordamchilar, saqlash, hisob-kitob
   ========================================================== */
const APP_VER = '1.9.2';
const DB_NAME = 'tunika-hisob';
const PREVIEW = (() => { try { return window.self !== window.top; } catch(e){ return true; } })();

/* ---------- RAL ranglar (tom yopish materiallari) ---------- */
const RAL = [
  {c:'ZN',   n:'Oq rux (sink)',      h:'#C3CAD0'},
  {c:'9003', n:'Oq',                 h:'#F1F1EE'},
  {c:'9006', n:'Kumush',             h:'#A5A8A6'},
  {c:'1014', n:'Fil suyagi',         h:'#DDC9A0'},
  {c:'1003', n:'Sariq',              h:'#F2B105'},
  {c:'3005', n:'Vishnya',            h:'#5E2129'},
  {c:'3009', n:'Qizg‘ish jigarrang', h:'#6D342D'},
  {c:'3011', n:'Qizil',              h:'#7A2523'},
  {c:'5002', n:'To‘q ko‘k',          h:'#21275A'},
  {c:'5005', n:'Ko‘k',               h:'#17498A'},
  {c:'5021', n:'Moviy',              h:'#256D7B'},
  {c:'6002', n:'Barg yashil',        h:'#2D572C'},
  {c:'6005', n:'To‘q yashil',        h:'#0F4336'},
  {c:'7004', n:'Kulrang',            h:'#9EA0A1'},
  {c:'7024', n:'Grafit',             h:'#45494E'},
  {c:'8017', n:'Shokolad',           h:'#45322E'},
  {c:'8004', n:'Mis',                h:'#8F4E35'},
];
const ralOf = code => RAL.find(r => r.c === code);

const UNITS = {
  m2:   {s:'m²',   n:'Kvadrat metr (m²)'},
  m:    {s:'m',    n:'Metr (m)'},
  dona: {s:'dona', n:'Dona'},
};
const CATS = ['Profnastil','Metallocherepitsa','Tunika list','Profil','Aksessuar','Samorez','Boshqa'];
const METHODS = {naqd:'Naqd', karta:'Karta', otkazma:'O‘tkazma'};
const EXP_CATS = ['Transport','Yuk tushirish','Ijara','Kommunal','Telefon/internet','Soliq','Boshqa'];

const DEFAULT_SMS = {
  sale: "{dokon}: Hurmatli {ism}, xaridingiz {summa} $. To'landi: {tolandi} $. Umumiy qarzingiz: {jami_qarz} $. Rahmat! Tel: {tel}",
  debt: "{dokon}: Hurmatli {ism}, sizning qarzingiz {jami_qarz} $. Iltimos, to'lovni amalga oshiring. Tel: {tel}",
  pay:  "{dokon}: Hurmatli {ism}, {summa} $ to'lovingiz qabul qilindi. Qolgan qarz: {jami_qarz} $. Rahmat!",
};
// SMS faqat dollarda: so‘m qismlarini olib tashlash
const smsNoSom = t => String(t || '')
  .replace(/\s*\([^()]*(so['‘’ʻ]m|_som\}|\{kurs\})[^()]*\)/gi, '')
  .replace(/\s*\{\w+_som\}\s*(so['‘’ʻ]m)?/gi, '')
  .replace(/,?\s*kurs\s*\{kurs\}/gi, '');

function freshDB(){
  return {
    v:1,
    settings:{
      shop:'', phone:'', sms:{...DEFAULT_SMS}, pinHash:'', oversell:false, costMethod:'avg',
      saleNo:0, purNo:0, lastBackup:0, created:Date.now(),
      rate:0, rateTs:0, rateHist:[],   // dollar kursi: 1 $ = rate so‘m (qo‘lda kiritiladi)
    },
    products:[], clients:[], suppliers:[],
    sales:[], payments:[], purchases:[], supPayments:[], expenses:[], adjustments:[],
  };
}

/* ---------- Yordamchilar ---------- */
const $  = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/** Aniq yaxlitlash: 1.005 -> 1.01 (float xatosiz) */
function rnd(n, d=2){
  n = Number(n);
  if (!isFinite(n) || Math.abs(n) < 1e-9) return 0;
  // 15 xonali aniqlikka keltirib olamiz: 51.75*4.3 = 222.52499999999998 -> 222.525
  const s = n < 0 ? -1 : 1, a = Number(Math.abs(n).toPrecision(15));
  return s * Number(Math.round(Number(a + 'e' + d)) + 'e-' + d);
}
/** Yig‘indi (float shovqinisiz) */
const sum = (arr, f) => rnd(arr.reduce((t, x) => t + (Number(f(x)) || 0), 0), 6);

/** "1 250 000,5" -> 1250000.5 */
function parseNum(v){
  if (typeof v === 'number') return v;
  let s = String(v ?? '').replace(/[\s  ]/g, '').replace(/,/g, '.');
  s = s.replace(/[^0-9.\-]/g, '');
  const parts = s.split('.');
  if (parts.length > 2) s = parts[0] + '.' + parts.slice(1).join('');
  const n = parseFloat(s);
  return isFinite(n) ? n : 0;
}
function group(intStr, sep){ return intStr.replace(/\B(?=(\d{3})+(?!\d))/g, sep); }
/** Pul (AQSh dollari, sentgacha): 4 398,75 */
const CUR = '$';
function fm(n, sep=' '){
  const v = rnd(n, 2);
  const [i, c] = Math.abs(v).toFixed(2).split('.');
  return (v < 0 ? '−' : '') + group(i, sep) + ',' + c;
}
const fms = n => fm(n) + ' ' + CUR;
/** Birlik narxi: 4,90 yoki 0,025 (4 xonagacha) */
function fu(n){
  const v = rnd(n, 4);
  const [i, f] = Math.abs(v).toFixed(4).replace(/0{1,2}$/, '').split('.');
  return (v < 0 ? '−' : '') + group(i, ' ') + ',' + f;
}
/** Miqdor: 51,75 (3 xonagacha) */
function fq(n, d=3){
  const v = rnd(n, d);
  const neg = v < 0;
  let [i, f=''] = String(Math.abs(v)).split('.');
  if (i.includes('e')) { i = Math.abs(v).toFixed(d); [i, f=''] = i.split('.'); }
  f = f.replace(/0+$/, '');
  return (neg ? '−' : '') + group(i, ' ') + (f ? ',' + f : '');
}
const us = u => (UNITS[u] || UNITS.dona).s;

/* ---------- Dollar kursi (so‘m) ---------- */
// (v1.8) so‘m olib tashlandi: savdo faqat dollarda, kurs ishlatilmaydi
const RATE = () => 0;
/** $ -> so‘m (butun so‘mgacha) */
const toSom = (usd, rate = RATE()) => rnd(usd * rate, 0);
/** so‘m -> $ (sentgacha) */
const toUsd = (som, rate = RATE()) => rate > 0 ? rnd(som / rate, 2) : 0;
function fsom(usd, rate = RATE()){
  return '';
  const v = toSom(usd, rate);
  return (v < 0 ? '\u2212' : '') + group(String(Math.abs(v)), '\u00A0') + '\u00A0so‘m';
}
/** to‘lov valyutasi haqida yozuv: {cur:'som', som, rate} */
function fxOf(fx){ return fx && fx.cur === 'som' && fx.rate > 0 ? {cur:'som', som: rnd(fx.som, 0), rate: fx.rate} : {}; }
const fxNote = p => '';

function pad2(n){ return String(n).padStart(2, '0'); }
function today(){ const d = new Date(); return `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`; }
function dstr(d){ return `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`; }
function addDays(iso, k){ const [y,m,d] = iso.split('-').map(Number); const x = new Date(y, m-1, d + k); return dstr(x); }
function fd(iso){ if (!iso) return ''; const [y,m,d] = iso.split('-'); return `${d}.${m}.${y}`; }
const MONTHS = ['yanvar','fevral','mart','aprel','may','iyun','iyul','avgust','sentabr','oktabr','noyabr','dekabr'];
function fdLong(iso){ const [y,m,d] = iso.split('-').map(Number); return `${d}-${MONTHS[m-1]}${y !== new Date().getFullYear() ? ' ' + y : ''}`; }
function ftime(ts){ const d = new Date(ts); return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`; }
function daysBetween(a, b){ const [y1,m1,d1]=a.split('-').map(Number), [y2,m2,d2]=b.split('-').map(Number); return Math.round((Date.UTC(y2,m2-1,d2)-Date.UTC(y1,m1-1,d1))/864e5); }

/** Telefon: "90 123 45 67" -> "+998901234567" */
function normPhone(p){
  const d = String(p || '').replace(/\D/g, '');
  if (!d) return '';
  if (d.length === 9) return '+998' + d;
  if (d.length === 12 && d.startsWith('998')) return '+' + d;
  return (String(p).trim().startsWith('+') ? '+' : '') + d;
}
function fPhone(p){
  const n = normPhone(p);
  const m = n.match(/^\+998(\d{2})(\d{3})(\d{2})(\d{2})$/);
  return m ? `+998 ${m[1]} ${m[2]} ${m[3]} ${m[4]}` : (p || '');
}
function initials(name){
  const w = String(name || '?').trim().split(/\s+/);
  return ((w[0]||'?')[0] + (w[1] ? w[1][0] : '')).toUpperCase();
}

/* ---------- Saqlash (IndexedDB, zaxira: localStorage) ---------- */
let DB = freshDB();
const Store = {
  mode: 'idb', db: null,
  open(){
    return new Promise((res) => {
      try {
        if (!('indexedDB' in window)) throw 0;
        const rq = indexedDB.open(DB_NAME, 1);
        rq.onupgradeneeded = () => rq.result.createObjectStore('kv');
        rq.onsuccess = () => { this.db = rq.result; res(true); };
        rq.onerror = () => { this.mode = 'ls'; res(false); };
        rq.onblocked = () => { this.mode = 'ls'; res(false); };
      } catch(e){ this.mode = 'ls'; res(false); }
    });
  },
  get(key='db'){
    if (this.mode === 'idb' && this.db) return new Promise((res) => {
      try {
        const rq = this.db.transaction('kv').objectStore('kv').get(key);
        rq.onsuccess = () => res(rq.result || null);
        rq.onerror = () => res(null);
      } catch(e){ res(null); }
    });
    try { const s = localStorage.getItem(DB_NAME + (key === 'db' ? '' : '_' + key)); return Promise.resolve(s ? JSON.parse(s) : null); }
    catch(e){ this.mode = 'mem'; return Promise.resolve(null); }
  },
  put(data, key='db'){
    if (this.mode === 'idb' && this.db) return new Promise((res, rej) => {
      try {
        const tx = this.db.transaction('kv', 'readwrite');
        tx.objectStore('kv').put(data, key);
        tx.oncomplete = () => res(true);
        tx.onerror = () => rej(tx.error);
      } catch(e){ rej(e); }
    });
    try { localStorage.setItem(DB_NAME + (key === 'db' ? '' : '_' + key), JSON.stringify(data)); return Promise.resolve(true); }
    catch(e){ this.mode = 'mem'; return Promise.reject(e); }
  },
  clear(){
    if (this.mode === 'idb' && this.db) return new Promise(res => {
      try { const tx = this.db.transaction('kv', 'readwrite'); tx.objectStore('kv').clear(); tx.oncomplete = () => res(true); tx.onerror = () => res(false); } catch(e){ res(false); }
    });
    try { localStorage.removeItem(DB_NAME); localStorage.removeItem(DB_NAME + '_sync'); } catch(e){}
    return Promise.resolve(true);
  },
};
let saveChain = Promise.resolve();
/** Lokal saqlash (+ serverga yuborish navbatiga qo‘yish) */
function save(opts={}){
  const snap = JSON.parse(JSON.stringify(DB));
  saveChain = saveChain.then(() => Store.put(snap)).then(() => { if (!opts.remote && typeof Sync !== 'undefined') Sync.track(); }).catch(err => {
    console.error(err);
    toast('Saqlashda xato! Zaxira nusxa oling.', true);
  });
  return saveChain;
}
function migrate(d){
  const base = freshDB();
  const out = Object.assign(base, d || {});
  out.settings = Object.assign(freshDB().settings, (d && d.settings) || {});
  out.settings.sms = Object.assign({...DEFAULT_SMS}, out.settings.sms || {});
  for (const k of ['sale','debt','pay']) out.settings.sms[k] = smsNoSom(out.settings.sms[k]);
  for (const k of ['products','clients','suppliers','sales','payments','purchases','supPayments','expenses','adjustments'])
    if (!Array.isArray(out[k])) out[k] = [];
  return out;
}

/* ---------- Topish ---------- */
const P  = id => DB.products.find(x => x.id === id);
const C  = id => DB.clients.find(x => x.id === id);
const S  = id => DB.suppliers.find(x => x.id === id);
const byTime = (a, b) => (a.date === b.date ? (a.ts||0) - (b.ts||0) : (a.date < b.date ? -1 : 1));

/* ---------- Miqdor kiritish usullari ---------- */
/** Mahsulot uchun mavjud kiritish usullari */
function modesFor(p){
  const m = [];
  if (p.unit === 'm2'){
    if (p.width > 0) m.push({k:'sheet', n:'List × uzunlik'});
    m.push({k:'direct', n:'m²'});
  } else if (p.unit === 'm'){
    m.push({k:'direct', n:'Metr'});
    m.push({k:'piece', n:'Dona × uzunlik'});
  } else {
    m.push({k:'direct', n:'Dona'});
  }
  if (p.packSize > 0) m.push({k:'pack', n:'Pochka'});
  return m;
}
/** Miqdorni asosiy birlikda hisoblash + tushuntirish */
function calcQty(p, mode, f){
  const U = us(p.unit);
  const count = parseNum(f.count), len = parseNum(f.len), qty = parseNum(f.qty), packs = parseNum(f.packs);
  if (mode === 'sheet'){
    const q = rnd(count * len * p.width, 3);
    return {qty:q, desc:`${fq(count)} list × ${fq(len)} m × ${fq(p.width)} m = ${fq(q)} m²`, ok: count > 0 && len > 0};
  }
  if (mode === 'piece'){
    const q = rnd(count * len, 3);
    return {qty:q, desc:`${fq(count)} dona × ${fq(len)} m = ${fq(q)} m`, ok: count > 0 && len > 0};
  }
  if (mode === 'pack'){
    const q = rnd(packs * p.packSize, 3);
    return {qty:q, desc:`${fq(packs)} pochka × ${fq(p.packSize)} ${U} = ${fq(q)} ${U}`, ok: packs > 0};
  }
  const q = rnd(qty, 3);
  return {qty:q, desc:`${fq(q)} ${U}`, ok: q > 0};
}
/** Qoldiqni pochka bilan ko‘rsatish */
function stockText(p, q = p.stock){
  let t = `${fq(q)} ${us(p.unit)}`;
  if (p.packSize > 0 && q > 0){
    const packs = Math.floor(rnd(q / p.packSize, 6));
    const rest = rnd(q - packs * p.packSize, 3);
    t += ` (${packs} pochka${rest > 0 ? ' + ' + fq(rest) + ' ' + us(p.unit) : ''})`;
  }
  return t;
}
const markup = (cost, price) => cost > 0 ? rnd((price - cost) / cost * 100, 1) : 0;

/* ---------- Mijoz / zavod hisobi ---------- */
/** Mijoz balansi: + bo‘lsa mijoz qarzdor, − bo‘lsa avans */
function clientLedger(cid){
  const c = C(cid) || {};
  const sales = DB.sales.filter(s => s.clientId === cid).sort(byTime);
  const pays = DB.payments.filter(p => p.clientId === cid).sort(byTime);
  const opening = rnd(c.openingDebt || 0);
  const billed = opening + sum(sales, s => s.total);
  const paid = sum(pays, p => p.amount);
  const debt = rnd(billed - paid);
  // Sotuv paytidagi to‘lov (saleId) avval o‘sha chekni yopadi; qolgan to‘lovlar FIFO: eng eski qarzdan
  const rem = {}, direct = {}, ids = new Set(sales.map(s => s.id));
  let pool = 0;
  for (const p of pays){ if (p.saleId && ids.has(p.saleId)) direct[p.saleId] = (direct[p.saleId] || 0) + p.amount; else pool += p.amount; }
  for (const s of sales){ const d = direct[s.id] || 0; pool += Math.max(0, d - s.total); rem[s.id] = Math.max(0, rnd(s.total - d)); }
  const openRem = Math.max(0, rnd(opening - pool)); pool = Math.max(0, pool - opening);
  for (const s of sales){ const take = Math.min(pool, rem[s.id]); rem[s.id] = rnd(rem[s.id] - take); pool -= take; }
  return {debt, rem, openRem, sales, pays, opening, billed, paid};
}
function supplierLedger(sid){
  const s = S(sid) || {};
  const purs = DB.purchases.filter(p => p.supplierId === sid).sort(byTime);
  const pays = DB.supPayments.filter(p => p.supplierId === sid).sort(byTime);
  const opening = rnd(s.openingDebt || 0);
  const billed = opening + sum(purs, p => p.total);
  const paid = sum(pays, p => p.amount);
  return {debt: rnd(billed - paid), purs, pays, opening, billed, paid};
}
function allClientDebts(){
  const map = {};
  for (const c of DB.clients) map[c.id] = rnd(c.openingDebt || 0);
  for (const s of DB.sales) if (s.clientId) map[s.clientId] = (map[s.clientId] || 0) + s.total;
  for (const p of DB.payments) if (p.clientId) map[p.clientId] = (map[p.clientId] || 0) - p.amount;
  for (const k in map) map[k] = rnd(map[k]);
  return map;
}
function allSupplierDebts(){
  const map = {};
  for (const s of DB.suppliers) map[s.id] = rnd(s.openingDebt || 0);
  for (const p of DB.purchases) map[p.supplierId] = (map[p.supplierId] || 0) + p.total;
  for (const p of DB.supPayments) map[p.supplierId] = (map[p.supplierId] || 0) - p.amount;
  for (const k in map) map[k] = rnd(map[k]);
  return map;
}
const totalRecv = () => sum(Object.values(allClientDebts()), v => v > 0 ? v : 0);
const totalPay  = () => sum(Object.values(allSupplierDebts()), v => v > 0 ? v : 0);

/** Muddati o‘tgan nasiyalar */
function overdueList(){
  const t = today(); const out = [];
  for (const c of DB.clients){
    const L = clientLedger(c.id);
    if (L.debt <= 0) continue;
    let late = 0, oldestDue = '';
    for (const s of L.sales){
      if (L.rem[s.id] > 0 && s.due && s.due < t){ late += L.rem[s.id]; if (!oldestDue || s.due < oldestDue) oldestDue = s.due; }
    }
    if (late > 0) out.push({c, late, debt:L.debt, days: daysBetween(oldestDue, t)});
  }
  return out.sort((a, b) => b.late - a.late);
}

/* ---------- Amallar: sotuv ---------- */
function createSale(d){
  const items = d.items.map(it => {
    const p = P(it.pid);
    const cost = it.cost ?? (p ? p.cost : 0);
    return {
      pid: it.pid, name: it.name, unit: it.unit, mode: it.mode, desc: it.desc,
      f: it.f, qty: rnd(it.qty, 3), price: rnd(it.price, 4), cost: rnd(cost, 4),
      sum: rnd(it.qty * it.price), costSum: rnd(it.qty * cost),
    };
  });
  const gross = rnd(sum(items, i => i.sum));
  const discount = Math.min(rnd(d.discount || 0), gross);
  const total = rnd(gross - discount);
  const costTotal = rnd(sum(items, i => i.costSum));
  const paid = Math.max(0, rnd(d.paid || 0));
  DB.settings.saleNo = (DB.settings.saleNo || 0) + 1;
  const sale = {
    id: uid(), no: DB.settings.saleNo, date: d.date || today(), ts: Date.now(),
    clientId: d.clientId || null, items, gross, discount, total, costTotal,
    profit: rnd(total - costTotal), paid, method: d.method || 'naqd', due: d.due || '', note: d.note || '', rate: DB.settings.rate || 0,
  };
  DB.sales.push(sale);
  for (const it of items){ const p = P(it.pid); if (p) p.stock = rnd(p.stock - it.qty, 3); }
  if (paid > 0){
    DB.payments.push({id: uid(), date: sale.date, ts: sale.ts, clientId: sale.clientId, amount: paid, method: sale.method, saleId: sale.id, note: 'Sotuv №' + sale.no, ...fxOf(d.payFx)});
  }
  return sale;
}
function deleteSale(id){
  const s = DB.sales.find(x => x.id === id); if (!s) return;
  for (const it of s.items){ const p = P(it.pid); if (p) p.stock = rnd(p.stock + it.qty, 3); }
  DB.payments = DB.payments.filter(p => p.saleId !== id);
  DB.sales = DB.sales.filter(x => x.id !== id);
}
function addPayment(cid, amount, method, date, note, fx){
  const p = {id: uid(), date: date || today(), ts: Date.now(), clientId: cid, amount: rnd(amount), method: method || 'naqd', note: note || '', ...fxOf(fx)};
  DB.payments.push(p); return p;
}

/* ---------- Amallar: zavoddan kirim ---------- */
function createPurchase(d){
  const items = d.items.map(it => ({
    pid: it.pid, name: it.name, unit: it.unit, mode: it.mode, desc: it.desc, f: it.f,
    qty: rnd(it.qty, 3), cost: rnd(it.cost, 4), sum: rnd(it.qty * it.cost),
  }));
  const total = rnd(sum(items, i => i.sum));
  DB.settings.purNo = (DB.settings.purNo || 0) + 1;
  const pur = {id: uid(), no: DB.settings.purNo, date: d.date || today(), ts: Date.now(), supplierId: d.supplierId, items, total, paid: rnd(d.paid || 0), note: d.note || '', rate: DB.settings.rate || 0};
  for (const it of items){
    const p = P(it.pid); if (!p) continue;
    const before = Math.max(0, p.stock);
    if (DB.settings.costMethod === 'last' || before <= 0) p.cost = it.cost;
    else p.cost = rnd((before * p.cost + it.qty * it.cost) / (before + it.qty), 4);
    p.stock = rnd(p.stock + it.qty, 3);
  }
  d.items.forEach(it => { const p = P(it.pid); if (p && it.newPrice > 0) p.price = rnd(it.newPrice, 4); });
  DB.purchases.push(pur);
  if (pur.paid > 0) DB.supPayments.push({id: uid(), date: pur.date, ts: pur.ts, supplierId: pur.supplierId, amount: pur.paid, method: d.method || 'naqd', purchaseId: pur.id, note: 'Kirim №' + pur.no, ...fxOf(d.payFx)});
  return pur;
}
function deletePurchase(id){
  const pur = DB.purchases.find(x => x.id === id); if (!pur) return;
  for (const it of pur.items){ const p = P(it.pid); if (p) p.stock = rnd(p.stock - it.qty, 3); }
  DB.supPayments = DB.supPayments.filter(p => p.purchaseId !== id);
  DB.purchases = DB.purchases.filter(x => x.id !== id);
}

/* ---------- Hisobot ---------- */
function inRange(d, a, b){ return d >= a && d <= b; }
function report(a, b){
  const sales = DB.sales.filter(s => inRange(s.date, a, b));
  const exps = DB.expenses.filter(e => inRange(e.date, a, b));
  const pays = DB.payments.filter(p => inRange(p.date, a, b));
  const sp = DB.supPayments.filter(p => inRange(p.date, a, b));
  const purs = DB.purchases.filter(p => inRange(p.date, a, b));
  const revenue = rnd(sum(sales, s => s.total)), cost = rnd(sum(sales, s => s.costTotal)), profit = rnd(sum(sales, s => s.profit));
  const expense = rnd(sum(exps, e => e.amount));
  const vol = {m2:0, m:0, dona:0};
  const byProd = {}, byClient = {};
  for (const s of sales){
    for (const it of s.items){
      vol[it.unit] = rnd((vol[it.unit] || 0) + it.qty, 3);
      const k = it.pid;
      const share = s.gross > 0 ? it.sum / s.gross : 0;           // chegirmani mutanosib taqsimlash
      const net = rnd(it.sum - s.discount * share);
      const o = byProd[k] || (byProd[k] = {name: it.name, unit: it.unit, qty: 0, rev: 0, profit: 0});
      o.qty = rnd(o.qty + it.qty, 3); o.rev += net; o.profit += net - it.costSum;
    }
    const ck = s.clientId || '_';
    const oc = byClient[ck] || (byClient[ck] = {name: s.clientId ? (C(s.clientId) || {}).name || '—' : 'Mijozsiz', rev: 0, profit: 0, n: 0});
    oc.rev += s.total; oc.profit += s.profit; oc.n++;
  }
  return {
    a, b, sales, count: sales.length, revenue, cost, profit, expense, net: rnd(profit - expense),
    margin: revenue > 0 ? rnd(profit / revenue * 100, 1) : 0,
    discount: sum(sales, s => s.discount),
    received: sum(pays, p => p.amount), receivedCash: sum(pays.filter(p => p.method === 'naqd'), p => p.amount),
    paidSup: sum(sp, p => p.amount), purchased: sum(purs, p => p.total),
    nasiyaGiven: sum(sales, s => Math.max(0, s.total - s.paid)),
    vol, byProd: Object.values(byProd).sort((x, y) => y.profit - x.profit),
    byClient: Object.values(byClient).sort((x, y) => y.rev - x.rev),
    exps,
  };
}
function dailySeries(a, b){
  const days = daysBetween(a, b) + 1;
  const monthly = days > 62;
  const buckets = new Map();
  if (monthly){
    let [y, m] = a.split('-').map(Number); const [yb, mb] = b.split('-').map(Number);
    while (y < yb || (y === yb && m <= mb)){ buckets.set(`${y}-${pad2(m)}`, 0); m++; if (m > 12){ m = 1; y++; } }
  } else for (let i = 0; i < days; i++) buckets.set(addDays(a, i), 0);
  for (const s of DB.sales){
    if (!inRange(s.date, a, b)) continue;
    const k = monthly ? s.date.slice(0, 7) : s.date;
    if (buckets.has(k)) buckets.set(k, buckets.get(k) + s.profit);
  }
  return {monthly, data: Array.from(buckets, ([k, v]) => ({k, v: rnd(v)}))};
}
function stockValue(){
  let atCost = 0, atPrice = 0;
  for (const p of DB.products){ if (p.archived || p.stock <= 0) continue; atCost += p.stock * p.cost; atPrice += p.stock * p.price; }
  return {atCost: rnd(atCost), atPrice: rnd(atPrice)};
}
const lowStock = () => DB.products.filter(p => !p.archived && (p.stock <= 0 || (p.minStock > 0 && p.stock <= p.minStock)));

/* ---------- SMS ---------- */
function smsText(tpl, vars){
  let t = smsNoSom(tpl);   // SMS faqat dollarda
  const v = Object.assign({dokon: DB.settings.shop || 'Tunika', tel: fPhone(DB.settings.phone) || '', kurs: group(String(RATE()), ' ')}, vars);
  t = t.replace(/\{(\w+)\}/g, (m, k) => v[k] != null ? String(v[k]) : '');
  // SMS arzon bo‘lishi uchun (lotin, 160 belgi): maxsus belgilarni oddiyiga
  t = t.replace(/\s*\(\s*so['‘]m\)/g, '');
  return t.replace(/[‘’ʻʼ`]/g, "'").replace(/[  ]/g, ' ').replace(/−/g, '-').replace(/ {2,}/g, ' ').replace(/Tel:\s*$/,'').trim();
}
const smsMoney = n => fm(n, ' ');
const smsSom = n => RATE() > 0 ? group(String(Math.abs(toSom(n))), ' ') : '';
const smsFx = (k, n) => ({[k]: smsMoney(n), [k + '_som']: smsSom(n)});
function smsHref(phone, text){
  const p = normPhone(phone);
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return `sms:${p}${ios ? '&' : '?'}body=${encodeURIComponent(text)}`;
}
function smsParts(text){
  const uni = /[^\x00-\x7F]/.test(text);
  const per = uni ? (text.length > 70 ? 67 : 70) : (text.length > 160 ? 153 : 160);
  return {n: Math.max(1, Math.ceil(text.length / per)), len: text.length, uni};
}

/* ---------- PIN ---------- */
async function hashPin(pin){
  const data = 'tunika:' + pin;
  try {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(data));
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  } catch(e){
    let h = 5381; for (const ch of data) h = ((h << 5) + h + ch.charCodeAt(0)) >>> 0; return 'x' + h.toString(16);
  }
}
