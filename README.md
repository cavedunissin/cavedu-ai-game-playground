# CAVEDU AI Game Development Lab — v0.3 P1

CAVEDU Playground 05 的獨立候選專案，面向 AI 遊戲開發與互動教學。**From AI-generated assets to playable games.** 本階段維持免安裝、no-build 靜態 ES modules、正體中文與 local-first；**不會在瀏覽器下載大型模型**，預設為零下載本地程序式／規則式模式，並提供選用的遠端 AI API Provider 介面（金鑰僅存記憶體）。

## 本機執行

因為採用標準 ES modules（`<script type="module">`），請使用任意靜態 HTTP server 開啟：

```bash
python -m http.server 8000
```

開啟 `http://localhost:8000/` 即可使用（部署至 GitHub Pages 時不需任何建置步驟）。

## 測試

```bash
npm test
# 或直接執行：
node tests/verify-p0.mjs
```

## v0.2 P0 架構

```
index.html                  # 主站入口（no-build ES module）
asset-studio.html           # 保留原版 v0.2 進階拆圖／蒙皮工具
css/style.css               # 深色工程風樣式（390px 行動版、ARIA、焦點外框）
js/
├── app.js                  # 路由、教學／專家模式切換、專案匯入匯出
├── core/
│   ├── config.js           # 12 Lab 完整 metadata（技術、任務、原理、限制）
│   ├── state.js            # schema v2、v1→v2 自動遷移、嚴格驗證與 clamp
│   ├── assets.js           # 統一 Asset Registry（stable ID、IndexedDB、manifest）
│   ├── adapter.js          # Asset Studio v1 ↔ Lab v2 雙向轉換 adapter
│   ├── world-check.js      # 油漆桶填滿、起點阻塞與跳躍可達性 BFS 驗證
│   ├── geometry.js         # 像素模板、地圖生成、FK、插值、武器、GLB 2.0
│   ├── audio-synth.js      # Web Audio 波形合成與 44.1kHz PCM WAV 編碼
│   └── utils.js            # DOM、Retina HiDPI canvas、下載與繪圖工具
├── runtime/
│   ├── game.js             # 固定 1/60s 步長 runtime（整合動作、裝備、VFX、音效、NPC）
│   └── export-html.js      # 獨立零相依可玩 HTML 匯出
└── labs/01..12.js          # 12 個獨立實驗模組
tests/verify-p0.mjs         # P0 核心自動化驗證測試
```

## P0 完成重點

- **ES Modules 模組化**：從單檔 `index.html` 拆分為 `core/`、`runtime/`、`labs/`，維持零建置靜態部署。
- **Schema v2 與遷移驗證**：相容 `examples/demo-project.json`（v1 自動升級為 v2），匯入加入大小上限、安全 data URL 檢查與數值 clamp。
- **統一資產庫（Asset Registry）**：匯入立繪自動配發 stable ID、授權欄位並寫入 IndexedDB；Lab 12 可匯出 `asset-manifest.json`。
- **Asset Studio 橋接 Adapter**：Lab 02 與頂部「載入專案」皆可透過 `adapter.js` 匯入 `cavedu-asset-studio-v1`（不混寫兩種 schema）；Lab 03 可匯出橋接動作 clip。
- **Composer 真正整合**：Lab 03 關鍵影格動作、Lab 04 武器護盾視覺、Lab 08 VFX 粒子、Lab 09 Web Audio 合成音效、Lab 07 共用 NPC 任務狀態已全部進入 `runtime/game.js`（固定步長 `1/60s`、投射物撞牆、可切換 Hitbox 除錯圖層）。
- **World Builder 升級**：新增油漆桶填滿、Undo / Redo、起點標記與跳躍可達性 BFS 即時檢查。
- **UI 與教學模式**：新增「教學／專家模式」切換（展開技術原理與限制）、Retina HiDPI 畫布、ARIA 與鍵盤焦點外框。

詳見 [TEST-RESULTS.md](./TEST-RESULTS.md) 與 [AGY-HANDOFF.md](./AGY-HANDOFF.md)。
