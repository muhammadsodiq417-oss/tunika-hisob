/* ==========================================================
   Server (Firebase) bilan sinxronlash
   - Asosiy nusxa telefonda (IndexedDB): internetsiz ham ishlaydi
   - Har o‘zgarish navbatga yoziladi va internet bo‘lsa serverga ketadi
   - Yangi telefonda login qilinsa, hamma ma’lumot serverdan qaytadi
   ========================================================== */
const FB_CONFIG = /*FB_CONFIG*/null/*END*/;
const FB_URL = 'https://www.gstatic.com/firebasejs/10.12.2';
const SYNC_COLS = ['products','clients','suppliers','sales','payments','purchases','supPayments','expenses','adjustments'];
const LOGIN_DOMAIN = 'tunika-hisob.app';

function fnv(s){ let h = 0x811c9dc5; for (let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36) + '.' + s.length.toString(36); }
function withTimeout(p, ms, msg='timeout'){ return Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(msg)), ms))]); }
const cleanObj = o => JSON.parse(JSON.stringify(o));
function loginToEmail(login){
  const s = String(login || '').trim().toLowerCase();
  if (s.includes('@')) return s;
  const d = normPhone(s).replace(/\D/g, '');
  return d.length >= 9 ? `${d}@${LOGIN_DOMAIN}` : '';
}
function emailToLogin(e){ if (!e) return ''; return e.endsWith('@' + LOGIN_DOMAIN) ? fPhone('+' + e.split('@')[0]) : e; }
function syncErr(e){
  const c = (e && (e.code || e.message)) || String(e);
  const map = {
    'auth/invalid-credential':'Login yoki parol noto‘g‘ri', 'auth/wrong-password':'Parol noto‘g‘ri', 'auth/user-not-found':'Bunday login yo‘q — “Yangi hisob ochish”ni bosing',
    'auth/invalid-login-credentials':'Login yoki parol noto‘g‘ri', 'auth/email-already-in-use':'Bu login band. “Kirish”ni bosing',
    'auth/weak-password':'Parol kamida 6 belgi bo‘lsin', 'auth/invalid-email':'Login noto‘g‘ri — telefon raqamni to‘liq yozing',
    'auth/network-request-failed':'Internet yo‘q', 'auth/too-many-requests':'Ko‘p urinish. Birozdan keyin qayta urining',
    'auth/operation-not-allowed':'Serverda login usuli yoqilmagan', 'permission-denied':'Serverga ruxsat yo‘q', 'unavailable':'Server bilan aloqa yo‘q',
    'timeout':'Server javob bermadi', 'deadline-exceeded':'Server javob bermadi',
  };
  return map[c] || (String(c).includes('Failed to fetch') || String(c).includes('import') ? 'Internet yo‘q' : c);
}

const Sync = {
  fb:null, user:null, ready:false, busy:false, err:'', lastOk:0, unsubs:[], timer:null, connecting:null,
  meta:{uid:'', email:'', hash:{}, pending:{}, last:{}, inited:false},
  enabled(){ return !!FB_CONFIG; },
  signedIn(){ return !!(this.user || this.meta.uid); },
  pendingCount(){ return Object.keys(this.meta.pending).length; },
  async init(){
    const m = await Store.get('sync'); if (m) this.meta = Object.assign(this.meta, m);
    if (DB.settings.wipeAt > (this.meta.wipeSeen || 0)){ if (this.wipeLocal(DB.settings.wipeAt)){ await Store.put(DB); render(); } }
    if (!this.enabled()) return;
    if (!this.meta.uid) this.track(true);   // hali login yo‘q: navbatni tayyorlab qo‘yamiz
    if (this.meta.uid) this.connect().catch(() => {});
    window.addEventListener('online', () => { if (this.meta.uid) this.connect().catch(() => {}); this.schedule(300); this.paint(); });
    window.addEventListener('offline', () => this.paint());
    setInterval(() => { if (this.pendingCount()) this.schedule(0); }, 60e3);
  },
  saveMeta(){ return Store.put(this.meta, 'sync').catch(() => {}); },

  /** Lokal DB ni oxirgi holat bilan solishtirib, o‘zgarganlarni navbatga qo‘yish */
  track(silent){
    if (!this.enabled()) return;
    const M = this.meta, seen = new Set();
    const mark = (k, h) => { seen.add(k); if (M.hash[k] !== h){ M.hash[k] = h; M.pending[k] = (M.pending[k] || 0) + 1; } };
    for (const col of SYNC_COLS) for (const r of DB[col]) mark(col + '/' + r.id, fnv(JSON.stringify(r)));
    mark('meta/settings', fnv(JSON.stringify(DB.settings)));
    for (const k in M.hash) if (!seen.has(k)){ delete M.hash[k]; M.pending[k] = (M.pending[k] || 0) + 1; }
    this.saveMeta();
    if (!silent){ this.schedule(); this.paint(); }
  },
  /** Boshqa qurilmada “Hamma ma’lumotni o‘chirish” bosilgan: shu paytgacha bo‘lgan yozuvlarni bu yerda ham o‘chiramiz */
  wipeLocal(at){
    let n = 0;
    for (const col of SYNC_COLS){
      const keep = [];
      for (const r of DB[col]){
        if ((r.ts || r.cts || 0) > at) keep.push(r);
        else { n++; delete this.meta.hash[col + '/' + r.id]; delete this.meta.pending[col + '/' + r.id]; }
      }
      DB[col] = keep;
    }
    this.meta.wipeSeen = at;
    DB.settings.demo = false;
    DB.settings.saleNo = Math.max(0, ...DB.sales.map(s => s.no || 0));
    DB.settings.purNo = Math.max(0, ...DB.purchases.map(p => p.no || 0));
    try { SD = newSaleDraft(); keepSD(); PD = newPurDraft(); keepPD(); } catch(e){}
    this.saveMeta();
    if (n) setTimeout(() => toast('Eski ma’lumot tozalandi'), 300);
    return n;
  },
  schedule(ms=1200){ clearTimeout(this.timer); this.timer = setTimeout(() => this.flush(), ms); },

  async connect(){
    if (!this.enabled()) throw new Error('Server sozlanmagan');
    if (this.fb) return this.fb;
    if (this.connecting) return this.connecting;
    this.connecting = (async () => {
      const [appM, authM, fsM] = await withTimeout(Promise.all([import(FB_URL + '/firebase-app.js'), import(FB_URL + '/firebase-auth.js'), import(FB_URL + '/firebase-firestore.js')]), 25000, 'timeout');
      const app = appM.initializeApp(FB_CONFIG);
      const auth = authM.getAuth(app);
      const db = fsM.getFirestore(app);
      this.fb = {app, auth, db, fs: fsM, au: authM};
      authM.onAuthStateChanged(auth, u => this.onUser(u));
      return this.fb;
    })();
    try { return await this.connecting; } catch(e){ this.connecting = null; throw e; }
  },
  async onUser(u){
    this.user = u;
    if (!u){ this.stopListen(); this.paint(); return; }
    if (this.meta.uid && this.meta.uid !== u.uid){
      // boshqa hisobga kirildi — eski hisob ma’lumoti aralashmasin
      DB = freshDB(); await Store.put(DB); this.meta = {uid:'', email:'', hash:{}, pending:{}, last:{}, inited:false};
    }
    this.meta.uid = u.uid; this.meta.email = u.email || ''; this.saveMeta();
    this.listen(); this.paint();
  },
  stopListen(){ this.unsubs.forEach(f => { try { f(); } catch(e){} }); this.unsubs = []; this.ready = false; },
  listen(){
    this.stopListen();
    const {fs, db} = this.fb, uid = this.user.uid;
    const cols = [...SYNC_COLS, 'meta'], done = new Set();
    for (const col of cols){
      const q = fs.query(fs.collection(db, 'users', uid, col), fs.where('_s', '>', fs.Timestamp.fromMillis(this.meta.last[col] || 0)));
      const un = fs.onSnapshot(q, snap => {
        const docs = [];
        for (const ch of snap.docChanges()){
          if (ch.type === 'removed' || ch.doc.metadata.hasPendingWrites) continue;
          docs.push({id: ch.doc.id, data: ch.doc.data()});
        }
        const changed = docs.length ? this.applyRemote(col, docs) : false;
        if (!snap.metadata.fromCache && !done.has(col)){
          done.add(col);
          if (done.size === cols.length){ this.ready = true; this.meta.inited = true; this.err = ''; this.saveMeta(); this.schedule(100); this.paint(); }
        }
        if (changed){ this.saveMeta(); save({remote:true}); remoteRender(); }
      }, e => { console.error(col, e); this.err = syncErr(e); this.paint(); });
      this.unsubs.push(un);
    }
  },
  /** Serverdan kelgan yozuvlarni lokal DB ga qo‘shish */
  applyRemote(col, docs){
    const M = this.meta; let changed = false;
    for (const {data} of docs){ const s = data._s && data._s.toMillis ? data._s.toMillis() : 0; if (s > (M.last[col] || 0)) M.last[col] = s; }
    if (col === 'meta'){
      const d = docs.find(x => x.id === 'settings'); if (!d || d.data._d) return false;
      const k = 'meta/settings';
      if (M.pending[k] && M.inited) return false;           // lokal o‘zgarish ustun
      const rec = {...d.data}; delete rec._s; delete rec._d;
      const server = Object.assign(freshDB().settings, rec); server.sms = Object.assign({...DEFAULT_SMS}, rec.sms || {});
      const merged = {...server, saleNo: Math.max(server.saleNo || 0, DB.settings.saleNo || 0), purNo: Math.max(server.purNo || 0, DB.settings.purNo || 0), lastBackup: Math.max(server.lastBackup || 0, DB.settings.lastBackup || 0)};
      // serverda bo‘sh, telefonda bor qiymatlar yo‘qolmasin (kurs, do‘kon nomi, telefon, PIN)
      for (const f of ['shop', 'phone', 'pinHash', 'pinLen']) if (!server[f] && DB.settings[f]) merged[f] = DB.settings[f];
      if ((DB.settings.rate > 0 && !(server.rate > 0)) || (DB.settings.rateTs || 0) > (server.rateTs || 0)){ merged.rate = DB.settings.rate; merged.rateTs = DB.settings.rateTs; }
      const seenR = new Set(); merged.rateHist = [...(server.rateHist || []), ...(DB.settings.rateHist || [])].filter(h => { const k = h.d + ':' + h.r; if (seenR.has(k)) return false; seenR.add(k); return true; }).slice(-60);
      merged.wipeAt = Math.max(server.wipeAt || 0, DB.settings.wipeAt || 0);
      DB.settings = merged;
      if (merged.wipeAt > (M.wipeSeen || 0)) this.wipeLocal(merged.wipeAt);
      M.hash[k] = fnv(JSON.stringify(DB.settings));
      if (JSON.stringify(merged) !== JSON.stringify(server)) M.pending[k] = (M.pending[k] || 0) + 1; else delete M.pending[k];
      return true;
    }
    const arr = DB[col]; if (!arr) return false;
    const idx = new Map(arr.map((r, i) => [r.id, i])); const del = new Set();
    for (const {id, data} of docs){
      const k = col + '/' + id;
      if (M.pending[k]) continue;                              // lokal o‘zgarish hali yuborilmagan — u ustun
      if (data._d){ if (idx.has(id)){ del.add(id); changed = true; } delete M.hash[k]; continue; }
      const rec = {...data}; delete rec._s; delete rec._d; rec.id = id;
      const h = fnv(JSON.stringify(rec));
      if (idx.has(id)){ if (M.hash[k] === h) continue; arr[idx.get(id)] = rec; }
      else { idx.set(id, arr.length); arr.push(rec); }
      M.hash[k] = fnv(JSON.stringify(rec)); changed = true;
    }
    if (del.size) DB[col] = arr.filter(r => !del.has(r.id));
    return changed;
  },
  async flush(){
    if (!this.user || !this.ready || this.busy || !navigator.onLine) { this.paint(); return; }
    const keys = Object.keys(this.meta.pending);
    if (!keys.length){ this.lastOk = Date.now(); this.paint(); return; }
    this.busy = true; this.paint();
    const {fs, db} = this.fb, uid = this.user.uid;
    const maps = Object.fromEntries(SYNC_COLS.map(c => [c, new Map(DB[c].map(r => [r.id, r]))]));
    try {
      for (let i = 0; i < keys.length; i += 400){
        const chunk = keys.slice(i, i + 400), ver = {};
        const b = fs.writeBatch(db);
        for (const k of chunk){
          ver[k] = this.meta.pending[k];
          const [col, id] = k.split('/');
          const rec = col === 'meta' ? (id === 'settings' ? DB.settings : null) : maps[col] && maps[col].get(id);
          const ref = fs.doc(db, 'users', uid, col, id);
          if (rec){ const o = cleanObj(rec); delete o.id; b.set(ref, {...o, _s: fs.serverTimestamp(), _d: false}); }
          else b.set(ref, {_s: fs.serverTimestamp(), _d: true});
        }
        await withTimeout(b.commit(), 30000, 'timeout');
        for (const k of chunk) if (this.meta.pending[k] === ver[k]) delete this.meta.pending[k];
        await this.saveMeta();
      }
      this.err = ''; this.lastOk = Date.now(); this.meta.lastOk = this.lastOk; this.saveMeta();
    } catch(e){ console.error(e); this.err = syncErr(e); }
    finally { this.busy = false; this.paint(); if (this.pendingCount() && !this.err) this.schedule(3000); }
  },

  /* ---------- Login ---------- */
  async signIn(login, pass, create){
    const email = loginToEmail(login);
    if (!email) throw {code:'auth/invalid-email'};
    if (!navigator.onLine) throw {code:'auth/network-request-failed'};
    const {auth, au} = await this.connect();
    if (create) await au.createUserWithEmailAndPassword(auth, email, pass);
    else await au.signInWithEmailAndPassword(auth, email, pass);
  },
  async signOut(wipeLocal){
    try { if (this.fb) await this.fb.au.signOut(this.fb.auth); } catch(e){}
    this.stopListen(); this.user = null;
    this.meta = {uid:'', email:'', hash:{}, pending:{}, last:{}, inited:false};
    if (wipeLocal){ DB = freshDB(); await Store.put(DB); }
    this.track(true); await this.saveMeta(); this.paint();
  },

  /* ---------- Ko‘rinish ---------- */
  status(){
    if (!this.enabled()) return {k:'none', t:'Server sozlanmagan'};
    if (!this.signedIn()) return {k:'none', t:'Serverga ulanmagan'};
    if (!navigator.onLine) return {k:'off', t:`Oflayn${this.pendingCount() ? ', navbatda ' + this.pendingCount() : ''}`};
    if (this.err) return {k:'err', t: this.err};
    if (!this.user || !this.ready) return {k:'wait', t:'Ulanmoqda…'};
    if (this.busy || this.pendingCount()) return {k:'wait', t:`Yuborilmoqda: ${this.pendingCount()}`};
    return {k:'ok', t:'Hammasi serverda'};
  },
  badge(){
    if (!this.enabled() || !this.signedIn()) return '';
    const s = this.status();
    const col = {ok:'#7DDBA8', wait:'#F2B105', off:'#9AA4AD', err:'#FF9AA6'}[s.k] || '#9AA4AD';
    return `<a class="icon-btn" id="syncBadge" href="#/settings" title="${esc(s.t)}" aria-label="Server: ${esc(s.t)}" style="position:relative">${ic('cloud')}<i style="position:absolute;right:9px;top:10px;width:9px;height:9px;border-radius:50%;background:${col};border:2px solid var(--graphite)"></i></a>`;
  },
  paint(){
    const b = $('#syncBadge'); if (b) b.outerHTML = this.badge();
    const box = $('#syncBox'); if (box && !box.contains(document.activeElement)){ box.innerHTML = this.settingsHtml(); this.bindSettings(); }
  },
  settingsHtml(){
    if (!this.enabled()) return `<p class="small muted" style="margin:0">Server hali sozlanmagan. Ma’lumot faqat shu telefonda saqlanadi — zaxira nusxani faylga oling.</p>`;
    if (!this.signedIn()) return `<p class="small muted" style="margin-top:0">Serverga ulansangiz, har bir sotuv, qarz va to‘lov serverga ham yoziladi. Telefon yo‘qolsa yoki almashsa, yangi telefonda shu login bilan kirasiz va hammasi qaytadi. Internet yo‘q paytda ilova ishlayveradi, internet kelganda o‘zi yuboradi.</p>
      <label class="field"><span>Login: telefon raqamingiz</span><input class="inp num" id="sgL" type="tel" inputmode="tel" autocomplete="username" placeholder="+998 90 123 45 67" value="${esc(fPhone(DB.settings.phone))}"></label>
      <label class="field"><span>Parol (kamida 6 belgi)</span><input class="inp" id="sgP" type="password" autocomplete="current-password"></label>
      <div class="btn-row"><button class="btn btn-primary" data-sg="in">Kirish</button><button class="btn" data-sg="new">Yangi hisob ochish</button></div>
      <p class="small muted" style="margin-bottom:0">Parolni yozib qo‘ying: yangi telefonda kirish uchun kerak bo‘ladi.</p><div class="small c-pay mt-s" id="sgE"></div>`;
    const s = this.status();
    const dot = {ok:'b-ok', wait:'b-recv', off:'b-blue', err:'b-pay'}[s.k] || 'b-blue';
    const last = this.meta.lastOk ? `${fd(dstr(new Date(this.meta.lastOk)))} ${ftime(this.meta.lastOk)}` : '—';
    return `<div class="row" style="padding:0 0 12px;border:0"><div class="avatar" style="color:var(--blue)">${ic('cloud')}</div><div class="row-main"><div class="row-title">${esc(emailToLogin(this.meta.email) || 'Ulangan')}</div><div class="row-sub">Oxirgi yuborish: ${last}</div></div><span class="badge ${dot}">${esc(s.t)}</span></div>
      <div class="btn-row"><button class="btn" data-sg="now">${ic('upload')}Hozir yuborish</button><button class="btn btn-danger" data-sg="out">Chiqish</button></div>`;
  },
  bindSettings(){
    const box = $('#syncBox'); if (!box) return;
    box.onclick = async e => {
      const b = e.target.closest('[data-sg]'); if (!b) return;
      const k = b.dataset.sg;
      if (k === 'in' || k === 'new'){
        const L = val('#sgL', box), Pw = val('#sgP', box), E = $('#sgE', box);
        if (Pw.length < 6){ E.textContent = 'Parol kamida 6 belgi bo‘lsin'; return; }
        if (k === 'new' && !(await confirmBox('Yangi hisob', `Login: <b>${esc(fPhone(L) || L)}</b>. Parolni unutmang — yangi telefonda kerak bo‘ladi. Telefondagi hozirgi ma’lumotlar serverga yuklanadi.`, 'Hisob ochish'))) return;
        b.disabled = true; E.textContent = 'Ulanmoqda…';
        try { await this.signIn(L, Pw, k === 'new'); toast(k === 'new' ? 'Hisob ochildi, ma’lumot serverga yuborilmoqda' : 'Serverga ulandi'); }
        catch(err){ E.textContent = syncErr(err); b.disabled = false; }
      } else if (k === 'now'){ this.err = ''; await this.connect().catch(er => { this.err = syncErr(er); }); this.schedule(0); this.paint(); }
      else if (k === 'out'){
        const pc = this.pendingCount();
        if (!(await confirmBox('Serverdan chiqish', pc ? `<b>${pc} ta o‘zgarish hali serverga yuborilmagan!</b> Chiqsangiz ular faqat telefonda qoladi.` : 'Ma’lumot serverda saqlanib qoladi. Shu login bilan istalgan payt qayta kirasiz.', 'Chiqish', true))) return;
        const wipe = await confirmBox('Telefondagi nusxa', 'Telefondagi ma’lumot ham o‘chirilsinmi? (Masalan, telefonni boshqaga berayotgan bo‘lsangiz)', 'Ha, o‘chirilsin', true);
        await this.signOut(wipe); render(); App.authGate();
      }
    };
  },
};
let rrT;
function remoteRender(){
  clearTimeout(rrT);
  const busy = sheets.length || (document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) || $('.lock');
  if (busy){ rrT = setTimeout(remoteRender, 2500); return; }
  render();
}
