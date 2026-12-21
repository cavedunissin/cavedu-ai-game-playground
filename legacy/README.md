# CAVEDU Maker Playground — AI Game Asset Studio v0.2

可離線執行的 HTML5 教學原型，讓學習者從立繪、骨架、動畫到遊戲測試與匯出，體驗 2D 遊戲美術資產的製作流程。以原有 CAVEDU 2D Character Rigging Lab 為基礎延伸，未修改遠端 GitHub repository。

## 開始使用

- 開啟 `ai-game-asset-studio.html`，或放到 GitHub Pages 靜態網站。核心功能不需安裝套件、API key 或伺服器。
- 角色設計：選擇三款程序角色並更改配色，或自行上傳 PNG/JPEG/WebP。可複製提示詞至外部生圖工具；本頁沒有文字生圖模型。
- 骨架與動畫：調整關節、部件順序、蒙皮權重，選擇預設動畫或 Custom。自訂動作：暫停、拖時間軸、選骨骼、調角度與根骨高度、按「新增／更新影格」。固定 2 秒，0 與 2 秒端點不可刪除。
- 遊戲測試：使用方向鍵/A/D、Shift、Space、E 或觸控按鈕，收集三枚晶體。速度、重力及碰撞盒可調；動畫由當前角色實際烘焙，不是預錄影片。
- 儲存專案：JSON 內嵌原始 PNG、關節、圖層可見性／順序、關鍵影格及設定；重開時重新生成 mesh。請先按「使用此角色」及保存關鍵影格再匯出。
- `demo-project.json`：測試用裝甲騎士專案，含一個自訂姿勢。
- `demo-assets.zip`：實際由本工具匯出的範例，29 個檔案，含 6 張 sprite sheet、動畫 manifest、rig/Spine JSON、atlas、拆圖 PNG 和 Phaser 播放示例。

## 資產格式

Sprite sheet：320×350 每幀，4 欄×3 列，12 幀／clip。FPS 依 clip duration 計算，詳見 animation-manifest.json。Unity 可使用 Sprite Multiple、Grid by Cell Size 320×350；Phaser 示例需靜態 HTTP 與 CDN 網路。Spine 4.2 JSON 為實驗性輸出，未經 Spine Runtime/Unity 實際驗證，並非 `.spine` 專案檔。自訂 rig JSON 的旋轉為 radians、y 軸朝下。

## 驗證與限制

在 Chromium headless 以 Playwright 載入 HTML 內容，測試 15 骨／14 部件、選擇騎士、關鍵影格插值、下載與重新匯入專案、6 組動畫烘焙、鍵盤移動與跳躍、下載 ZIP 與 CRC 完整性；無 pageerror。環境封鎖 file:// 導航，因此未直接測試本機檔案開啟；未測試遠端部署、iOS Safari、MediaPipe CDN 模型或商用引擎相容性。角色部件為最近骨骼像素分割，不能理解髮絲、道具及遮擋；關節延展不是生成式補圖。程式內建素材為程序繪圖變體，不是生成式 AI。碰撞盒是簡化平台遊戲 AABB，不是逐像素碰撞。

詳見 `AGY-HANDOFF.md` 接手規格。
