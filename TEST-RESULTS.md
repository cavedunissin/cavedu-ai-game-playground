# CAVEDU AI Game Development Lab — v0.3 Verification Report

測試日期：2026-12-28  
分支：`main`  
環境：Windows / Node.js v18.16.0 / Python 3.11.4 HTTP server / Built-in Browser Verifier

## 1. 自動化單元測試（`npm test` — **25 / 25 PASS**）

### `node tests/verify-p0.mjs`（**11 / 11 PASS**）
- All **13 labs** metadata complete (`tech`, `task`, `principle`, `limit`)
- Schema v2 defaults (`32×32` 1,024 pixels, `renderStyle`) & `migrateAndValidate`
- Real v1 fixture `examples/demo-project.json` (`16×16` 256 pixels → v2 backward-compatible migration)
- Physics clamping & invalid payload rejection
- Unified Asset Registry & manifest export
- Real `legacy/demo-project.json` Asset Studio v1 adapter import & motion clip export
- World Builder `floodFill` & BFS reachability validator（**預設光／闇世界星晶 5/5 全數可達**）
- Keyframe interpolation clamping & midpoint
- GLB 2.0 binary header & accessor count
- 44.1 kHz mono PCM WAV RIFF WAVE header
- 10-step Auto-Tour（含 Lab 13 SimReady）與 `renderStyle` (`pixel` / `rig`) schema 遷移驗證
- 20 組不同種子碼雙世界地圖 **星晶 5/5 100% 全數可達** 驗證

### `node tests/verify-p1.mjs`（**7 / 7 PASS**）
- All **8 P1 providers**（含 `gnmHeadFit`）exist and default to zero-download procedural mode
- `setRemoteProviderConfig` rejects `javascript:` and `file:` schemes
- `generateImage` returns honest procedural envelope (no local model download)
- `segment` / `inpaint` / `estimatePose` / `generateMesh` / `gnmHeadFit` return honest zero-download status
- `generateMotion` produces constrained frames & `validateMotionFrames` clamps angles to `-90..90`
- `npcRespond` enforces game state as single truth source against prompt injection
- 3D Blendshape head pack validates, blends morph targets, clamps weights, and exports GLB 2.0

### `node tests/verify-konami.mjs`（**7 / 7 PASS**）
- Konami sequence `↑↑↓↓←→←→BA` matching, overlap prefix fallback, non-sequence break, 10-lab hint threshold, and cross-page wiring

## 2. 瀏覽器視覺與互動驗收重點

- **PASS**: `32×32` 三套高精細主角（星界機甲／黃金聖衣／鋼鐵戰甲）與 `16×16` 復古切換正常，無 JS console error。
- **PASS**: `✨ 角色聖衣著裝` 三段式真實著裝（黃金聖衣 → 鋼鐵戰甲 → 完整還原原角色）。
- **PASS**: 「▶ 一鍵體驗完整流程」支援導覽前快照與 **`↩ 還原原作品`**、不重複掛載 DOM、涵蓋 Lab 13 SimReady 並收尾於 Lab 12 可動骨架裝甲模式。
- **PASS**: Lab 06 / Lab 12 支援 **「32×32 像素主角 ↔ 可動骨架裝甲」** 即時切換（Lab 02/03 四肢關鍵影格直接在遊戲與匯出單檔 HTML 中作動）。
- **PASS**: Lab 13 SimReady 新增 **「🚶 走進場景碰撞試玩」**（WASD／觸控走動觸發 `Colliders.slide` 真實碰撞滑動）並釋放 `ResizeObserver` 與高面數 `BufferGeometry`。
- **PASS**: 390×844 手機版版面無水平捲動溢出；頁尾誠實揭露 GoatCounter 與 Google Analytics 用途。
