# CAVEDU AI Game Development Lab — v0.3

CAVEDU Playground 05 的獨立專案，面向 AI 遊戲開發與互動教學。**From AI-generated assets to playable games.**  
維持免安裝、no-build 靜態 ES modules、正體中文與 local-first；**不會在瀏覽器下載大型 AI 模型**，預設為零下載本地程序式／規則式模式，並提供選用的遠端 AI API Provider 介面（金鑰僅存記憶體）。

線上體驗：**https://cavedunissin.github.io/cavedu-ai-game-playground/**

## 本機執行

因為採用標準 ES modules（`<script type="module">`），請使用任意靜態 HTTP server 開啟：

```bash
python -m http.server 8000
```

開啟 `http://localhost:8000/` 即可使用（部署至 GitHub Pages 時不需任何建置步驟）。

## 自動化測試

```bash
npm test
# 依序執行：
#   node tests/verify-p0.mjs      (10 項核心架構、遷移、可達性、GLB/WAV 二進位驗證)
#   node tests/verify-p1.mjs      (7 項零下載 AI Provider、防注入與 3D Blendshape 驗證)
#   node tests/verify-konami.mjs  (7 項 Konami 密技與跨頁提示驗證)
```

若本機已安裝 Python `playwright` 與 Chromium，亦可執行完整瀏覽器 E2E：

```bash
python smoke-test.py
```

## 架構總覽（13 Labs + 共用核心）

```
index.html                  # 主站入口（no-build ES module + 六站導覽 + 一鍵體驗完整流程）
asset-studio.html           # 進階 15 骨骼拆圖／蒙皮工具（支援 BroadcastChannel/localStorage 一鍵同步回主站）
css/style.css               # 深色工程風樣式（390px 行動版、ARIA、焦點外框、導覽列）
js/
├── app.js                  # 路由、教學／專家模式、AI 設定對話框、專案匯入匯出
├── konami.js               # 全站 Konami 密技 8-bit 彩蛋（含 ?egg=1 直連）
├── fun-eggs-game.js        # 13 Labs 互動彩蛋（Lab 01 支援黃金聖衣／鋼鐵戰甲真實著裝變身與還原）
├── core/
│   ├── config.js           # 13 Lab 完整 metadata（技術、任務、原理、限制、授權參考）
│   ├── state.js            # schema v2（支援 32×32 與 16×16 像素向下相容）、嚴格驗證與 clamp
│   ├── assets.js           # 統一 Asset Registry（stable ID、IndexedDB、manifest）
│   ├── adapter.js          # Asset Studio v1 ↔ Lab v2 雙向轉換 adapter
│   ├── providers.js        # 8 個零下載 AI Provider 抽象介面（含 Google GNM gnmHeadFit 預留）
│   ├── blendshapes.js      # 3D 頭模表情混合器（相容 cavedu-blendshape-pack-v1 預生成格式）
│   ├── tour.js             # 「▶ 一鍵體驗完整流程」10 站自動導覽（含原作品快照與一鍵還原）
│   ├── world-check.js      # 油漆桶填滿、起點阻塞與跳躍可達性 BFS 驗證
│   ├── geometry.js         # 32×32 三套英雄像素模板、階梯式全可達地圖、分層裝甲 FK、GLB 2.0
│   ├── audio-synth.js      # Web Audio 波形合成與 44.1kHz PCM WAV 編碼
│   └── utils.js            # DOM、Retina HiDPI canvas、下載與繪圖工具
├── runtime/
│   ├── game.js             # 固定 1/60s 步長 runtime（支援 32×32 像素 ↔ 可動骨架裝甲即時切換、披風物理、音效、VFX）
│   └── export-html.js      # 獨立零相依可玩單檔 HTML 匯出（同步包含可動骨架裝甲渲染器）
├── labs/01..13.js          # 13 個互動實驗模組（含 Lab 13 NVIDIA SimReady 減面場景 + WASD 碰撞試玩）
assets/simready/            # NVIDIA SimReady 減面 glTF/KTX2 道具包與圓柱／多邊形碰撞器（CC BY 4.0）
examples/gnm/               # Google GNM（Apache 2.0）預生成輕量頭模 JSON 插槽說明
tests/                      # Node.js 自動化測試套件（24 項全通過）
```

詳見 [TEST-RESULTS.md](./TEST-RESULTS.md) 與 [AGY-HANDOFF.md](./AGY-HANDOFF.md)。
