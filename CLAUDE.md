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
src/farm/view.js      ฉาก 3D ฟาร์ม · แตะเดิน · ลากเลื่อนฉาก · สองนิ้วซูม · โหมดสร้าง · เลือกแปลงขยาย
src/data/adv.js       อาณาจักร · พื้นที่ · จุดทรัพยากร · ความจุกระเป๋า
src/adv/logic.js      ตรรกะผจญภัย (ไม่มีภาพ): สร้างแผนที่จาก seed · เก็บของ · เกิดใหม่ · กระเป๋า · หาทาง
src/adv/view.js       ฉาก 3D ผจญภัย · มอนสเตอร์/สัตว์ป่าเดินเล่น
src/data/battle.js    ต่อสู้: ธาตุแพ้ทาง · ค่าพลังสัตว์ · สกิล 4 · ศัตรู · ตัวคุมพื้นที่ · รางวัล
src/battle/logic.js   ตรรกะต่อสู้ 1 ต่อ 1 turn-based (ไม่มีภาพ): ลำดับตามความเร็ว · สกิล · เปลี่ยนตัว (🎒) · ล้มแล้วเลือกตัวต่อไป · AI/ออโต้ · หนี · ไม่มีฟื้นเลือด
src/battle/view.js    ฉาก 3D ต่อสู้ (ข้างละตัว หันหน้าเข้าหากัน) · ป้าย HP · พุ่งตี · ตัวเลขดาเมจ · เปลี่ยนตัว
src/data/stages.js    ด่านย่อย ⭐ (อาณาจักรละ 15 ด่าน · ศัตรู · ตัวคุม · เกณฑ์ดาว)
src/stage/logic.js    ตรรกะด่าน (ไม่มีภาพ): เปิดทีละด่าน · ให้ดาว · ผ่านตัวคุม = เปิดพื้นที่สำรวจ
src/data/home.js      ในบ้าน: ขนาดห้อง · ราคาต่อเติม (📜 + เหรียญ/ไม้/หิน) · ของแต่งบ้าน
src/home/logic.js     ตรรกะในบ้าน: ห้อง · ต่อเติม (ติดขอบเท่านั้น) · ประตู · ของแต่ง ซื้อ/วาง/ย้าย/เก็บ · หาทาง
src/home/view.js      ฉาก 3D ในบ้าน · โหมดจัดบ้าน · เลือกช่องต่อเติม
src/art/home.js       โมเดลของแต่งบ้าน
src/art/creatures.js  สัตว์แฟนตาซี 6 ตัว (PETS) + มอนสเตอร์ (MOBS)
src/data/pets.js      สายพันธุ์ · ธาตุ · ระดับ · ไข่ (ระดับตายตัว) · อาหาร · ทีม
src/pets/logic.js     ตรรกะสัตว์ (ไม่มีภาพ): ตัวแรก · ซื้อไข่/อาหาร · ฟัก · ทีม · ป้อนอาหาร
src/art/kit.js        ชุดรูปทรง + ชิ้นส่วนสำเร็จรูป + model() รวมเป็นก้อนเดียว
src/art/models.js     โมเดลทุกชิ้นในเกม (ชาวสวน บ้าน ผัก ...) + แคช
src/main.js           หน้าจอ · HUD · เมนู · ป๊อปอัป · วนลูป
tools/test/farm.mjs   ทดสอบตรรกะฟาร์ม: node tools/test/farm.mjs
tools/test/adv.mjs    ทดสอบตรรกะผจญภัย (ทุกพื้นที่เดินถึงทุกจุด)
tools/test/adv.cjs    เล่นผจญภัยจริงในเบราว์เซอร์
tools/test/smoke.cjs  เล่นจริงในเบราว์เซอร์ + ภาพหน้าจอ
tools/test/cloud.cjs  ทดสอบเข้าสู่ระบบ/เซฟคลาวด์ด้วย Firebase จำลอง
tools/test/battle.cjs ต่อสู้ในเบราว์เซอร์ (ชนะ · 🎒 เปลี่ยนตัว · ล้มแล้วเลือกตัว · ด่าน ⭐ · ตัวคุม/แบบแปลน · แพ้) · tools/sim-stages.mjs จำลองสมดุลด่าน
tools/test/stages.mjs ทดสอบตรรกะด่าน
tools/test/home.mjs   ทดสอบตรรกะในบ้าน · tools/test/home.cjs เล่นในบ้านจริงในเบราว์เซอร์
tools/test/update.cjs ป๊อปอัปมีเวอร์ชันใหม่ (เทียบ VER ใน src/data/farm.js) + เซฟก่อนรีเฟรช
tools/art/            ห้องทำภาพตัวอย่าง (old/ = ของแนวเก่า)
```
- hook ทดสอบ: `window.__kf` (S, bat, bv, bctx, onBump, battleLogic, openStages, closeStages, startStage, stageLogic, view, home, enterHome, leaveHome, homeLogic, logic, adv, advLogic, enterArea, leaveArea, startGame, sync, save)
- ฟาร์มกับผจญภัยใช้ canvas เดียวกัน · แต่ละ view มี `setActive()` ปิดการรับนิ้วตอนไม่ได้ใช้
- ระวัง: คอมเมนต์ `//` กลางบรรทัดกลืนโค้ดที่ตามมา (เคยทำให้ลากฉากพัง) · ใช้ `/* */` ถ้าต้องมีโค้ดต่อท้าย

## ทดสอบก่อน commit
```bash
node tools/test/farm.mjs && node tools/test/adv.mjs && node tools/test/pets.mjs && node tools/test/home.mjs && node tools/test/stages.mjs
NODE_PATH=$(npm root -g) node tools/test/adv.cjs /tmp/kfa     # ผจญภัยในเบราว์เซอร์
NODE_PATH=$(npm root -g) node tools/test/smoke.cjs /tmp/kf     # ต้องจบด้วย ✅ ผ่าน
NODE_PATH=$(npm root -g) node tools/test/cloud.cjs /tmp/kfc    # เข้าสู่ระบบ/คลาวด์
NODE_PATH=$(npm root -g) node tools/test/update.cjs /tmp/kfu   # ป๊อปอัปอัปเดต
NODE_PATH=$(npm root -g) node tools/test/home.cjs /tmp/kfh     # ในบ้าน
NODE_PATH=$(npm root -g) node tools/test/battle.cjs /tmp/kfb   # ต่อสู้
grep -rlE "[a-z0-9._-]+@[a-z0-9-]+\.[a-z]{2,}" src index.html && echo "มีอีเมล!"   # ต้องไม่มีผล
```
