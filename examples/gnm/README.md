# Google GNM Pre-generated Blendshape Slot (`examples/gnm/`)

本資料夾用來放置由 **[google/GNM](https://github.com/google/GNM)**（Apache 2.0）在 Python / Blender 端預先計算完成的**輕量低面數頭模與表情 morph targets**（建議小於 1 MB），讓學生在 GitHub Pages **免下載大模型、免 GPU 後端** 就能直接互動混合表情。

## 檔案格式：`cavedu-blendshape-pack-v1`

可在 **Lab 10（3D Asset Studio）→ 表情混合器 → 匯入 GNM Blendshape JSON** 直接上傳測試：

```json
{
  "format": "cavedu-blendshape-pack-v1",
  "source": "google-gnm-head-v4",
  "label": "GNM Head 輕量示範頭模",
  "license": "Apache-2.0",
  "vertices": [[0, -1.2, 0], [-0.5, -0.8, 0.5], "..."],
  "faces": [[0, 1, 2], "..."],
  "targets": {
    "mouthSmile": [[12, -0.02, -0.05, 0.0]],
    "jawOpen": [[20, 0.0, 0.18, -0.02]],
    "browRaise": [[4, 0.0, -0.10, 0.0]],
    "eyeBlink": [[8, 0.0, 0.04, 0.0]]
  }
}
```

### 欄位限制（前端嚴格驗證）
- `vertices`：4–5,000 個 `[x, y, z]` 有限浮點數
- `faces`：1–10,000 個三角面索引 `[i, j, k]`（不得越界）
- `targets`：每個鍵值為 sparse delta 陣列 `[vertexIndex, dx, dy, dz]`
- 權重混合公式：`v' = v_base + Σ clamp(w_k, 0, 1) × Δ_k`
- **誠實標示原則**：目前內建預設為程序式低面數頭模（`source: "procedural-demo"`），不冒充真實 GNM 掃描資料。
