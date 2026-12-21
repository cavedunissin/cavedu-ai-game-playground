# AGY 接手任務：AI Game Asset Studio v0.3 → v1.0

## 目標與交付

在既有 CAVEDU Maker Playground（https://cavedunissin.github.io/cavedu-maker-playground/）新增一個可獨立執行的 AI Game Asset Studio。以本包中的 `ai-game-asset-studio.html` 為工作起點，先檢查 repo 現行結構、導覽及樣式，再決定拆模組方式，不覆寫其他 Lab。保留正體中文 UI、免安裝、可用 GitHub Pages 的設計。先完成可測試的 v0.3，不要直接把未測試功能標成完成或自動部署。

## P0：可用性與工程化（先完成）

1. 新增 Maker Playground 首頁卡片、返回首頁連結、技術說明及教學流程。實際測試 Chrome、Firefox、Safari 與 390px 行動版。
2. 拆分 `design`、`rig`、`animation`、`playtest`、`export` 模組；清楚管理 source/rig/clip 狀態、dirty flag、undo/redo。保留單頁靜態部署，不要求後端。
3. 加入素材庫與專案版本遷移。區分設計草稿、當前 rig、未提交 keyframe；切換或匯出時明確提示。加入錯誤提示、空白圖檢查、無可見部件檢查、專案 JSON schema 驗證。
4. 改善拆圖：部件選取、手動畫 mask、橡皮擦、部件 PNG 替換、遮擋順序、頂點權重可視化與局部權重修正。先讓使用者有能力修正 AI 結果。
5. 動畫時間軸：多 clip、新增／命名／刪除、長度、FPS、每骨骼軌道、keyframe 拖曳、loop、插值 easing、IK 手腳末端控制。測試自訂 clip 經 JSON / spritesheet 還原與 export 一致。
6. QA：以提供的 demo-project.json 為固定 fixture；另外測試透明插圖、白底插圖、非全身圖、大尺寸及錯誤檔案。檢查匯出每幀 alpha、網格權重和約等於 1、三角索引有效、圖集無越界、ZIP 可解壓縮。

## P1：真正 AI 能力（不能以幾何法冒充）

- Pose provider：保留 MediaPipe + 手動校正，新增信心分數、模型載入狀態與 failure fallback。建立統一非同步 provider 介面。
- Semantic part segmentation：評估 SAM 系列或其他可瀏覽器執行的模型，先以點/框提示分割部件，再支援自動分割。明確記錄下載大小、GPU/CPU 需求、授權及推論速度。可選外部推論，不能將 API 金鑰嵌入 GitHub Pages。
- Occlusion/inpainting：以可編輯 mask 補齊被遮擋部位，原始圖與生成結果並排比較、使用者確認後才替換。允許離線手繪／替換 PNG fallback。
- Text-to-motion：先把自然語言轉換為受限的骨架 keyframe JSON，驗證 joint limits、數值範圍、時長；可從模板開始，不宣稱已連線 LLM。再加入外部服務 adapter。
- Character generator：維持程序角色與外部 AI 圖匯入，另設實際生成模型選項；需要網路/金鑰時清楚標示並由使用者授權。

## P2：遊戲資產工作室

加入非人形 rigs（四足/機甲），角色附件與武器、物件與 tilemap、可切換平台關卡、簡易 hitbox/hurtbox、動畫事件、sprite sheet packing 自訂、Godot/Unity/Phaser sample。先用公開可測試的 runtime 驗證，再承諾 Spine 格式相容；避免將實驗性輸出寫成正式支援。

## v0.3 驗收

- 三個既有工作區及匯出全部保留；無 console error，手機可操作。
- 至少三張不同來源角色圖能完成匯入→定位→修正→動畫→playtest→匯出。
- 可自訂至少兩組動畫，重新開啟專案後關節、可見性、動畫資料相同。
- Sprite sheet 可在 Phaser 範例真實載入及播放（提供測試證據）；Unity/Spine 未實測則維持 experimental 標記。
- 提供架構圖、測試報告、模型/依賴授權清單、變更摘要、已知限制。開 PR 或交付本機修改檔讓使用者審閱，不擅自發佈。

## 教學定位（建議 90 分鐘）

15 min 角色設計與 AI 立繪；20 min 關節定位、拆圖與遮擋；20 min FK/LBS 與 keyframe；20 min 遊戲狀態與碰撞；15 min sprite sheet 匯出與小組成果展示。學習目標：能解釋骨架、權重、插值、狀態機，並產出可交付遊戲引擎的 2D 角色資產。

## 現有程式的主要入口

`buildRig()` 最近骨骼分割與 mesh；`motion()` / `customMotion()` 動作；`transforms()` / `deform()` FK+LBS；`drawParts()` 渲染；`spriteSheet()` 烘焙；`projectData()` / `openProject()` 專案；`bakeGame()` / `tickGame()` 測試場；`exportAssets()` ZIP。先閱讀原始碼再重構。
