export function sampleWave(t, wave = 'square', freq = 440, duration = 0.25) {
  const safeDur = Math.max(0.02, duration);
  const phase = t * freq;
  const frac = phase - Math.floor(phase);
  let v;
  if (wave === 'sine') v = Math.sin(phase * 2 * Math.PI);
  else if (wave === 'square') v = frac < 0.5 ? 1 : -1;
  else if (wave === 'triangle') v = 1 - 4 * Math.abs(frac - 0.5);
  else v = 2 * frac - 1;
  return v * Math.min(1, t / 0.012) * Math.max(0, 1 - t / safeDur) * 0.45;
}

export function renderSamples(wave, freq, duration, sampleRate = 44100) {
  const len = Math.max(1, Math.floor(sampleRate * Math.max(0.02, duration)));
  const arr = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    arr[i] = sampleWave(i / sampleRate, wave, freq, duration);
  }
  return arr;
}

export function encodeWAV(samples, sampleRate = 44100) {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const writeStr = (offset, s) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, buffer.byteLength - 8, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(44 + 2 * i, Math.round(s * 32767), true);
  }
  return buffer;
}

export function createAudioPlayer() {
  let ac = null;
  return {
    async play(wave, freq, duration, gain = 1) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) throw new Error('此瀏覽器不支援 Web Audio API');
      ac = ac || new AudioCtx();
      if (ac.state === 'suspended') await ac.resume();
      const s = renderSamples(wave, freq, duration, ac.sampleRate || 44100);
      if (gain !== 1) {
        for (let i = 0; i < s.length; i++) s[i] *= gain;
      }
      const buf = ac.createBuffer(1, s.length, ac.sampleRate || 44100);
      buf.copyToChannel(s, 0);
      const src = ac.createBufferSource();
      src.buffer = buf;
      src.connect(ac.destination);
      src.start();
    },
    close() {
      if (ac) {
        ac.close().catch(() => {});
        ac = null;
      }
    }
  };
}
