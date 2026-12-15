# Tunika Hisob

Tunika va profil savdosi uchun hisob-kitob ilovasi: mahsulot zavoddan olinadi, ustiga foyda qo‘yilib mijozga sotiladi.

## Nimalar bor
- **Mahsulot va ombor**: kv. metr, metr va dona birliklari. Pochkada necha metr ekanini kiritasiz, list uchun foydali eni (masalan S-8: 1,15 m). RAL rangi, qalinligi, kam qolganda ogohlantirish.
- **Sotuv**: “List × uzunlik”, “Pochka”, “Dona × uzunlik” yoki to‘g‘ridan-to‘g‘ri m²/metr kiritiladi, ilova hammasini o‘zi hisoblaydi. Hamma narxlar AQSh dollarida (sentgacha aniq, kichik narxlar 4 xonagacha: 0,025 $). Narx, tannarx va foyda sotuv paytida ko‘rinib turadi. Chegirma, qisman to‘lov, nasiya muddati.
- **Mijozlar bazasi va nasiya**: har bir mijozning qarzi, eski qarzi, akt sverka (qoldiq bilan), muddati o‘tgan nasiyalar.
- **Zavoddan kirim va zavodga qarzlarim**: kirim, to‘lov, akt sverka. Tannarx o‘rtacha narx usulida hisoblanadi (sozlamalarda “oxirgi kirim narxi”ni tanlash ham mumkin).
- **Foyda**: bugungi foyda, oylik yalpi va sof foyda (xarajatlar ayirilgan), mahsulot va mijozlar kesimida.
- **Faqat dollar**: hamma savdo, to‘lov va xarajat faqat AQSh dollarida (so‘m va kurs yo‘q).
- **Oq / qora / avto rejim**: Sozlamalar → Ko‘rinish (yoki bosh sahifadagi oy/quyosh tugmasi). Avto — telefon sozlamasiga qarab. Hamma oynalar bitta dizaynda (binafsha + laym).
- **Dashboard**: bosh sahifa — jami savdo (hafta/oy/yil), tushum/foyda/xarajat ustunlari, 6 oylik savdo–chiqim grafigi, faollik vaqti xaritasi, oxirgi sotuvlar; animatsiyali.
- **SMS**: chek, qarz eslatmasi va to‘lov haqidagi xabarlar telefoningizning SMS ilovasida tayyor matn bilan ochiladi va **sizning raqamingizdan** yuboriladi.
- **Internetsiz ishlaydi**: ma’lumot telefonda saqlanadi, sayt telefonga ilova kabi o‘rnatiladi.
- **Server (Firebase)**: login va parol bilan kirsangiz, hamma ma’lumot serverga ham yoziladi. Telefon yo‘qolsa, yangi telefonda o‘sha login bilan kirasiz va hammasi qaytadi.
- **Kirish oynasi**: ilova ochilishidan oldin login (telefon raqam) va parol so‘raladi; bir marta kirgach internetsiz ham ochiladi.
- **Yangilanish**: yangi versiya chiqsa ilovada “Yangilash” tugmasi chiqadi; Sozlamalarda “Yangilanishni tekshirish”.
- PIN-kod, zaxira faylga saqlash yoki Telegramga yuborish, fayldan tiklash.

## Sayt manzili
**https://muhammadsodiq417-oss.github.io/tunika-hisob/**

## Telefonga o‘rnatish
1. Telefonda sayt manzilini Chrome’da oching.
2. Menyudan **“Bosh ekranga qo‘shish”** (yoki “Ilovani o‘rnatish”)ni tanlang.
3. Ilova bosh ekranda paydo bo‘ladi va internetsiz ham ochiladi.

## Server
Firebase loyihasi: **tunika-hisob** (Firestore, Yevropa eur3; Authentication: Email/Password). Sozlama `tools/firebase-config.json` da, yig‘ishda `src/sync.js` dagi `FB_CONFIG` ga qo‘yiladi. Firestore xavfsizlik qoidalari `firestore.rules` faylida: har kim faqat o‘z ma’lumotini ko‘radi.
Firebase’da **Authentication → Email/Password** yoqilgan bo‘lishi kerak. Login sifatida telefon raqami ishlatiladi.

## Yangilash (dasturchi uchun)
```
cd tools && cp fonts-package.json ../fontpkg/package.json && (cd ../fontpkg && npm i)
python3 tools/build.py tools/firebase-config.json   # dist/ ni yig‘adi
powershell -ExecutionPolicy Bypass -File tools/build.ps1   # Python bo‘lmasa: to‘g‘ridan-to‘g‘ri ildizga yig‘adi
python3 tools/test_app.py                      # hisob-kitob va sahifalar sinovi
```
`dist/` ichidagi fayllar repo ildiziga ko‘chiriladi va GitHub Pages 1 daqiqada yangilanadi.
