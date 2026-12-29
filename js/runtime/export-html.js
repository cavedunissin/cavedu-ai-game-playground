import { esc, dl } from '../core/utils.js?v=20261229-u5';
import { createAudioPlayer, renderSamples, sampleWave } from '../core/audio-synth.js?v=20261229-u5';
import { interpol, drawGear, detectArmorTheme, pose } from '../core/geometry.js?v=20261229-u5';
import { runGame } from './game.js?v=20261229-u5';

/**
 * Exports a fully self-contained playable HTML game using the exact same
 * fixed-timestep runtime core and project state (zero external dependencies).
 */
export function exportStandaloneGame(state) {
  const data = JSON.stringify(state).replace(/</g, '\\u003c');
  const runtimeSrc = `
    function sampleWave(t, wave='square', freq=440, duration=0.25){
      const safeDur=Math.max(0.02,duration),phase=t*freq,frac=phase-Math.floor(phase);
      const v=wave==='sine'?Math.sin(phase*2*Math.PI):wave==='square'?(frac<0.5?1:-1):wave==='triangle'?1-4*Math.abs(frac-0.5):2*frac-1;
      return v*Math.min(1,t/0.012)*Math.max(0,1-t/safeDur)*0.45;
    }
    function renderSamples(wave,freq,duration,sr=44100){
      const len=Math.max(1,Math.floor(sr*Math.max(0.02,duration))),a=new Float32Array(len);
      for(let i=0;i<len;i++)a[i]=sampleWave(i/sr,wave,freq,duration);
      return a;
    }
    ${createAudioPlayer.toString()}
    const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
    ${interpol.toString()}
    ${drawGear.toString()}
    ${detectArmorTheme.toString()}
    ${pose.toString()}
    const runGame = ${runGame.toString()};
  `;

  const html = `<!doctype html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(state.name)}</title>
<style>
  body{background:#0a1423;color:#eef5ff;font:16px system-ui,sans-serif;text-align:center;margin:15px}
  canvas{width:min(100%,960px);height:auto;border:1px solid #38506a;border-radius:8px}
  button{background:#1d3349;color:#eef5ff;padding:11px 14px;margin:4px;border:1px solid #55738b;border-radius:8px;touch-action:none;cursor:pointer}
  button:hover{border-color:#74e6bd;color:#74e6bd}
  p{color:#a3b2c6}
</style>
</head>
<body>
  <h1>${esc(state.name)}</h1>
  <p>收集星晶、穿越世界、擊敗闇世界敵人，再回到起點守衛。</p>
  <canvas id="game" width="640" height="400"></canvas>
  <div>
    <button data-k="a">◀</button>
    <button data-k="d">▶</button>
    <button data-k="w">跳躍</button>
    <button id="e">E 互動</button>
    <button id="f">F 攻擊</button>
    <button id="restart">重新開始</button>
  </div>
  <p id="msg">A/D 移動 · W/Space 跳躍 · E 互動 · F 攻擊</p>
  <small>Made with CAVEDU AI Game Development Lab v0.3</small>
  <script>
    const project = ${data};
    ${runtimeSrc}
    const game = runGame(document.getElementById('game'), project, s => document.getElementById('msg').textContent = s);
    document.querySelectorAll('[data-k]').forEach(b => {
      b.onpointerdown = e => { b.setPointerCapture(e.pointerId); game.press(b.dataset.k, true); };
      b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => game.press(b.dataset.k, false);
    });
    document.getElementById('e').onclick = game.interact;
    document.getElementById('f').onclick = game.attack;
    document.getElementById('restart').onclick = game.reset;
  <\/script>
</body>
</html>`;

  dl('cavedu-playable-game.html', html, 'text/html');
}
