import { W, H, TILE_SIZE } from './config.js?v=20261229-u5';

/**
 * Flood fill (paint bucket) on a 20x12 tilemap array.
 * Returns a new array; does not mutate input.
 */
export function floodFill(map, startX, startY, nextTile) {
  const out = map.slice();
  if (startX < 0 || startX >= W || startY < 0 || startY >= H) return out;
  const target = out[startY * W + startX];
  if (target === nextTile) return out;
  const stack = [[startX, startY]];
  while (stack.length > 0) {
    const [x, y] = stack.pop();
    if (x < 0 || x >= W || y < 0 || y >= H) continue;
    const idx = y * W + x;
    if (out[idx] !== target) continue;
    out[idx] = nextTile;
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  return out;
}

/**
 * Conservative reachability validator for a 20x12 platformer map.
 * Checks:
 *  - Spawn cell (tile x=1, y=8..9) is not blocked by solid terrain
 *  - At least 1 portal (tile 3) exists on the map
 *  - Reports star crystals (tile 2) and traps (tile 4)
 *  - Uses BFS with max horizontal/vertical jump reach derived from physics params
 */
export function validateWorldMap(map, physics = { gravity: 850, jump: 340, speed: 145 }, side = 0) {
  const warnings = [];
  const errors = [];
  const isSolid = (x, y) => x < 0 || x >= W || y >= H || (y >= 0 && map[y * W + x] === 1);

  const spawnX = 1;
  const spawnY = 8;
  if (isSolid(spawnX, spawnY) || isSolid(spawnX, spawnY + 1)) {
    errors.push('起點 (1, 8–9) 被地形方塊擋住，角色出生後會卡牆');
  }

  const portals = [];
  const coins = [];
  let traps = 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const t = map[y * W + x];
      if (t === 3) portals.push([x, y]);
      if (t === 2) coins.push([x, y]);
      if (t === 4) traps++;
    }
  }

  if (portals.length === 0) {
    errors.push('缺少傳送門（tile 3），無法切換光／闇世界');
  }
  if (coins.length === 0) {
    warnings.push('此世界沒有星晶（tile 2），需確認另一世界至少有 2 枚');
  }

  // Physics-derived jump envelope (in tiles)
  const g = Math.max(100, physics.gravity || 850);
  const v = Math.max(150, physics.jump || 340);
  const spd = Math.max(40, physics.speed || 145);
  const maxJumpPx = (v * v) / (2 * g);
  const airTime = (2 * v) / g;
  const maxJumpTilesY = Math.max(1, Math.floor(maxJumpPx / TILE_SIZE));
  const maxJumpTilesX = Math.max(1, Math.floor((spd * airTime) / TILE_SIZE));

  // Standable positions: non-solid tile with solid tile below
  const visited = new Set();
  const key = (x, y) => `${x},${y}`;
  const queue = [];

  // Find landing tile below spawn
  let sy = spawnY;
  while (sy + 1 < H && !isSolid(spawnX, sy + 1)) sy++;
  if (!isSolid(spawnX, sy)) {
    visited.add(key(spawnX, sy));
    queue.push([spawnX, sy]);
  }

  const reachableTiles = new Set();
  while (queue.length > 0) {
    const [cx, cy] = queue.shift();
    reachableTiles.add(key(cx, cy));
    // Also mark head-clearance tile reachable for coins/portals
    if (cy > 0 && !isSolid(cx, cy - 1)) reachableTiles.add(key(cx, cy - 1));

    // Walk left/right or drop down
    for (const dx of [-1, 1]) {
      const nx = cx + dx;
      if (nx < 0 || nx >= W || isSolid(nx, cy)) continue;
      let ny = cy;
      while (ny + 1 < H && !isSolid(nx, ny + 1)) {
        ny++;
        reachableTiles.add(key(nx, ny));
      }
      if (!visited.has(key(nx, ny))) {
        visited.add(key(nx, ny));
        queue.push([nx, ny]);
      }
    }

    // Jump arcs within conservative envelope (upward, level, or downward across gaps)
    for (let dx = -maxJumpTilesX; dx <= maxJumpTilesX; dx++) {
      for (let dy = -maxJumpTilesY; dy <= 3; dy++) {
        if (dx === 0 && dy === 0) continue;
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx < 0 || nx >= W || ny < 0 || ny >= H || isSolid(nx, ny)) continue;
        if (isSolid(nx, ny + 1) && !visited.has(key(nx, ny))) {
          visited.add(key(nx, ny));
          queue.push([nx, ny]);
        }
        // Coins floating directly within jump envelope
        if (map[ny * W + nx] === 2) reachableTiles.add(key(nx, ny));
      }
    }
  }

  const reachablePortals = portals.filter(([x, y]) => reachableTiles.has(key(x, y)));
  if (portals.length > 0 && reachablePortals.length === 0) {
    errors.push(`傳送門目前無法從起點跳達（跳高上限約 ${maxJumpTilesY} 格、水平約 ${maxJumpTilesX} 格）`);
  }

  const reachableCoins = coins.filter(([x, y]) => reachableTiles.has(key(x, y)));
  if (coins.length > 0 && reachableCoins.length < coins.length) {
    warnings.push(`有 ${coins.length - reachableCoins.length} 枚星晶可能超出目前跳躍距離`);
  }

  return {
    side,
    ok: errors.length === 0,
    errors,
    warnings,
    stats: {
      portals: portals.length,
      reachablePortals: reachablePortals.length,
      coins: coins.length,
      reachableCoins: reachableCoins.length,
      traps,
      maxJumpTilesY,
      maxJumpTilesX
    }
  };
}
