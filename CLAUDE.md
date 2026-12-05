# KEALEE FARM — คู่มือสำหรับ Claude Code

repo: `kcalpets-web/kealeefarm` (เดิมชื่อ kealee2 · เปลี่ยนชื่อ 3 ธ.ค. 2569)

เกมฟาร์ม + สัตว์เลี้ยง + ด่าน ⭐ (แต่ละด่าน = แผนที่ไม่รู้จบ สุ่มใหม่ · 3 เควส = 3 ดาว · สำรวจ 2 นาทีแล้วหัวหน้าโผล่ · สู้ turn-based 1 ต่อ 1 จำกัดเวลา 2 นาที) · มือถือแนวตั้ง · ลิงก์ https://kcalpets-web.github.io/kealeefarm/ (GitHub Pages จาก main)
แผน: `docs/PLAN-v1.md` (อ่านก่อนเริ่มงาน) · เรื่องเก่า (idle / KEALEE) ใน `docs/PLAN.md` ใช้อ้างอิงเท่านั้น · ไม่มีเนื้อเรื่อง · 🏝️ เกาะผจญภัย (docs/PLAN-island.md): ปุ่มผจญภัยพาเข้าเกาะ 1

## กฎ
- ตอบภาษาไทย สั้น อ่านบนมือถือ · งานภาพส่งภาพให้ดูก่อนขึ้นเกม
- Firestore rule ที่ต้องมี: `match /kealeefarm/{uid} { allow read, write: if request.auth != null && request.auth.uid == uid; }` · บัญชีเก็บแค่ชื่อ รูป uid
- ไม่มีปุ่มเงินจริง · ห้ามมีอีเมลผู้ออกแบบในไฟล์ · เซฟอยู่บนเครื่องผู้เล่น (`kealeefarm_save_v1`)
- ทำงานใน branch `dev` · ขึ้น `main` (= เว็บจริง) เมื่อผู้ออกแบบบอก "ขึ้นเว็บได้" เท่านั้น
- ภาพ: แบบ ข. (3D + เส้นขอบเข้ม + สีเรียบ toon + เอฟเฟกต์) · low-poly ตัดแปะจากชุดรูปทรง + ชิ้นส่วนสำเร็จรูป (`src/art/kit.js`) · ตัวละครเล็กลง 20% (SZ=.8) · โลกเป็นตารางช่อง (1 ช่อง = 1 หน่วย)

## โครงสร้าง (ES modules ไม่มีขั้น build)
```
index.html            หน้าเกม + CSS
sw.js                 ออฟไลน์ (scope ./) · เปลี่ยน VERSION ทุกครั้งที่ปล่อย
src/data/farm.js      ตัวเลขฟาร์ม (VER · ผัก · สิ่งก่อสร้าง · สิ่งกีดขวาง · เควส · ขนาดฟาร์ม)
src/core/save.js      เซฟ/โหลด (แยกตามผู้เล่น: Guest / g_<uid>)
src/core/cloud.js     เข้าสู่ระบบ Google + เซฟคลาวด์ (Firebase hello-54c01 ร่วมกับเป็นสุข · เอกสาร kealeefarm/{uid})
src/farm/logic.js     ตรรกะฟาร์ม (ไม่มีภาพ): วาง/ย้าย/เก็บ · ปลูก/เก็บ/ขาย · ขยาย · หาทางเดิน · ที่เก็บ (STORES): 🏚️ ยุ้ง granary = ผัก · 🏭 โรงงานและคลัง shed = วัตถุดิบ · binOf/storedIn/capacity/space(s,b) · stash (เกิน = ขายเป็นเหรียญ) · harvest เต็ม = {full} · storeUpgrade · lastGran · migStores (โต๊ะช่าง → shed)
src/farm/view.js      ฉาก 3D ฟาร์ม · แตะเดิน · ลากเลื่อนฉาก · สองนิ้วซูม · โหมดสร้าง · เลือกแปลงขยาย
src/data/battle.js    ต่อสู้: ธาตุแพ้ทาง · ค่าพลังสัตว์ · สกิล 4 (คูลดาวน์ ไม่มี MP) · ศัตรู · ตัวคุมพื้นที่ · รางวัล
src/battle/logic.js   ตรรกะต่อสู้ 1 ต่อ 1 turn-based (ไม่มีภาพ): ลำดับตามความเร็ว · สกิล · เปลี่ยนตัว (🎒) · ล้มแล้วเลือกตัวต่อไป · AI/ออโต้ · หนี · เพดานเทิร์น (cap) · ไม่มีฟื้นเลือด
src/battle/view.js    ฉาก 3D ต่อสู้ (ข้างละตัว หันหน้าเข้าหากัน) · ป้าย HP · พุ่งตี · ตัวเลขดาเมจ · เปลี่ยนตัว
src/data/stages.js    ด่านย่อย ⭐ (อาณาจักร k1 ทุ่งต้นกล้า · k2 บึงริมน้ำ · k3 ป่าลึก (need = เปิดเมื่อผ่านด่าน) · อาณาจักรละ 10 ด่าน · ตัวคุม 3 6 9 · บอส 10 · ไม่มีแบบแปลน (ของปลดล็อกตามเลเวลผู้เล่น · lockOf) · เลขด่านรวม SL.gNum · หัวหน้า/ตัวคุม · เควสรอง · วัตถุดิบประจำด่าน · ตัวเลขแผนที่: เวลา เพดานเทิร์น ของที่เก็บได้)
src/stage/logic.js    ตรรกะด่าน (ไม่มีภาพ): เปิดทีละด่าน · บันทึกดาว · ย้ายเซฟเก่าจากโหมดสำรวจ
src/explore/logic.js  ตรรกะแผนที่ไม่รู้จบ (ไม่มีภาพ): รอบ · เควส · กระเป๋า · นาฬิกา · ผลจบ (ไม่ผ่าน = 10%)
src/explore/view.js   ฉาก 3D แผนที่ไม่รู้จบ: 🤖 ออโต้ทั้งด่าน (setAuto) · ก้อนแผนที่สุ่มจาก seed · แตะพื้น = เดินไปจุดนั้น (ไม่มีจอย) · แตะของ = เดินไปเอง · ค้างเก็บวัตถุดิบแบบฟาร์ม (แถบ → ตอ) · มอนสเตอร์/หัวหน้า · ลูกศร · เรดาร์
src/data/home.js      ในบ้าน: ขนาดห้อง · ราคาต่อเติม (📜 + เหรียญ/ไม้/หิน) · ของแต่งบ้าน
src/home/logic.js     ตรรกะในบ้าน: ห้อง · ต่อเติม (ติดขอบเท่านั้น) · ประตู · ของแต่ง ซื้อ/วาง/ย้าย/เก็บ · หาทาง
src/home/view.js      ฉาก 3D ในบ้าน · โหมดจัดบ้าน · เลือกช่องต่อเติม
src/art/home.js       โมเดลของแต่งบ้าน
src/art/icons.js      ไอคอนแบบ ข.: ชุด 1 เงิน/วัตถุดิบ · ชุด 2 ผัก · ชุด 4 เมนู/ปุ่ม · ชุด 5 หัวข้อ/แท็บ/ด่าน/ธาตุ (แทนอีโมจิทุกที่ · ICON_ALIAS ชี้อีโมจิไปภาพ b:/f:) · ชุด 3 สิ่งก่อสร้าง/ของแต่งบ้าน วาดจากโมเดลจริง (bic/fic บนการ์ด) · main.js วาดตอนเปิดเกม
src/art/creatures.js  PETS (= ภูต 60 ตัวตามลำดับ SPECIES) + มอนสเตอร์ (MOBS)
src/art/monsters.js   ภาพภูตจากฟาร์ม 60 ตัว (MON_ART ตามชื่อ) · ดูทั้งหมด tools/art/monsters60.html
src/data/pets.js      สายพันธุ์ 60 ตัว (ระดับติดตัวชนิด · ต่อท้ายเท่านั้น ห้ามสลับลำดับ) · ธาตุ · ขอบ/ดาว/เศษ · ไข่สุ่ม · อาหาร · ทีม · RAR.gem = 💎 ต่อเศษ
src/pets/logic.js     ตรรกะสัตว์ (ไม่มีภาพ): ตัวแรก · ไข่กาชา 💎 (openEgg · openEgg10 การันตี · pity) · ซ้ำ = เศษ · แลก · อัปดาว/เลื่อนขอบ · 💎 ซื้อเศษ (buyShard) · เพดานเลเวล · ทีม · ป้อนอาหาร · ย้ายเซฟเก่า
src/art/kit.js        ชุดรูปทรง + ชิ้นส่วนสำเร็จรูป + model() รวมเป็นก้อนเดียว · ลายแบบ ข.: สี toon + เส้นขอบเข้ม (setLineRes)
src/art/models.js     โมเดลทุกชิ้นในเกม (ชาวสวน บ้าน ผัก ...) + แคช · src/art/k3.js = อาณาจักร 3 + ของ Lv 21–30
src/art/rig.js        ชาวสวนแบบมีข้อต่อ (หัว แขน ขา) + ท่าเดินแบบ KEALEE (เร่ง/ผ่อน · ขาแกว่ง แขนสวน · เอน · เด้ง · หายใจ · ท่าทำงาน) · ใช้ในฟาร์ม ในบ้าน แผนที่ · ดูท่า tools/art/walk.html
src/pen/logic.js      🐾 คอกสัตว์ (ไม่มีภาพ): น้องทุกตัวอยู่ในคอก (รวมทีม · คอกแรกฟรี) · 10/15/20 ตัว (upgrade) · ประตู setGate (เปิด = เดินเล่นในฟาร์ม · แตะน้อง = ป้อน) · house/homeless · migrate (เซฟเก่า → คอกฟรี) · คอก = ที่พักน้องอย่างเดียว (ไม่มีรางอาหาร · อาหารค้างในรางเซฟเก่าคืนคลังใน clean)
                      คอกเต็ม = น้องใหม่เป็นเศษ (pets/logic room) · ผักดิบป้อนได้ (CROPS.exp = เมล็ด/2)
src/data/craft.js     🔨 สูตร (RECIPES · WB_Q · STATION: อาหาร = cook → 🏚️ ยุ้ง granary ในฟาร์ม หรือ 🍳 ครัวในบ้าน (FURN cook:1) ทำทันที CR.cook/maxCook · วัตถุดิบ = 🏭 โรงงานและคลัง shed ต่อคิว · MAT_LV 4) · src/craft/logic.js ตรรกะ: enqueue · ready · collect · cancelLast · recipesOf
src/art/kitchen.js    โมเดลยุ้ง (GRANARY_PARTS) + โรงงานและคลัง (SHED_PARTS) + ชุดครัวในบ้าน (KITCHEN_PARTS.home) + คอก 3 ขั้น/ประตู (penParts) · ดูภาพ tools/art/granary.html · kitchen.html
src/data/islands.js   🏝️ เกาะผจญภัย (docs/PLAN-island.md): ของผจญภัย ITEMS · แผนที่เกาะทำมือ (ทาง จุดด่าน อุปสรรค need/el/open ทางลัด · หีบ · rew ของรางวัลต่อด่าน · mobs จุดเกิดมอนสเตอร์) · เศษแผนที่ FRAG_AT · เลือดฟื้นในฟาร์ม HEAL_SEC
src/island/logic.js   ตรรกะเกาะ (ไม่มีภาพ): ตาราง grid · อุปสรรค check/use · เดิน reach/route/near/reachable · หมอก reveal/seen (hex) · grant ของ+เศษแผนที่ · islandOpen · เลือดค้าง s.hpf hp/setHp/healTick/teamDown · mobSpots (มอนสเตอร์เดินในทาง ไม่เซฟ) · ย้ายเซฟเก่า
src/island/view.js    ฉาก 3D เกาะ: พื้นตลิ่ง (heightfield) + ทางดินขอบเนียน · หมอก = shader ทุกวัสดุ (fogify · texture ตาราง) · แตะ = หาทาง/เดิน · แตะจุดด่าน/อุปสรรค/หีบ → hooks.onArrive · 👾 มอนสเตอร์เดินเล่น/วิ่งเข้าหา → hooks.onMob (main.js islMob) · แผนที่ drawMap
src/art/islands.js    ฉากเกาะ SCENES[kid] (ผนังทาง ภูเขา ลำธาร กำแพง → รวมเป็นก้อน) · โมเดลอุปสรรค OBS_ART (shut/open) · place() · main.js ส่วน 🏝️: islEnter/islLeave/islNodePop/islArrive/islBattleEnd/islHud (mode 'island')
tools/test/island.cjs เกาะในเบราว์เซอร์ (เข้า · เดิน · สู้ · ได้ของ · ใช้เปิดทาง · แผนที่ · แพ้กลับฟาร์ม · ฟื้นเลือด)
src/ach/logic.js      🏆 ความสำเร็จ (ACH · ready · claim → 💎)
src/main.js           (คนงาน: wkTick/wkJobs/wkDo · แตะของ: onObjTap/OBJ_BTN · ป้ายเวลาโรงงาน: tmrTick)
src/main.js           หน้าจอ · HUD · เมนู · ป๊อปอัป · วนลูป
tools/test/farm.mjs   ทดสอบตรรกะฟาร์ม: node tools/test/farm.mjs
tools/test/smoke.cjs  เล่นจริงในเบราว์เซอร์ + ภาพหน้าจอ
tools/test/cloud.cjs  ทดสอบเข้าสู่ระบบ/เซฟคลาวด์ด้วย Firebase จำลอง
tools/test/battle.cjs ด่านแผนที่ + ต่อสู้ในเบราว์เซอร์ (เดินเก็บ · ชนมอนสเตอร์ · 🎒 เปลี่ยนตัว · หัวหน้า · 🏁 สรุป · ตัวคุม/แบบแปลน · หมดเวลา 10% · แพ้) · tools/sim-stages.mjs จำลองสมดุลด่าน + เพดานเทิร์น
tools/test/stages.mjs ทดสอบตรรกะด่าน + แผนที่ (เควส · ดาว · นาฬิกา · 10% · เพดานเทิร์น)
tools/test/home.mjs   ทดสอบตรรกะในบ้าน · tools/test/home.cjs เล่นในบ้านจริงในเบราว์เซอร์
tools/test/tap.cjs    แตะของในแผนที่ด่าน = เดินไปเก็บ (เล่นเอง + ออโต้)
tools/test/pets.cjs   สัตว์ในเบราว์เซอร์ (แตะไข่ = เปิดเลย · ซ้ำ = เศษ · อัปดาว/ขอบ · แลก)
tools/test/worker.cjs 🧑‍🌾 ชาวสวนทำงานเอง (เก็บผัก · หญ้า/หิน/ตอ · ตัดไม้ · เดินเล่น) · แตะของ = ไอคอน (.omenu) · ปิดในตั้งค่า (S.noAuto) · เทสต์อื่นปิดคนงานหลัง #hOk
tools/test/layout.cjs ทุกหน้า × ขนาดจอ (มือถือแนวตั้ง/นอน · ไอแพด · คอม) ภาพหน้าจอ · SIZES=844x390,1366x800
tools/test/update.cjs ป๊อปอัปมีเวอร์ชันใหม่ (เทียบ VER ใน src/data/farm.js) + เซฟก่อนรีเฟรช
tools/art/            ห้องทำภาพตัวอย่าง (old/ = ของแนวเก่า)
```
- hook ทดสอบ: `window.__kf` (petsPop, penPop, bagPop, granaryPop, cookN, penLogic, wbPop, craftLogic, eggOpen, eggOpen10, achPop, ach, lvUp, ico, petLogic, S, ex, run, exploreLogic, bat, bv, bctx, onBump, battleLogic, openStages, closeStages, startStage, stageLogic, view, home, enterHome, leaveHome, homeLogic, logic, startGame, sync, save)
- ฟาร์ม ในบ้าน แผนที่ด่าน ต่อสู้ ใช้ canvas เดียวกัน (mode: game · home · explore · battle) · แต่ละ view มี `setActive()` ปิดการรับนิ้วตอนไม่ได้ใช้
- ระวัง: คอมเมนต์ `//` กลางบรรทัดกลืนโค้ดที่ตามมา (เคยทำให้ลากฉากพัง) · ใช้ `/* */` ถ้าต้องมีโค้ดต่อท้าย

## ทดสอบก่อน commit
```bash
node tools/test/farm.mjs && node tools/test/pets.mjs && node tools/test/home.mjs && node tools/test/stages.mjs && node tools/test/pen.mjs && node tools/test/craft.mjs && node tools/test/island.mjs
NODE_PATH=$(npm root -g) node tools/test/smoke.cjs /tmp/kf     # ต้องจบด้วย ✅ ผ่าน
NODE_PATH=$(npm root -g) node tools/test/cloud.cjs /tmp/kfc    # เข้าสู่ระบบ/คลาวด์
NODE_PATH=$(npm root -g) node tools/test/update.cjs /tmp/kfu   # ป๊อปอัปอัปเดต
NODE_PATH=$(npm root -g) node tools/test/home.cjs /tmp/kfh     # ในบ้าน
NODE_PATH=$(npm root -g) node tools/test/battle.cjs /tmp/kfb   # ต่อสู้
NODE_PATH=$(npm root -g) node tools/test/pets.cjs /tmp/kfp     # สัตว์เลี้ยง
NODE_PATH=$(npm root -g) node tools/test/pen.cjs /tmp/kfpen    # คอกสัตว์
NODE_PATH=$(npm root -g) node tools/test/craft.cjs /tmp/kfcr    # โต๊ะช่าง
NODE_PATH=$(npm root -g) node tools/test/worker.cjs /tmp/kfwk   # คนงาน + แตะของ = ไอคอน
NODE_PATH=$(npm root -g) node tools/test/layout.cjs /tmp/kflay  # ทุกจอ (ดูภาพ)
grep -rlE "[a-z0-9._-]+@[a-z0-9-]+\.[a-z]{2,}" src index.html && echo "มีอีเมล!"   # ต้องไม่มีผล
```
