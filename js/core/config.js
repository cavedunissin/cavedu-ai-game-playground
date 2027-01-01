export const W = 20;
export const H = 12;
export const TILE_SIZE = 32;
export const MAP_OFFSET_Y = 8;
export const PIXEL_SIDE = 32;
export const STORAGE_KEY = 'cavedu-game-v2';
export const LEGACY_STORAGE_KEY = 'cavedu-game-v1';
export const MAX_IMPORT_BYTES = 15 * 1024 * 1024;
export const SCHEMA_VERSION = 2;

export const jointNames = ['軀幹', '肩膀', '手肘', '左腿', '右腿'];

export const tileNames = ['空白', '地形', '星晶', '傳送門', '陷阱'];
export const tileColors = ['#142437', '#42665f', '#f9cf72', '#9e8aff', '#ce687a'];

export const weapons = {
  sword: { name: '星光劍', power: 20, speed: 260, life: 0.18, color: '#b9e8ff' },
  staff: { name: '能量杖', power: 12, speed: 380, life: 0.65, color: '#7fe9ff' },
  axe: { name: '重斧', power: 32, speed: 210, life: 0.22, color: '#f6d58e' },
  none: { name: '空手', power: 5, speed: 220, life: 0.14, color: '#dce4ef' }
};

export const LABS = [
  {
    id: 'character',
    titleZh: '角色設計',
    titleEn: 'Character Studio',
    subtitle: '程序式角色、像素畫、立繪匯入與資產登錄',
    modeLabel: '程序式／本地資產',
    tech: '32×32 高精細像素矩陣（相容 16×16 復古切換）、色盤、DataURL 與統一 Asset Registry（IndexedDB）。',
    task: '切換星界機甲／黃金聖衣／鋼鐵戰甲或手繪裝甲，匯入立繪後會登錄至資產庫，並可交給 Asset Studio 進階拆圖。',
    principle: '像素畫是離散色碼陣列（預設 1,024 格，向下相容 256 格）；匯入立繪則縮放至 256×256 PNG，透過 stable ID 與遊戲 runtime 共用。',
    limit: '此版不含文字生圖 API，僅提供外部 AI 提示詞模板與本地繪製／匯入。',
    refs: [
      { label: 'Asset Studio v0.2（進階拆圖）', href: 'asset-studio.html' }
    ]
  },
  {
    id: 'rigging',
    titleZh: '骨架綁定',
    titleEn: 'Rigging Studio',
    subtitle: '骨架階層、關節旋轉與 Forward Kinematics',
    modeLabel: '教學幾何模型',
    tech: '樹狀父子階層（parent array）與前向運動學（FK）。',
    task: '調整肩膀與手肘角度，觀察子骨骼如何跟隨父骨骼旋轉。也可匯入 Asset Studio 進階骨架 JSON。',
    principle: 'FK 從根骨出發，逐層累加旋轉角度與偏移向量（sin/cos），計算子關節世界座標。',
    limit: '此畫布為 5 關節幾何教學機甲，不會自動切割匯入圖片；15 骨骼拆圖與蒙皮請使用 Asset Studio。',
    refs: [
      { label: 'Asset Studio v0.2（15 骨骼蒙皮）', href: 'asset-studio.html' }
    ]
  },
  {
    id: 'motion',
    titleZh: '動作生成',
    titleEn: 'Motion Studio',
    subtitle: '關鍵影格、線性插值與動作狀態同步',
    modeLabel: '關鍵影格插值',
    tech: 'Keyframe timeline、線性插值（LERP）與動作資料契約。',
    task: '新增或修改自訂關鍵影格；這組動作會實際驅動 Composer 遊戲角色的揮動／姿勢變化。',
    principle: '兩組關鍵影格之間以 u = (t - t0) / (t1 - t0) 計算權重，對各關節角度做線性插值。',
    limit: '目前為線性插值；尚未支援貝茲曲線 easing 與 Text-to-Motion 生成式模型。',
    refs: [
      { label: 'Asset Studio v0.2（進階時間軸）', href: 'asset-studio.html' }
    ]
  },
  {
    id: 'equipment',
    titleZh: '裝備生成',
    titleEn: 'Equipment Studio',
    subtitle: '試射場：攻擊力、彈速與射程，選好的裝備直接帶進遊戲',
    modeLabel: '規則式數值',
    tech: '武器／護盾資料表、掛點座標轉換與屬性連動。',
    task: '在試射場選武器、拉開靶的距離並試射：射程 = 彈速 × 存續時間，打倒 HP 50 的靶要幾發、哪把打得到遠靶，一試就知道。',
    principle: '投射物射程 = 彈速（px/s）× 存續時間（s）：星光劍 260×0.18≈47px、能量杖 380×0.65=247px。裝備外觀與戰鬥參數放在同一張 weapons 表，試射場與 Lab 12 runtime 共用，看到的數字就是遊戲裡的數字。',
    limit: '試射場是示意場景（靶不會反擊）；ATK／彈速／存續／靶 HP 50 與 runtime 相同。護盾沒有 DEF 數值，實際效果是陷阱傷害 40→20/秒、守衛 32→15/秒。裝備為 Canvas 向量繪製，尚未支援自訂貼圖上傳。',
    refs: []
  },
  {
    id: 'world',
    titleZh: '場景生成',
    titleEn: 'World Builder',
    subtitle: '種子地圖、Undo/Redo、油漆桶與可達性檢查',
    modeLabel: '程序式生成',
    tech: 'LCG 決定性亂數種子、20×12 Tilemap、BFS 可達性驗證與 Undo/Redo 堆疊。',
    task: '使用繪製、填滿或種子生成編輯雙世界，確認「可達性檢查」通過（起點可達星晶與傳送門）。',
    principle: '同一個 seed 經由線性同餘產生器（LCG）會重現相同地圖；驗證器根據角色跳躍與移動限制檢查關卡是否可通關，每次跳躍還會檢查拋物線弧線是否撞牆（預設跳高上限 68px，跳不過 3 格高牆）。',
    limit: '驗證器為保守幾何連通、跳高與弧線淨空檢查（以格中心取樣），不等同完整的物理路徑搜尋。',
    refs: []
  },
  {
    id: 'physics',
    titleZh: '遊戲物理',
    titleEn: 'Game Physics',
    subtitle: '固定步長積分、AABB 碰撞與可見 Hitbox',
    modeLabel: '固定步長模擬',
    tech: 'Fixed-timestep accumulator（1/60s）、AABB 軸對齊碰撞盒與投射物地形碰撞。',
    task: '調整重力、跳速與移速，開啟 Hitbox 除錯圖層觀察碰撞盒與投射物。',
    principle: '固定時間步長避免不同螢幕更新率造成跳躍高度差異；X/Y 分離掃描避免角色穿牆。',
    limit: '使用簡化矩形 AABB，非逐像素或斜坡物理。',
    refs: []
  },
  {
    id: 'npc',
    titleZh: '智慧 NPC',
    titleEn: 'Agentic NPC',
    subtitle: '規則式對話、記憶與共用任務契約',
    modeLabel: '規則式代理（非 LLM）',
    tech: '有限狀態機（FSM）、關鍵字意圖比對與共用 state.npc 任務契約。',
    task: '詢問任務、模擬探索並回報；此任務狀態與 Lab 12 遊戲 runtime 使用同一個資料結構。',
    principle: '將「對話回應」與「遊戲真實狀態（truth source）」分離，NPC 不得在未達成條件時自行宣告通關。',
    limit: '目前為關鍵字規則代理，未串接 LLM API。模擬探索不會冒充實際通關。',
    refs: []
  },
  {
    id: 'vfx',
    titleZh: '遊戲特效',
    titleEn: 'VFX Studio',
    subtitle: '粒子生命週期、物理重力與遊戲事件連動',
    modeLabel: '即時粒子系統',
    tech: 'Particle emitter（數量、擴散、重力、顏色、alpha 衰減）與透明 PNG 匯出。',
    task: '修改粒子顏色、數量與重力，前往 Lab 12 收集星晶或擊中敵人即可看到套用效果。',
    principle: '每個粒子追蹤 (x, y, vx, vy, life, r)，每幀依重力更新速度並隨剩餘生命線性降低透明度。',
    limit: '目前使用圓形基本圖元，尚未支援貼圖 sprite atlas。',
    refs: []
  },
  {
    id: 'audio',
    titleZh: '遊戲音效',
    titleEn: 'Audio Studio',
    subtitle: '波形合成、包絡、遊戲音效連動與 WAV 匯出',
    modeLabel: 'Web Audio / PCM',
    tech: '四種數學波形（sine/square/triangle/sawtooth）、AD 衰減包絡與 44.1 kHz 16-bit PCM WAV。',
    task: '試聽不同波形與音高，Composer 會在收集星晶、跳躍、攻擊與通關時播放你設定的基礎音色。',
    principle: '數位音訊是時間取樣陣列；RIFF WAVE 檔頭定義取樣率、聲道與位元深度後接續 PCM 整數資料。',
    limit: '單聲道合成器，未使用外部音檔或生成式音訊模型。',
    refs: []
  },
  {
    id: 'mesh',
    titleZh: '3D 資產',
    titleEn: '3D Asset Studio',
    subtitle: '程序式幾何、旋轉檢視與 glTF 2.0 GLB',
    modeLabel: '程序式 3D 預覽',
    tech: '頂點／三角面索引、法線向量計算、畫家演算法排序與 GLB 2.0 二進位容器。',
    task: '切換形狀、尺寸與顏色，匯出 `.glb` 可用 Blender / Godot / Three.js 檢視。',
    principle: 'GLB 由 12-byte header、JSON 描述塊與 BIN 浮點緩衝區組成（POSITION 與 NORMAL accessors）。進階數位人角色可對照 Google GNM（3D 參數化頭模／OpenXR blendshapes）。',
    limit: '此模型供獨立 3D 預覽與匯出，尚未整合進 2D 平台遊戲 runtime；亦非 Text-to-3D AI。Google GNM 需 Python/GPU 後端，不在瀏覽器直接下載執行。',
    refs: [
      { label: 'Google GNM（Apache 2.0 數位人模型）', href: 'https://github.com/google/GNM' }
    ]
  },
  {
    id: 'mocap',
    titleZh: '動作捕捉',
    titleEn: 'Motion Capture',
    subtitle: '手動目標映射與選用影格差分追蹤',
    modeLabel: '選用攝影機（非 Pose AI）',
    tech: '2D 座標映射（Retargeting）與連續影格像素差分質心追蹤。',
    task: '拖曳目標點觀察肩膀與手肘角度映射，並可匯出回教學骨架。',
    principle: '影格差分計算前後畫面 RGB 差異總和，求出變動區域的平均座標並平滑映射至關節角度。',
    limit: '不含 MediaPipe / 人體骨架偵測模型；攝影機影像只在本地端運算，不上傳任何伺服器。',
    refs: []
  },
  {
    id: 'composer',
    titleZh: '遊戲組裝',
    titleEn: 'Game Composer',
    subtitle: '雙世界、動畫、裝備、VFX、音效與任務完整整合',
    modeLabel: '完整 Runtime',
    tech: '跨 Lab 資料契約、固定步長遊戲迴圈、32×32 像素／可動骨架雙渲染切換、事件驅動 VFX/音效與獨立 HTML 序列化匯出。',
    task: '切換「32×32 像素主角」與「可動骨架裝甲」並通關「星界雙城」：收集 2 枚星晶 → 進傳送門 → 擊敗闇世界敵人 → 回起點按 E 回報。',
    principle: 'Composer 直接呼叫與「匯出可玩 HTML 遊戲」相同的 runtime 核心，確保編輯器與獨立檔行為一致。',
    limit: '3D GLB 模型尚未進入 2D runtime；匯出的單檔為純 Canvas + Web Audio 零相依 HTML。',
    refs: []
  },
  {
    id: 'simready',
    titleZh: '中文點菜搬道具',
    titleEn: 'SimReady Prop Kit',
    subtitle: '用中文點菜，AI 去 NVIDIA SimReady 素材庫搬道具組場景',
    modeLabel: '真實素材管線',
    tech: 'NVIDIA SimReady 免費素材庫（3,285 樣）中文搜尋、縮圖挑選、減面合併成 glTF、KTX2 貼圖壓縮、圓柱／多邊形碰撞體滑動（Colliders.slide），three.js 即時渲染。',
    task: '點中文關鍵字看面數變化，或按「🚶 走進場景碰撞試玩」用 WASD 走進房間親自撞桌子、腳踏車與木箱的真實碰撞體！',
    principle: '原廠道具面數很高（腳踏車 480,183 面），遊戲用不起；減面（decimation）保留外形把面數砍到 0.8%，貼圖合併成一張再用 KTX2 壓縮，顯卡記憶體 788 MB → 16 MB，整套 5 樣道具只要約 1.2 MB。',
    limit: '素材庫沒有人物、動物和整棟建築；three.js 走 CDN 需要網路。素材為 CC BY 4.0，使用要標出處並註明有修改（授權文字在操作面板）。',
    refs: [
      { label: 'NVIDIA SimReady Assets（CC BY 4.0）', href: 'https://huggingface.co/datasets/nvidia/simready-assets' },
      { label: 'nvidia-simready-3d 工具（MIT）', href: 'https://github.com/typeu910722-gife/nvidia-simready-3d' }
    ]
  }
];
