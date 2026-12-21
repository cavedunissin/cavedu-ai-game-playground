# AGY 開發交接｜CAVEDU AI Game Development Lab

版本：v0.1 alpha（獨立第五 Playground 候選）
建議 repo：`cavedu-ai-game-playground`；預期部署網址（尚未建立）：`https://cavedunissin.github.io/cavedu-ai-game-playground/`

## 任務定位

維持 CAVEDU 四大既有 Playground 獨立，建立第五個主力 Lab。核心是 PBL：學生從角色、裝備、地圖到可執行遊戲。現有 v0.1 以免安裝、正體中文、local-first 為原則，12 個實驗均有操作，不是 coming soon 卡片。先閱讀 README、TEST-RESULTS、index.html、legacy/AGY-HANDOFF.md；不要重新做一份只有 UI 的網站。

## 現有架構

`index.html`：`labs` metadata → `setLab(n)` 清理先前 animation/攝影機/音訊 → 對應 lab renderer；共享 `state` (v:1) → localStorage / JSON；`runGame(canvas,project,notify)` 為遊戲迴圈，`exportGame()` 序列化同一個 runtime 及 state 產生獨立 HTML。`asset-studio.html` 是舊工具獨立 schema，尚無 adapter。

資料契約（v:1）：`pixels[256]` 十六進位色碼或空字串；`image` PNG data URL；`rig[5]` 角度；`frames[{t,a[5]}]`；`equipment`、`shield`；`seed`；`maps[2][240]` 20×12 row-major，tile 0 空 1 地形 2 星晶 3 傳送 4 陷阱；`gravity/jump/speed`；`npc`；`vfx`；`audio`；`mesh`；`quest/name`。新增 schema 版本時必須 migration，保留 demo-project.json 相容性。資料未含 API key。

## P0 — v0.2 可維護性與可靠性（第一優先）

1. 拆分 ES modules：core/state.js、core/assets.js、core/router.js、labs/01..12.js、runtime/game.js。保留 no-build 靜態部署；若新增依賴請記錄版本及授權。不能讓 CDN 失效時整站不能用。
2. 建立統一資產 registry（stable ID、schemaVersion、來源、授權、類型、blob、preview、尺寸、依賴）；IndexedDB 儲存圖像/音訊，localStorage 只放小型設定。匯出 ZIP manifest，匯入資料做完整 schema 驗證、大小限制、數值 clamp、錯誤訊息與不可信資料處理。
3. 接上 legacy Asset Studio：可由 Lab 01 傳立繪至 Rigging；由進階骨架輸出 atlas、rig/mesh、motion，返回 Lab 03/12。舊 JSON 以 adapter 轉換，禁止直接將兩種 schema 混寫。驗收：同一角色從匯入、編輯、Rigging 到遊戲使用，重載不遺失。
4. Composer：讓現有自訂 animation、VFX、WAV、裝備視覺真正進入 runtime；遊戲 NPC 任務狀態與 Lab 07 使用同一契約；3D 先可作場景 preview 或獨立 3D demo，別假裝已整合 2D。驗收：兩組不同動畫匯出後視覺不同；不同音效、粒子設定遊戲事件有可見或可聽差異。
5. 地圖工具加入 undo/redo、fill、spawn/portal constraints、關卡可達性（平台跳躍限制）、測試種子、勝利狀態、reset 完整計時器。攻擊改用可見 hitbox、投射物碰撞地形、固定步長 physics。驗收：預設與範例地圖實際通關，修改不合法地圖有明確警告。
6. UI：沿用現有深色工程風，改善手機觸控、多點操作、鍵盤可達性、可視化關節/權重、快捷鍵、ARIA、錯誤處理。實測 Safari/iOS、Chrome desktop/Android；畫布在 Retina 不模糊。增加教學模式/專家模式及每 Lab 技術原理、操作任務、限制、參考連結。

## P1 — v0.3 真正 AI 能力

先做 provider abstraction：`generateImage(prompt,options)`, `segment(image,prompts)`, `inpaint(image,mask)`, `estimatePose(image)`, `generateMotion(text,rig)`, `npcRespond(messages,tools)`, `generateMesh(textOrImage)`。每個 provider 顯示 local / remote / demo、模型 ID、耗時、錯誤、成本或資源需求。缺少模型時保留程序式模式，不冒充 AI。

- Lab 01：可選生圖 API 或本地服務；以透明背景、正面 pose、分離四肢的提示詞優化。不可將金鑰寫入 GitHub Pages。
- Lab 02：SAM 類分割、遮罩筆刷、生成式遮擋補圖、IK、權重編輯、多骨架模板；與 legacy 工具合併。權重和 UV 必須可測試，Spine 匯出需用實際 runtime 測試，尊重其授權。
- Lab 03：文字到受約束的關節關鍵影格 JSON；驗證角度、時間、骨骼名稱、可重播性；建立 idle/walk/run/jump/attack state machine。
- Lab 04/05：文字到裝備屬性與 sprite/tiles，地圖生成結果可修改且檢查可玩性。
- Lab 07：LLM NPC + 記憶、工具、任務狀態與結構化輸出；遊戲狀態為 truth source，模型不可任意宣告通關。不要把 prompt injection 當遊戲指令執行。
- Lab 08/09：文字到粒子配置、選用音效生成，保留程序式合成。匯出 atlas/音效與 manifest。
- Lab 10：GLB 匯入、Three.js 3D viewer、材質/碰撞 proxy；選用 Text-to-3D/Photo-to-3D 服務；使用 glTF validator 與 Blender/Godot 檢驗。
- Lab 11：MediaPipe Pose / Hand 或 ONNX Runtime Web；顯示 confidence，低信心時停止或保持，處理鏡像、座標映射、平滑、骨架長度；本地攝影機隱私，不經同意不傳影像。
- Lab 12：可選 Phaser 遊戲 runtime、匯出完整 web game zip；實測 Phaser / Unity 互通，清楚標示版本與限制。Three.js/Rapier 可用於 3D extension，非 v0.1 已使用的技術。

## P2 — v0.4 / 課程與旗艦專案

原創 RPG「星界雙城」：光、闇世界各有城鎮與地城，任務、NPC、裝備、地圖與通關依賴跨世界切換。從現有平台遊戲逐步擴展俯視或第一人稱地城；不要複製商用遊戲素材。新增怪物、技能、對話樹、存檔、戰鬥、2D/3D 混合 demo。完成 90 分鐘及 6 小時教案、教師版評量、示例專案。另列 CAVEDU 官方連結及技術參考。

## 驗收與部署

- `python smoke-test.py` 原 16 項需通過；新增測試覆蓋新功能。測試報告要區分實際 browser / 模擬資料 / 人工測試 / 未測試。
- 每 Lab 至少一項可操作輸入、即時結果、可保存或匯出，以及教學原理。禁止假 API、預錄動畫冒充推論、假匯出按鈕。
- GitHub Pages 路徑必須使用相對 URL；部署後測試每頁、下載及 mobile viewport；保留本地離線模式。
- 本次未執行 GitHub 修改。建議 AGY 先建 branch、提交小型 commits、提供實際 preview、變更摘要與未完成清單，待 David 審閱再正式發布。
