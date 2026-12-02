# Kealee2 — คู่มือสำหรับ Claude Code

Idle RPG มือถือแนวตั้ง · โลก KEALEE · ลิงก์ https://kcalpets-web.github.io/kealee2/ (GitHub Pages จาก main)
repo แยกจาก `kcalpets-web/KcalPets` (Luthonia · เป็นสุข · KEALEE เดิมอยู่ที่นั่น · เนื้อเรื่อง/ตัวละครอ้างอิงจาก `newgame/docs/SPEC.md`, `newgame/src/quests.js` ใน repo นั้น)
แผนและคำตัดสินของผู้ออกแบบ: `docs/PLAN.md` (อ่านก่อนเริ่มงาน)

## กฎ
- ตอบภาษาไทย สั้น อ่านบนมือถือ · งานภาพส่งภาพให้ดูก่อนขึ้นเกม
- ไม่มีปุ่มเงินจริง · ห้ามมีอีเมลผู้ออกแบบในไฟล์ · เซฟอยู่บนเครื่องผู้เล่น (`kealee2_save_v1`)
- ทำงานใน branch `dev` · ขึ้น `main` (= เว็บจริง) เมื่อผู้ออกแบบบอก "ขึ้นเว็บได้" เท่านั้น
- ภาพ: low-poly เหลี่ยมเรียบ สีเป็นก้อน · สัตว์/คน/มอนสเตอร์ **สมจริงแบบมินิมอล** (ไม่ใช่ตัวการ์ตูนหัวโต)

## โครงสร้าง (ES modules ไม่มีขั้น build)
```
index.html          หน้าเกม + CSS
sw.js               ออฟไลน์ของ idle/ เอง (scope ./) · เปลี่ยน VERSION ทุกครั้งที่ปล่อย
lib/three.module.min.js
src/data.js         ตัวเลขทั้งหมด (VER · ด่าน · อัปเกรด · น้อง · เควส)
src/state.js        เซฟ/โหลด · stats() · offline()      (ไม่มี three → ใช้ใน node ได้)
src/battle.js       ตรรกะการต่อสู้ tick() · จับน้อง · บอส (ไม่มี three)
src/world.js        ฉากเกาะวาเนยา · ฉากกลางคืนหน้าเริ่ม
src/main.js         ฉาก 3D · HUD · แผงล่าง · ป๊อปอัป · หน้าสร้างตัว · บูต
src/art/            hero.js (คน) · beasts.js (น้อง) · monsters.js (มอนสเตอร์)
tools/sim.js        จำลองผู้เล่น → เวลาผ่านแต่ละบอส: node tools/sim.js 5
tools/test/smoke.cjs  เล่นจริงในเบราว์เซอร์ + ภาพหน้าจอ
tools/art/          ห้องทำภาพตัวอย่าง (mock.html · pets/hero/monsters/create.html · shot.cjs)
```
- HUD สร้างครั้งเดียว (`hudInit`) แล้วอัปเดตค่า — อย่าเขียน innerHTML ใหม่ทุกเฟรม (ปุ่มจะแตะไม่ติด)
- hook ทดสอบ: `window.__k2` (S, B, startGame, away(วินาที))

## ทดสอบก่อน commit
```bash
node tools/sim.js 5                                   # บาลานซ์ (เป้า: บอส 1-10 ~4 ชม. เล่นจริง)
NODE_PATH=$(npm root -g) node tools/test/smoke.cjs /tmp/k2   # ต้องจบด้วย ✅ ผ่าน
grep -rlE "[a-z0-9._-]+@[a-z0-9-]+\.[a-z]{2,}" src index.html && echo "มีอีเมล!"   # ต้องไม่มีผล
```
