import { $, on, dl, slider, bindRange, base, setupHiDPI } from '../core/utils.js?v=20261229-u5';
import { sampleWave, renderSamples, encodeWAV, createAudioPlayer } from '../core/audio-synth.js?v=20261229-u5';

export function renderAudio(ctx) {
  const { state, persist, status, controls, setLab, setCleanup } = ctx;
  const g = setupHiDPI($('#cv'), 640, 400);
  const player = createAudioPlayer();

  controls(`
    <h3>8-bit 合成器</h3>
    <label>波形
      <select id="wave">
        ${['sine', 'square', 'triangle', 'sawtooth'].map((w) => `<option ${w === state.audio.wave ? 'selected' : ''}>${w}</option>`).join('')}
      </select>
    </label>
    ${slider('freq', '音高 Hz', 100, 1600, 5, state.audio.freq)}
    ${slider('duration', '時長秒', 0.05, 1.5, 0.05, state.audio.duration)}
    <button id="play" class="primary">播放音效</button>
    <div class="row">
      <button id="coin">星晶預設</button>
      <button id="jumpfx">跳躍預設</button>
    </div>
    <button id="export">匯出 WAV / 44.1 kHz</button>
    <small>由振盪器數學波形與衰減包絡生成，並同步作為 Lab 12 遊戲事件音色。</small>
  `);

  function draw() {
    base(g);
    g.strokeStyle = '#74e6bd';
    g.lineWidth = 2;
    g.beginPath();
    const span = Math.min(state.audio.duration, 5 / state.audio.freq);
    for (let x = 0; x < 640; x++) {
      const t = (x / 640) * span;
      const y = 200 - sampleWave(t, state.audio.wave, state.audio.freq, state.audio.duration) * 280;
      if (x === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
    status(`${state.audio.wave} · ${state.audio.freq} Hz · ${state.audio.duration.toFixed(2)} 秒`);
  }

  on('wave', (e) => { state.audio.wave = e.target.value; persist(); draw(); }, 'change');
  ['freq', 'duration'].forEach((k) => {
    bindRange(k, (v) => { state.audio[k] = v; draw(); }, persist);
  });

  on('play', async () => {
    try {
      await player.play(state.audio.wave, state.audio.freq, state.audio.duration);
    } catch (e) {
      status('此瀏覽器音訊不可用：' + e.message);
    }
  });
  on('coin', () => { state.audio = { wave: 'triangle', freq: 880, duration: 0.18 }; persist(); setLab(8); });
  on('jumpfx', () => { state.audio = { wave: 'square', freq: 280, duration: 0.3 }; persist(); setLab(8); });
  on('export', () => {
    const wav = encodeWAV(renderSamples(state.audio.wave, state.audio.freq, state.audio.duration));
    dl('effect.wav', wav, 'audio/wav');
    status('已匯出 effect.wav（44.1 kHz / 16-bit PCM）');
  });

  setCleanup(() => player.close());
  draw();
}
