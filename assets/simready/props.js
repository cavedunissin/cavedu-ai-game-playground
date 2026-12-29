// 把 sr.py 做好的一套素材放進 three.js（r150 以後）：一套只畫一次、附碰撞體、附授權文字
//
//   import { loadKit, place, Colliders, credits } from './props.js?v=20261229-u5'
//   const market = await loadKit('kits/market/')
//   const { group, solids } = place([market], [
//     { n: 'crate_plastic', x: 0, y: 0, z: 0, ry: 0.2, tint: [0.2, 0.4, 1] },
//     { n: 'beer_canned', x: 0.1, y: 0.23, z: 0 },
//   ])
//   scene.add(group)
//   const world = new Colliders(solids)
//   world.slide(player.position, 0.3)      // 每一格呼叫一次：撞到會沿著滑
//
// 做過 sr.py gpu 的話，載入時給 renderer 就會自動用顯卡壓縮版：loadKit(url, { renderer })
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const loaded = new Map()

/** 顯卡壓縮版（kit-gpu.gltf）。解碼器預設從 CDN 拿；要離線就把 three 的 examples/jsm/libs/basis/ 複製出來，用 transcoder 指過去 */
async function loadGpu(url, renderer, transcoder) {
  const { KTX2Loader } = await import('three/addons/loaders/KTX2Loader.js')
  const ktx = new KTX2Loader().setTranscoderPath(transcoder).detectSupport(renderer)
  try { return await new GLTFLoader().setKTX2Loader(ktx).loadAsync(url + 'kit-gpu.gltf') } finally { ktx.dispose() }
}

/**
 * 載入一套（資料夾網址，結尾要有 /）。同一套不會載第二次。
 * 給 renderer 而且這一套做過 sr.py gpu，就用顯卡壓縮版；載不起來會自動改用 JPG 版。結果的 compressed 說用的是哪一種
 */
export function loadKit(url, { renderer, transcoder = `https://cdn.jsdelivr.net/npm/three@0.${THREE.REVISION}.0/examples/jsm/libs/basis/` } = {}) {
  if (!loaded.has(url)) loaded.set(url, (async () => {
    const info = await fetch(url + 'kit.json').then(r => r.json())
    let gltf = null
    if (renderer && info.gpu) gltf = await loadGpu(url, renderer, transcoder).catch(e => { console.warn('顯卡壓縮版載不起來，改用 JPG 版', e); return null })
    info.compressed = !!gltf
    gltf ??= await new GLTFLoader().loadAsync(url + 'kit.gltf')
    const mesh = {}
    gltf.scene.updateMatrixWorld(true)
    gltf.scene.traverse(o => { if (o.isMesh) mesh[o.name] = o })
    const items = info.items.map(m => {
      const o = mesh[m.name] || mesh[THREE.PropertyBinding.sanitizeNodeName(m.name)]
      const g = o.geometry.clone().applyMatrix4(o.matrixWorld)
      // 站在地上：中心移到原點、底部在 y＝0
      g.translate(-(m.lo[0] + m.size[0] / 2), -m.lo[1], -(m.lo[2] + m.size[2] / 2))
      return { ...m, geometry: g }
    })
    const material = Object.values(mesh)[0].material
    material.vertexColors = true
    for (const t of [material.map, material.normalMap, material.roughnessMap]) if (t) t.anisotropy = 4
    return { ...info, items, material }
  })())
  return loaded.get(url)
}

/** 名字可以只寫一部分 */
export function pick(kits, name) {
  for (const k of kits) {
    const c = k.items.filter(m => m.name === name || m.name.includes(name)).sort((a, b) => a.name.length - b.name.length)
    if (c.length) return [k, c[0]]
  }
  throw new Error('這幾套裡面沒有「' + name + '」')
}

/**
 * 照清單擺東西。每一筆：{ n 名字, x, y, z, ry 轉向, rx, rz, s 放大, tint [r,g,b] 乘上去的顏色, solid 要不要擋人 }
 * 素材的正面朝 +X（做成圓殼的罐頭、瓶子：後半圈是鏡射的，有字的要轉 ry＝-1.57 才會朝 +Z）。
 * rx、rz 有給的東西（靠著牆、倒著）不做碰撞體。回傳 { group 要放進場景的, solids 碰撞體, used 用到哪些（寫授權用） }
 */
export function place(kits, list) {
  const group = new THREE.Group(), solids = [], used = new Set(), byKit = new Map()
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3()
  for (const o of list) {
    const [kit, m] = pick(kits, o.n), s = o.s ?? 1
    used.add(m.name)
    M.compose(P.set(o.x, o.y ?? 0, o.z), Q.setFromEuler(E.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0, 'YXZ')), S.setScalar(s))
    if (!byKit.has(kit)) byKit.set(kit, [])
    byKit.get(kit).push([m.geometry, M.clone(), o.tint])
    const h = m.size[1] * s
    if (o.solid !== false && !o.rx && !o.rz && h > 0.12 && Math.max(m.size[0], m.size[2]) * s > 0.12) {
      const c = Math.cos(o.ry ?? 0), n = Math.sin(o.ry ?? 0), cx = m.lo[0] + m.size[0] / 2, cz = m.lo[2] + m.size[2] / 2, y0 = o.y ?? 0
      if (m.collider.kind === 'cylinder') solids.push({ x: o.x, z: o.z, r: m.collider.radius * s, y0, y1: y0 + h, name: m.name })
      else solids.push({ foot: m.collider.foot.map(([x, z]) => [o.x + ((x - cx) * c + (z - cz) * n) * s, o.z + (-(x - cx) * n + (z - cz) * c) * s]), y0, y1: y0 + h, name: m.name })
    }
  }
  for (const [kit, L] of byKit) group.add(merge(L, kit.material))
  return { group, solids, used: [...used] }
}

/** 同一套的東西全部接成一個網格，只要畫一次 */
function merge(L, material) {
  let nv = 0, ni = 0
  for (const [g] of L) { nv += g.attributes.position.count; ni += g.index.count }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), col = new Float32Array(nv * 3), idx = nv < 65536 ? new Uint16Array(ni) : new Uint32Array(ni)
  const v = new THREE.Vector3(), N = new THREE.Matrix3()
  let a = 0, b = 0
  for (const [g, m, tint] of L) {
    const p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv, k = tint || [1, 1, 1]
    N.getNormalMatrix(m)
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m).toArray(pos, (a + i) * 3)
      v.fromBufferAttribute(n, i).applyMatrix3(N).normalize().toArray(nor, (a + i) * 3)
      uv[(a + i) * 2] = t.getX(i); uv[(a + i) * 2 + 1] = t.getY(i)
      col.set(k, (a + i) * 3)
    }
    for (let i = 0; i < g.index.count; i++) idx[b + i] = g.index.getX(i) + a
    a += p.count; b += g.index.count
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3))
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  g.setIndex(new THREE.BufferAttribute(idx, 1))
  const o = new THREE.Mesh(g, material)
  o.castShadow = o.receiveShadow = true
  return o
}

/** 走路撞東西：把人當成一個圓柱，碰到就推開（沿著邊邊滑） */
export class Colliders {
  constructor(solids = []) { this.L = solids }
  add(...s) { this.L.push(...s) }
  /** p＝位置（會直接改）、r＝人的半徑、h＝人多高；回傳有沒有撞到 */
  slide(p, r = 0.3, h = 1.6, step = 0.2) {
    let hit = false
    for (let turn = 0; turn < 3; turn++) for (const s of this.L) {
      if (s.y1 < p.y + step || s.y0 > p.y + h) continue // 踩得過去、或是在頭上面
      const d = s.foot ? pushPolygon(s.foot, p.x, p.z, r) : pushCircle(s, p.x, p.z, r)
      if (d) { p.x += d[0]; p.z += d[1]; hit = true }
    }
    return hit
  }
}
function pushCircle(s, x, z, r) {
  const dx = x - s.x, dz = z - s.z, l = Math.hypot(dx, dz), R = s.r + r
  return l >= R ? null : l < 1e-6 ? [R, 0] : [dx / l * (R - l), dz / l * (R - l)]
}
function pushPolygon(F, x, z, r) {
  let inside = true, best = Infinity, bx = 0, bz = 0, sign = 0
  for (let i = 0; i < F.length; i++) {
    const [ax, az] = F[i], [cx, cz] = F[(i + 1) % F.length], ex = cx - ax, ez = cz - az
    const c = ex * (z - az) - ez * (x - ax)
    if (sign === 0) sign = Math.sign(c); else if (c * sign < 0) inside = false
    const t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1)))
    const dx = x - (ax + ex * t), dz = z - (az + ez * t), d = Math.hypot(dx, dz)
    if (d < best) { best = d; bx = dx; bz = dz }
  }
  if (!inside && best >= r) return null
  if (best < 1e-6) return [r, 0]
  const k = inside ? -(best + r) / best : (r - best) / best
  return [bx * k, bz * k]
}

/** 授權文字：一定要放在作品看得到的地方（感謝名單、關於頁） */
export function credits(used) {
  return '3D 素材：NVIDIA SimReady Assets（CC BY 4.0，有修改）https://huggingface.co/datasets/nvidia/simready-assets' + (used ? '：' + used.join('、') : '')
}
