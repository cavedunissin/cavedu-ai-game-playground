# CAVEDU AI Game Development Lab — v0.1 alpha

CAVEDU Playground 05 的獨立候選專案，面向 AI 遊戲開發與互動教學。**From AI-generated assets to playable games.** 本階段先完成可離線執行的真實程序式原型，而非宣稱已完成生成式模型。

## 執行

- 解壓縮整個資料夾，使用桌面瀏覽器開啟 `index.html`；如瀏覽器限制本機檔案，使用任意靜態 HTTP server。
- 不需安裝 Python、Node、Spine 或付費 API。Python 僅為開發者執行測試用。
- `asset-studio.html` 保留昨天的 v0.2 進階拆圖/蒙皮/動畫工具，與首頁放在同一層。其專案格式目前獨立，未自動同步。
- GitHub Pages：建議新建 `cavedu-ai-game-playground` repo，將本資料夾內容放於根目錄，Pages 設定從 main / root 部署。此交接包未建立 repo 或部署。
- 攝影機需要 HTTPS 或 localhost、使用者同意；進階 Asset Studio 的選用模型可能需要網路。

## 12 個實驗

| Lab | v0.1 可操作功能 | 匯出 |
|---|---|---|
| 01 Character | 16×16 像素編輯、3 模板、匯入立繪、外部生圖 prompt | PNG |
| 02 Rigging | 5 個控制關節、FK、骨架可視化；連結進階工具 | JSON |
| 03 Motion | 關鍵影格新增/覆寫/刪除、插值、兩個預設 | JSON |
| 04 Equipment | 3 武器及空手、護盾、攻防數值 | JSON |
| 05 World | 種子生成、20×12 雙地圖、5 種 tile、拖曳編輯 | JSON |
| 06 Physics | 速度、重力、跳躍、AABB 碰撞、投射物 | 共用專案 |
| 07 NPC | 關鍵字回應、狀態機、模擬任務與記憶 | 共用專案 |
| 08 VFX | 粒子發射器、顏色、重力、速度 | PNG、JSON |
| 09 Audio | 四種波形、頻率、衰減、Web Audio 播放 | PCM WAV |
| 10 3D | 三種程序式 mesh、旋轉、尺寸、材質 | GLB 2.0 |
| 11 Mocap | 手動目標映射；可選影格差分攝影機追蹤 | JSON |
| 12 Composer | 即時試玩、雙世界傳送、星晶、敵人、任務 | 獨立 HTML、專案 JSON |

## 90 分鐘教案

0–15 分：Lab 01/04 角色與裝備。15–35 分：Lab 02/03 骨架與關鍵影格。35–50 分：Lab 05/06 地圖和物理。50–65 分：Lab 07 NPC 與任務。65–80 分：Lab 08/09 特效和聲音（分組，另外展示 10/11）。80–90 分：Lab 12 試玩並匯出，互相測試。評量：能解釋程序式生成與模型生成的差異、展示至少一個自製資產與可玩遊戲。

## 檔案

- `index.html`：主站，12 Labs，HTML/CSS/JS 無建置依賴。
- `asset-studio.html`：前一版進階工具，獨立存檔。
- `legacy/`：原版完整交接資料、測試、示例資產。
- `examples/`：本版測試所生成的 PNG、JSON、GLB、WAV、獨立遊戲、截圖；demo 專案可載入。
- `AGY-HANDOFF.md`：下一階段工作分解與驗收條件。
- `TEST-RESULTS.md`：本次實測紀錄。
- `smoke-test.py`：Playwright 測試；`pip install playwright`，使用系統 Chromium 或 `playwright install chromium`，再 `python smoke-test.py`。測試會重新生成 examples 內的範例。

## 已知限制

非生成式 AI 工具；未串接 SAM、LLM、Text-to-3D 或人體姿態模型。Rigging 教學模型為幾何機甲，非對匯入圖片自動切割；原 Asset Studio 另有進階幾何拆圖。Composer 目前使用共用像素/立繪、裝備、地圖、重力速度及任務文字；自訂骨架動作、音效、VFX、3D 和 NPC 模擬記憶尚未成為 runtime 資產。雙世界是原創簡化平台冒險，不是《魔法門》重製。可編輯地圖不保證可通關，缺少關卡可達性檢查。攝影機實機、Safari、Unity/Phaser 匯入未驗證；GLB 僅測試容器格式與 accessor 數量，未用 glTF validator。未部署。
