import { $, on, dl, base, clamp, point, setupHiDPI } from '../core/utils.js?v=20261229-u5';
import { pose } from '../core/geometry.js?v=20261229-u5';

export function renderMocap(ctx) {
  const { state, persist, status, controls, startLoop, setCleanup } = ctx;
  const c = $('#cv');
  const g = setupHiDPI(c, 640, 400);
  let target = [320, 100];
  let stream = null;
  const video = document.createElement('video');
  const off = document.createElement('canvas');
  let prior = null;
  let active = true;
  let cam = false;
  off.width = 80;
  off.height = 60;
  video.playsInline = true;
  video.muted = true;
  const og = off.getContext('2d', { willReadFrequently: true });

  controls(`
    <h3>動作映射實驗</h3>
    <div class="row">
      <button id="cam" class="primary">啟動攝影機</button>
      <button id="stopcam">停止攝影機</button>
    </div>
    <div id="video"></div>
    <button id="export">匯出並套用至教學骨架</button>
    <small>手動模式：拖曳畫布中的目標點。攝影機模式：比較連續影格的變動像素質心（非人體骨架偵測 AI）。影像僅在本地端處理，不離開裝置。</small>
  `);

  function stopCam() {
    if (stream) stream.getTracks().forEach((t) => t.stop());
    stream = null;
    video.srcObject = null;
    video.remove();
    cam = false;
    prior = null;
  }

  function setTarget(e) { target = point(e, c); }
  c.onpointerdown = (e) => { c.setPointerCapture(e.pointerId); setTarget(e); };
  c.onpointermove = (e) => { if (e.buttons) setTarget(e); };

  on('cam', async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('需要 HTTPS 或 localhost 環境');
      stopCam();
      const s = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240 }, audio: false });
      if (!active) { s.getTracks().forEach((t) => t.stop()); return; }
      stream = s;
      video.srcObject = s;
      $('#video').append(video);
      await video.play();
      cam = true;
    } catch (e) {
      stopCam();
      status('攝影機無法使用：' + e.message);
    }
  });
  on('stopcam', stopCam);

  function angles() {
    return [0, clamp((target[0] - 320) / 3, -80, 80), clamp((200 - target[1]) / 2, -80, 80), 0, 0];
  }

  on('export', () => {
    state.rig = angles();
    persist();
    dl('retarget.json', JSON.stringify({
      mode: cam ? 'motion-centroid' : 'manual',
      angles: state.rig
    }, null, 2), 'application/json');
    status('已更新教學骨架並匯出 retarget.json');
  });

  setCleanup(() => { active = false; stopCam(); });

  startLoop(() => {
    if (cam && video.readyState >= 2) {
      og.drawImage(video, 0, 0, 80, 60);
      const a = og.getImageData(0, 0, 80, 60).data;
      if (prior) {
        let sx = 0; let sy = 0; let n = 0;
        for (let i = 0; i < a.length; i += 4) {
          const d = Math.abs(a[i] - prior[i]) + Math.abs(a[i + 1] - prior[i + 1]) + Math.abs(a[i + 2] - prior[i + 2]);
          if (d > 100) {
            const j = i / 4;
            sx += j % 80;
            sy += Math.floor(j / 80);
            n++;
          }
        }
        if (n > 15) {
          target[0] = target[0] * 0.75 + (640 - (sx / n) * 8) * 0.25;
          target[1] = target[1] * 0.75 + ((sy / n) * 400) / 60 * 0.25;
        }
      }
      prior = a;
    }
    const ang = angles();
    base(g);
    pose(g, ang, state, true);
    g.strokeStyle = '#f5ba72';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(target[0], target[1], 12, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = '#f5ba72';
    g.fillText('TARGET', target[0] + 16, target[1] + 4);
    status(`${cam ? '動態中心追蹤' : '手動映射'} · 肩 ${ang[1].toFixed(1)}° · 肘 ${ang[2].toFixed(1)}°`);
  });
}
