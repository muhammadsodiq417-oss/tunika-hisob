"""Tunika Hisob — avtomatik sinov: hisob-kitob aniqligi + sahifalar xatosiz ochilishi + skrinshotlar."""
import subprocess, time, sys, os, json
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = os.path.join(ROOT, 'dist'); SHOTS = os.path.join(ROOT, 'shots'); os.makedirs(SHOTS, exist_ok=True)
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765', '--bind', '127.0.0.1'], cwd=DIST, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
errors, fails = [], []
def check(name, cond, info=''):
    (print('  ok ', name) if cond else (fails.append(name), print('  FAIL', name, info)))

try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True, locale='uz-UZ')
        pg = ctx.new_page()
        pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errors.append('PAGEERROR ' + str(e)))
        pg.goto('http://localhost:8765/index.html'); pg.wait_for_timeout(900)
        print('== Kirish oynasi')
        check('ilova ochilishidan oldin login oynasi', pg.query_selector('.auth') is not None)
        pg.screenshot(path=f'{SHOTS}/00_login.png')
        pg.fill('.auth #auL', '90 123 45 67'); pg.fill('.auth #auP', '123'); pg.click('.auth #auGo'); pg.wait_for_timeout(300)
        check('qisqa parol xatosi', 'kamida 6' in pg.inner_text('.auth #auE'), pg.inner_text('.auth #auE'))
        pg.click('.auth #auMode'); pg.wait_for_timeout(200)
        check('yangi hisob rejimi: parol takrori', pg.is_visible('.auth #auP2'))
        pg.goto('http://localhost:8765/index.html?test=1'); pg.wait_for_timeout(800)
        pg.screenshot(path=f'{SHOTS}/01_empty.png')

        print('== Yaxlitlash va formatlash')
        r = pg.evaluate('''() => ({
          a: rnd(1.005, 2), b: rnd(-2.5, 0), c: rnd(51.74999999999999, 3), d: fm(4398.5), e: fq(51.75), u1: fu(0.025), u2: fu(4.9), u3: fu(12), f: parseNum('1 250 000,5'),
          g: calcQty({unit:'m2', width:1.15, packSize:0}, 'sheet', {count:'10', len:'4,5'}).qty,
          h: calcQty({unit:'m', packSize:36}, 'pack', {packs:'3'}).qty,
          i: calcQty({unit:'m', packSize:36}, 'piece', {count:'15', len:'3'}).qty,
          j: normPhone('90 123 45 67'), k: normPhone('+998 (90) 123-45-67'), l: markup(52000, 60000),
          m: smsText("{dokon}: Hurmatli {ism}, qarz {jami_qarz} $", {ism:'Akmal', jami_qarz: smsMoney(1250.5)}),
        })''')
        check('rnd(1.005,2)=1.01', r['a'] == 1.01, r['a'])
        check('rnd(-2.5)=-3 (noldan uzoqqa)', r['b'] == -3, r['b'])
        check('51.749999..→51.75', r['c'] == 51.75, r['c'])
        check('dollar: 4 398,50', r['d'] == '4 398,50', repr(r['d']))
        check('birlik narx 0,025 / 4,90 / 12,00', (r['u1'], r['u2'], r['u3']) == ('0,025', '4,90', '12,00'), (r['u1'], r['u2'], r['u3']))
        check('fq vergul', r['e'] == '51,75', r['e'])
        check('parseNum', r['f'] == 1250000.5, r['f'])
        check('10 list × 4,5 m × 1,15 = 51,75 m²', r['g'] == 51.75, r['g'])
        check('3 pochka × 36 m = 108 m', r['h'] == 108, r['h'])
        check('15 dona × 3 m = 45 m', r['i'] == 45, r['i'])
        check('telefon 9 xonali', r['j'] == '+998901234567', r['j'])
        check('telefon formatli', r['k'] == '+998901234567', r['k'])
        check('ustama 15,4%', r['l'] == 15.4, r['l'])
        check('SMS: lotin apostrof, oddiy bo‘sh joy', r['m'] == "Tunika: Hurmatli Akmal, qarz 1 250,50 $", r['m'])

        print('== Sotuv / nasiya / zavod hisobi')
        r = pg.evaluate('''async () => {
          DB = freshDB();
          DB.products.push({id:'p1', name:'S-8', unit:'m2', width:1.15, packSize:0, cost:4.2, price:4.9, stock:0, minStock:0});
          DB.products.push({id:'p2', name:'CD', unit:'m', width:0, packSize:36, cost:0.52, price:0.63, stock:0, minStock:0});
          DB.suppliers.push({id:'s1', name:'Zavod', openingDebt:80});
          DB.clients.push({id:'c1', name:'Akmal', phone:'+998900000001', openingDebt:40});
          const L = (pid, mode, f) => { const p = P(pid); const r = calcQty(p, mode, f); return {pid, name:p.name, unit:p.unit, mode, f, qty:r.qty, desc:r.desc}; };
          // Kirim 1: 100 m² × 52 000, 2 mln to'landi
          createPurchase({supplierId:'s1', date:'2026-11-01', items:[{...L('p1','direct',{qty:'100'}), cost:4.2}], paid:160});
          // Kirim 2: 100 m² × 54 000 → o'rtacha 53 000
          createPurchase({supplierId:'s1', date:'2026-11-02', items:[{...L('p1','direct',{qty:'100'}), cost:4.4}], paid:0});
          createPurchase({supplierId:'s1', date:'2026-11-02', items:[{...L('p2','pack',{packs:'10'}), cost:0.52}], paid:0});
          const avgCost = P('p1').cost, stock1 = P('p1').stock, stock2 = P('p2').stock;
          // Sotuv: 10 list × 4,5 m (51,75 m²) × 60 000 + 2 pochka CD (72 m) × 7800, chegirma 5 000, 1 mln to'landi
          const s = createSale({clientId:'c1', date:'2026-11-03', items:[{...L('p1','sheet',{count:'10',len:'4,5'}), price:4.9, cost:P('p1').cost}, {...L('p2','pack',{packs:'2'}), price:0.63, cost:P('p2').cost}], discount:0.94, paid:100, method:'naqd', due:'2026-11-10'});
          addPayment('c1', 30, 'karta', '2026-11-05', '');
          DB.supPayments.push({id:'sp1', date:'2026-11-05', ts:1, supplierId:'s1', amount:400, method:'naqd'});
          DB.expenses.push({id:'e1', date:'2026-11-03', ts:1, cat:'Transport', amount:8});
          const cl = clientLedger('c1'), sl = supplierLedger('s1'), R = report('2026-11-01','2026-11-30');
          const out = {avgCost, stock1, stock2, after1: P('p1').stock, after2: P('p2').stock, s, debt: cl.debt, rem: cl.rem[s.id], openRem: cl.openRem,
            supDebt: sl.debt, R: {revenue:R.revenue, cost:R.cost, profit:R.profit, net:R.net, vol:R.vol, received:R.received}};
          deleteSale(s.id);
          out.afterDel = {st1: P('p1').stock, st2: P('p2').stock, debt: clientLedger('c1').debt, pays: DB.payments.length};
          return out;
        }''')
        s = r['s']
        check('o‘rtacha tannarx 4,30', r['avgCost'] == 4.3, r['avgCost'])
        check('kirimdan qoldiq 200 m²', r['stock1'] == 200, r['stock1'])
        check('10 pochka CD = 360 m', r['stock2'] == 360, r['stock2'])
        # 51.75*60000 = 3 105 000; 72*7800 = 561 600; gross 3 666 600; -5000 = 3 661 600
        check('sotuv jami 253,58+45,36=298,94', s['gross'] == 298.94, s['gross'])
        check('chegirmadan keyin 298,00', s['total'] == 298, s['total'])
        # tannarx: 51.75*53000 = 2 742 750; 72*6500 = 468 000 → 3 210 750
        check('tannarx 222,53+37,44=259,97', s['costTotal'] == 259.97, s['costTotal'])
        check('foyda 38,03', s['profit'] == 38.03, s['profit'])
        check('ombor: 200-51,75=148,25', r['after1'] == 148.25, r['after1'])
        check('ombor: 360-72=288 m', r['after2'] == 288, r['after2'])
        # mijoz: eski 500 000 + 3 661 600 - 1 000 000 - 300 000 = 2 861 600
        check('mijoz qarzi 40+298-100-30=208', r['debt'] == 208, r['debt'])
        check('FIFO: eski qarz yopildi', r['openRem'] == 0, r['openRem'])
        check('FIFO: chek qoldig‘i 208', r['rem'] == 208, r['rem'])
        # zavod: 1 000 000 + 5 200 000 + 5 400 000 + 2 340 000 - 2 000 000 - 5 000 000 = 6 940 000
        check('zavodga qarz 567,20', r['supDebt'] == 567.2, r['supDebt'])
        check('hisobot savdo 298', r['R']['revenue'] == 298, r['R'])
        check('hisobot sof foyda 30,03', r['R']['net'] == 30.03, r['R']['net'])
        check('hajm m² 51,75 / m 72', r['R']['vol']['m2'] == 51.75 and r['R']['vol']['m'] == 72, r['R']['vol'])
        check('tushum 130', r['R']['received'] == 130, r['R']['received'])
        check('o‘chirish: ombor qaytdi', r['afterDel']['st1'] == 200 and r['afterDel']['st2'] == 360, r['afterDel'])
        check('o‘chirish: qarz qaytdi (40-30)', r['afterDel']['debt'] == 10, r['afterDel'])

        print('== Qoldiqlar sentgacha')
        r = pg.evaluate('''() => {
          DB = freshDB();
          DB.products.push({id:'p1', name:'S-8', unit:'m2', width:1.15, packSize:0, cost:4.2, price:4.9, stock:1000, minStock:0});
          DB.clients.push({id:'c1', name:'Ali', phone:'', openingDebt:12.37});
          DB.suppliers.push({id:'s1', name:'Z', openingDebt:0.1});
          const p = P('p1'); const q = calcQty(p, 'sheet', {count:'7', len:'3,35'});      // 26,9675 -> 26,968 m²
          const s1 = createSale({clientId:'c1', date:'2026-11-10', items:[{pid:'p1', name:'S-8', unit:'m2', mode:'sheet', f:{}, qty:q.qty, desc:q.desc, price:4.9, cost:4.2}], discount:0.03, paid:50.5});
          const s2 = createSale({clientId:'c1', date:'2026-11-11', items:[{pid:'p1', name:'S-8', unit:'m2', mode:'direct', f:{}, qty:0.3, desc:'', price:0.1, cost:0.07}], discount:0, paid:0});
          addPayment('c1', 0.1, 'naqd', '2026-11-12', ''); addPayment('c1', 0.2, 'naqd', '2026-11-12', '');
          createPurchase({supplierId:'s1', date:'2026-11-01', items:[{pid:'p1', name:'S-8', unit:'m2', qty:0.7, cost:0.1}], paid:0.2});
          const L = clientLedger('c1');
          const e = clientEntries(L); let bal = 0; const bals = e.map(x => (bal = rnd(bal + x.delta)));
          return {qty:q.qty, t1:s1.total, p1:s1.profit, t2:s2.total, debt:L.debt, rem1:L.rem[s1.id], rem2:L.rem[s2.id], open:L.openRem, bals, sup:supplierLedger('s1').debt, all:allClientDebts().c1, shown: fms(L.debt)};
        }''')
        # 26.968 * 4.9 = 132.1432 -> 132.14; -0.03 = 132.11 ; tannarx 26.968*4.2 = 113.2656 -> 113.27 ; foyda 18.84
        check('7 list × 3,35 × 1,15 = 26,968 m²', r['qty'] == 26.968, r['qty'])
        check('sotuv 132,11 $', r['t1'] == 132.11, r['t1'])
        check('foyda 18,84 $', r['p1'] == 18.84, r['p1'])
        check('0,3 × 0,1 = 0,03 $', r['t2'] == 0.03, r['t2'])
        # 12.37 + 132.11 + 0.03 - 50.5 - 0.1 - 0.2 = 93.71
        check('qarz qoldig‘i 93,71 $', r['debt'] == 93.71 and r['all'] == 93.71, (r['debt'], r['all']))
        check('FIFO qoldiqlari sentgacha', r['open'] == 0 and r['rem1'] == 93.68 and r['rem2'] == 0.03, (r['open'], r['rem1'], r['rem2']))
        check('akt sverka oxirgi qoldiq = qarz', r['bals'][-1] == 93.71, r['bals'])
        check('zavod: 0,1 + 0,07 - 0,2 = -0,03', r['sup'] == -0.03, r['sup'])
        check('ko‘rinishi “93,71 $”', r['shown'] == '93,71\u00a0$', repr(r['shown']))
        print('== Dollar kursi')
        r = pg.evaluate('''() => {
          DB = freshDB(); DB.settings.rate = 12850;
          DB.products.push({id:'p1', name:'S-8', unit:'m2', width:1.15, packSize:0, cost:4.2, price:4.9, stock:1000, minStock:0});
          DB.clients.push({id:'c1', name:'Ali', phone:'+998900000001', openingDebt:0});
          const s = createSale({clientId:'c1', date:'2026-11-10', items:[{pid:'p1', name:'S-8', unit:'m2', mode:'direct', f:{}, qty:69, desc:'', price:4.9, cost:4.2}], discount:0, paid: toUsd(3000000), payFx:{cur:'som', som:3000000, rate:12850}});
          addPayment('c1', toUsd(1000000), 'naqd', '2026-11-11', '', {cur:'som', som:1000000, rate:12850});
          const L = clientLedger('c1');
          const pays = DB.payments.map(p => [p.amount, p.cur, p.som, p.rate]);
          const sms = smsText(DEFAULT_SMS.sale, {ism:'Ali', ...smsFx('summa', s.total), ...smsFx('tolandi', s.paid), ...smsFx('jami_qarz', L.debt)});
          DB.settings.rate = 0; const smsNoRate = smsText(DEFAULT_SMS.sale, {ism:'Ali', ...smsFx('summa', s.total), ...smsFx('tolandi', s.paid), ...smsFx('jami_qarz', L.debt)}); DB.settings.rate = 12850;
          return {total: s.total, saleRate: s.rate, som: fsom(s.total), paid: s.paid, debt: L.debt, debtSom: fsom(L.debt), pays, sms, smsNoRate, u: toUsd(1000000)};
        }''')
        # 69 × 4,90 = 338,10 $ = 4 344 585 so‘m ; 3 000 000 so‘m = 233,46 $ ; 1 000 000 = 77,82 $ ; qarz 338,10-233,46-77,82 = 26,82 $
        check('338,10 $ ≈ 4 344 585 so‘m', r['total'] == 338.1 and r['som'] == '4\u00a0344\u00a0585\u00a0so‘m', (r['total'], r['som']))
        check('sotuvda kurs saqlandi', r['saleRate'] == 12850, r['saleRate'])
        check('3 000 000 so‘m = 233,46 $', r['paid'] == 233.46, r['paid'])
        check('1 000 000 so‘m = 77,82 $', r['u'] == 77.82, r['u'])
        check('qarz qoldig‘i 26,82 $', r['debt'] == 26.82, r['debt'])
        check('to‘lovda so‘m va kurs yozildi', r['pays'][0][1:] == ['som', 3000000, 12850], r['pays'])
        check('SMS ikkala valyutada', '338,10 $ (4 344 585 so\'m)' in r['sms'] and '26,82 $ (344 637 so\'m)' in r['sms'], r['sms'])
        check('kurs yo‘q bo‘lsa SMS’da so‘m qavsi chiqmaydi', "so'm" not in r['smsNoRate'], r['smsNoRate'])
        print('== Boshqa qurilmadan tozalash (wipeAt)')
        r = pg.evaluate('''async () => {
          DB = freshDB(); await App.loadDemo(); const before = DB.sales.length;
          const at = Date.now() + 5;
          await new Promise(r => setTimeout(r, 20));
          DB.clients.push({id:'new1', name:'Yangi', phone:'', openingDebt:0, created: today(), cts: Date.now()});
          Sync.meta.wipeSeen = 0;
          const docs = [{id:'settings', data:{...DB.settings, demo:false, wipeAt: at, rate: 0, _s:{toMillis:()=>Date.now()}}}];
          Sync.meta.inited = false;
          Sync.applyRemote('meta', docs);
          return {before, sales: DB.sales.length, products: DB.products.length, clients: DB.clients.map(c=>c.id), demo: DB.settings.demo, rate: DB.settings.rate, saleNo: DB.settings.saleNo, seen: Sync.meta.wipeSeen === at};
        }''')
        check('namuna o‘chdi, keyin qo‘shilgan yozuv qoldi', r['before'] > 0 and r['sales'] == 0 and r['products'] == 0 and r['clients'] == ['new1'], r)
        check('kurs saqlanib qoldi, hisoblagich nolga tushdi', r['rate'] == 12850 and r['saleNo'] == 0 and r['demo'] is False and r['seen'], r)
        print('== Sahifalar (namuna ma’lumot bilan)')
        pg.evaluate('async () => { DB = freshDB(); await save(); }')
        pg.evaluate('App.loadDemo()'); pg.wait_for_timeout(900)
        pg.screenshot(path=f'{SHOTS}/02_home.png', full_page=True)
        n_err0 = len(errors)
        routes = ['#/clients', '#/debts', '#/suppliers', '#/products', '#/sales', '#/reports', '#/expenses', '#/settings', '#/more', '#/sale', '#/purchase']
        for i, h in enumerate(routes):
            pg.evaluate(f"location.hash='{h}'"); pg.wait_for_timeout(350)
            txt = pg.inner_text('#view')
            check(f'{h} ochildi', 'Sahifani ochishda xato' not in txt and len(txt) > 20, txt[:120])
            pg.screenshot(path=f'{SHOTS}/r{i:02d}_{h[2:] or "home"}.png', full_page=True)
        ids = pg.evaluate('() => ({c: DB.clients[1].id, s: DB.suppliers[0].id, p: DB.products[0].id, sale: DB.sales.find(s=>s.discount===0 && s.clientId).id, pur: DB.purchases[0].id})')
        for name, h in [('client', f"#/client/{ids['c']}"), ('supplier', f"#/supplier/{ids['s']}"), ('product', f"#/product/{ids['p']}"), ('receipt', f"#/sale/{ids['sale']}"), ('purview', f"#/purchase-view/{ids['pur']}")]:
            pg.evaluate(f"location.hash='{h}'"); pg.wait_for_timeout(350)
            txt = pg.inner_text('#view')
            check(f'{name} ochildi', 'Sahifani ochishda xato' not in txt and len(txt) > 20, txt[:120])
            pg.screenshot(path=f'{SHOTS}/d_{name}.png', full_page=True)

        print('== Sotuv oqimi (UI orqali)')
        pg.evaluate("location.hash='#/sale'"); pg.wait_for_timeout(300)
        pg.click('text=Mijoz tanlang'); pg.wait_for_timeout(350)
        pg.click('.sheet.show #clist .row >> nth=0'); pg.wait_for_timeout(350)
        pg.click('text=Mahsulot qo‘shish'); pg.wait_for_timeout(350)
        pg.click('.sheet.show #plist .row:has-text("S-8")'); pg.wait_for_timeout(450)
        pg.fill('.sheet.show [data-k="count"]', '12'); pg.fill('.sheet.show [data-k="len"]', '5'); pg.wait_for_timeout(150)
        pg.screenshot(path=f'{SHOTS}/f_qty.png')
        calc = pg.inner_text('.sheet.show #qc')
        check('jonli hisob: 12×5×1,15=69 m², 338,10 $', '69 m²' in calc and '338,10' in calc, calc)
        pg.click('.sheet.show [data-ok]'); pg.wait_for_timeout(400)
        pg.click('text=Hammasi nasiyaga'); pg.wait_for_timeout(200)
        pg.screenshot(path=f'{SHOTS}/f_sale.png', full_page=True)
        before = pg.evaluate('DB.sales.length')
        pg.click('text=Sotuvni saqlash'); pg.wait_for_timeout(900)
        after = pg.evaluate('DB.sales.length')
        check('sotuv saqlandi', after == before + 1, (before, after))
        pg.screenshot(path=f'{SHOTS}/f_receipt_sms.png')
        sms_href = pg.get_attribute('.sheet.show #smsgo', 'href') if pg.query_selector('.sheet.show #smsgo') else ''
        check('SMS havolasi sms: bilan', sms_href.startswith('sms:+998'), sms_href[:60])

        print('== Kurs va so‘mda to‘lov (UI)')
        pg.evaluate("location.hash='#/'"); pg.wait_for_timeout(300)
        pg.click('.rate-chip'); pg.wait_for_timeout(350)
        pg.fill('.sheet.show #rt', '12900'); pg.click('.sheet.show [data-ok]'); pg.wait_for_timeout(500)
        check('kurs saqlandi 12 900', pg.evaluate('DB.settings.rate') == 12900, pg.evaluate('DB.settings.rate'))
        pg.screenshot(path=f'{SHOTS}/k_home_rate.png')
        pg.evaluate("location.hash='#/sale'"); pg.wait_for_timeout(300)
        pg.click('text=Mijoz tanlang'); pg.wait_for_timeout(350)
        pg.click('.sheet.show #clist .row >> nth=0'); pg.wait_for_timeout(350)
        pg.click('text=Mahsulot qo‘shish'); pg.wait_for_timeout(350)
        pg.click('.sheet.show #plist .row:has-text("S-8")'); pg.wait_for_timeout(450)
        pg.fill('.sheet.show [data-k="count"]', '10'); pg.fill('.sheet.show [data-k="len"]', '4'); pg.wait_for_timeout(150)
        pg.click('.sheet.show [data-ok]'); pg.wait_for_timeout(400)
        pg.click('.cur-t[data-for="paidInp"]'); pg.wait_for_timeout(200)
        auto = pg.input_value('#paidInp')
        check('to‘liq summa so‘mda avtomatik: 46×4,90=225,40$ → 2 907 660', auto.replace(' ', '') == '2907660', auto)
        pg.fill('#paidInp', '2 000 000'); pg.wait_for_timeout(200)
        pg.screenshot(path=f'{SHOTS}/k_sale_som.png', full_page=True)
        before = pg.evaluate('DB.sales.length')
        pg.click('text=Sotuvni saqlash'); pg.wait_for_timeout(900)
        r = pg.evaluate('(() => { const s = DB.sales[DB.sales.length-1]; const p = DB.payments.find(x => x.saleId === s.id); return {n: DB.sales.length, total: s.total, paid: s.paid, rate: s.rate, p: p && [p.amount, p.cur, p.som, p.rate]}; })()')
        check('so‘mda to‘langan sotuv: 2 000 000 / 12 900 = 155,04 $', r['n'] == before + 1 and r['paid'] == 155.04 and r['p'] == [155.04, 'som', 2000000, 12900], r)
        pg.screenshot(path=f'{SHOTS}/k_receipt.png', full_page=True)
        print('== Saqlanish (qayta ochish)')
        cnt = pg.evaluate('DB.sales.length')
        pg.reload(); pg.wait_for_timeout(900)
        check('qayta ochilganda ma’lumot joyida', pg.evaluate('DB.sales.length') == cnt)

        print('== PIN')
        pg.evaluate("async () => { DB.settings.pinHash = await hashPin('2580'); DB.settings.pinLen = 4; await save(); }")
        pg.reload(); pg.wait_for_timeout(700)
        check('lock ekrani', pg.query_selector('.lock') is not None)
        pg.screenshot(path=f'{SHOTS}/g_lock.png')
        for k in '1111': pg.click(f'.lock [data-k="{k}"]')
        pg.wait_for_timeout(300); check('noto‘g‘ri PIN qabul qilinmadi', pg.query_selector('.lock') is not None)
        for k in '2580': pg.click(f'.lock [data-k="{k}"]')
        pg.wait_for_timeout(300); check('to‘g‘ri PIN ochdi', pg.query_selector('.lock') is None)

        print('== Oflayn')
        pg.wait_for_timeout(1500)
        ctx.set_offline(True)
        pg.reload(); pg.wait_for_timeout(1200)
        check('internetsiz ochildi (service worker)', pg.query_selector('.tabbar') is not None)
        ctx.set_offline(False)

        print('== Desktop')
        pg2 = b.new_page(viewport={'width': 1280, 'height': 860})
        pg2.goto('http://localhost:8765/index.html?test=1#/reports'); pg2.wait_for_timeout(900)
        if pg2.query_selector('.lock'):
            for k in '2580': pg2.click(f'.lock [data-k="{k}"]')
            pg2.wait_for_timeout(300)
        pg2.screenshot(path=f'{SHOTS}/z_desktop_reports.png')
        b.close()
finally:
    srv.terminate()

print('\nConsole xatolar:', errors or 'yo‘q')
print('NATIJA:', 'HAMMASI OK' if not fails and not errors else f'{len(fails)} ta xato')
