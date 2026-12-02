# KEALEE FARM — คู่มือสำหรับ Claude Code

repo: `kcalpets-web/kealeefarm` (เดิมชื่อ kealee2 · เปลี่ยนชื่อ 3 ธ.ค. 2569)

เกมฟาร์ม + จับสัตว์ + ผจญภัย (turn-based) · มือถือแนวตั้ง · ลิงก์ https://kcalpets-web.github.io/kealeefarm/ (GitHub Pages จาก main)
แผน: `docs/PLAN-v1.md` (อ่านก่อนเริ่มงาน) · เรื่องเก่า (idle / KEALEE) ใน `docs/PLAN.md` ใช้อ้างอิงเท่านั้น · ไม่มีเนื้อเรื่อง

## กฎ
- ตอบภาษาไทย สั้น อ่านบนมือถือ · งานภาพส่งภาพให้ดูก่อนขึ้นเกม
- Firestore rule ที่ต้องมี: `match /kealeefarm/{uid} { allow read, write: if request.auth != null && request.auth.uid == uid; }` · บัญชีเก็บแค่ชื่อ รูป uid
- ไม่มีปุ่มเงินจริง · ห้ามมีอีเมลผู้ออกแบบในไฟล์ · เซฟอยู่บนเครื่องผู้เล่น (`kealeefarm_save_v1`)
- ทำงานใน branch `dev` · ขึ้น `main` (= เว็บจริง) เมื่อผู้ออกแบบบอก "ขึ้นเว็บได้" เท่านั้น
- ภาพ: low-poly ตัดแปะจากชุดรูปทรง + ชิ้นส่วนสำเร็จรูป (`src/art/kit.js`) · ตัวละครเล็กลง 20% (SZ=.8) · โลกเป็นตารางช่อง (1 ช่อง = 1 หน่วย)

## โครงสร้าง (ES modules ไม่มีขั้น build)
```
index.html            หน้าเกม + CSS
sw.js                 ออฟไลน์ (scope ./) · เปลี่ยน VERSION ทุกครั้งที่ปล่อย
src/data/farm.js      ตัวเลขฟาร์ม (VER · ผัก · สิ่งก่อสร้าง · สิ่งกีดขวาง · เควส · ขนาดฟาร์ม)
src/core/save.js      เซฟ/โหลด (แยกตามผู้เล่น: Guest / g_<uid>)
src/core/cloud.js     เข้าสู่ระบบ Google + เซฟคลาวด์ (Firebase hello-54c01 ร่วมกับเป็นสุข · เอกสาร kealeefarm/{uid})
src/farm/logic.js     ตรรกะฟาร์ม (ไม่มีภาพ): วาง/ย้าย/เก็บ · ปลูก/เก็บ/ขาย · ขยาย · หาทางเดิน
src/farm/view.js      ฉาก 3D ฟาร์ม · ลากนิ้วเดิน · แตะของ · โหมดสร้าง
src/art/kit.js        ชุดรูปทรง + ชิ้นส่วนสำเร็จรูป + model() รวมเป็นก้อนเดียว
src/art/models.js     โมเดลทุกชิ้นในเกม (ชาวสวน บ้าน ผัก ...) + แคช
src/main.js           หน้าจอ · HUD · เมนู · ป๊อปอัป · วนลูป
tools/test/farm.mjs   ทดสอบตรรกะ: node tools/test/farm.mjs
tools/test/smoke.cjs  เล่นจริงในเบราว์เซอร์ + ภาพหน้าจอ
tools/test/cloud.cjs  ทดสอบเข้าสู่ระบบ/เซฟคลาวด์ด้วย Firebase จำลอง
tools/art/            ห้องทำภาพตัวอย่าง (old/ = ของแนวเก่า)
```
- hook ทดสอบ: `window.__kf` (S, view, logic, startGame, sync, save)

## ทดสอบก่อน commit
```bash
node tools/test/farm.mjs
NODE_PATH=$(npm root -g) node tools/test/smoke.cjs /tmp/kf     # ต้องจบด้วย ✅ ผ่าน
NODE_PATH=$(npm root -g) node tools/test/cloud.cjs /tmp/kfc    # เข้าสู่ระบบ/คลาวด์
grep -rlE "[a-z0-9._-]+@[a-z0-9-]+\.[a-z]{2,}" src index.html && echo "มีอีเมล!"   # ต้องไม่มีผล
```
