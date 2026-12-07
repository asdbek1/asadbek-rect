REAL SURVIVAL WORLD — ishga tushirish

1) ZIPni oching.
2) Kompyuterda Node.js LTS o‘rnatilgan bo‘lsin.
3) VS Code'da shu papkani oching.
4) Terminalda:
   npm install
5) Admin parolini o‘rnating (PowerShell):
   $env:ADMIN_PASSWORD="OzingizningKuchliParolingiz"
   $env:SESSION_SECRET="uzun-maxfiy-kalit"
   npm start
6) Brauzer: http://localhost:3000

Admin panel:
- O‘yinda ⚙ Admin tugmasini bosing.
- Terminalda o‘rnatgan ADMIN_PASSWORD ni kiriting.
- Standart ishlab turuvchi parol: ChangeThisAdminPassword!
  Uni albatta o‘zgartiring. Internetga chiqarishda standart paroldan foydalanmang.

Multiplayer:
- Bir serverga ulangan o‘yinchilar real vaqt chat va joylashuv almashadi.
- Internet orqali ulash uchun Node.js hosting/VPSga deploy qiling.
- Lokal tarmoqda boshqa qurilma server kompyuterining LAN IP manzili va 3000-portiga ulanadi.
- Bu prototipte player-to-player movement/chat, shared shelters, account and economy persistence are included.
  Multiplayer state sync and production deployment hardening still need further testing.

O‘yindagi hozirgi imkoniyatlar:
- Three.js 3D dunyo, o‘yinchi modeli va animatsiyaga yaqin harakat
- O‘rmon, tosh, buta, daryo
- Resurs yig‘ish, boshpana qurish
- Login/ro‘yxatdan o‘tish
- Serverda saqlanadigan coin/inventar/xaridlar
- Magazin, chat, multiplayer joylashuv
- Admin: online statistikasi, kick, ban, coin qo‘shish, narx va e’lon

Cheklovlar:
Bu ishlaydigan kengaytiriladigan boshlang‘ich o‘yin loyihasi; AAA darajadagi fotorealistik inson modeli emas.
Hozirgi inson modeli Three.js geometrik qismlaridan tuzilgan. Fotorealistik tana va yuz uchun litsenziyali GLB/GLTF character model,
skelet rig va motion-capture animatsiyalarini alohida qo‘shish kerak.
Admin autentifikatsiyasi session va parol bilan; ommaviy production serverga chiqarishdan oldin HTTPS,
rate limiting, persistent session store, input validation, moderation va backup qo‘shing.
JSON fayl kichik prototip uchun; katta multiplayer server uchun PostgreSQL kabi ma’lumotlar bazasiga o‘ting.
