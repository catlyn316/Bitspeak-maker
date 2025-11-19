import { SoundParams } from '../types';

let audioContext: AudioContext | null = null;
let analyser: AnalyserNode | null = null;

export const getAudioContext = () => {
  if (!audioContext) {
    audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  return audioContext;
};

export const getAnalyser = () => {
  if (!analyser && audioContext) {
    analyser = audioContext.createAnalyser();
    analyser.fftSize = 2048;
  }
  return analyser;
};

// Play a single "blip"
// Modified to accept BaseAudioContext and Volume
const playTone = (ctx: BaseAudioContext, params: SoundParams, time: number, volume: number = 1.0, dest?: AudioNode) => {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const masterGain = ctx.createGain(); // Master volume for this node
  
  // Apply random variance to frequency for that "speaking" effect
  const randomDetune = (Math.random() - 0.5) * 2 * params.pitchVariance;
  const startFreq = Math.max(50, params.frequency + randomDetune);
  
  osc.type = params.waveType;
  osc.frequency.setValueAtTime(startFreq, time);
  
  // Pitch slide (Jump)
  if (params.pitchJump !== 0) {
    osc.frequency.linearRampToValueAtTime(Math.max(50, startFreq + params.pitchJump), time + params.attack + params.decay);
  }

  // Vibrato (using another oscillator)
  if (params.vibratoDepth > 0 && params.vibratoSpeed > 0) {
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = params.vibratoSpeed;
    lfoGain.gain.value = params.vibratoDepth;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    lfo.start(time);
    lfo.stop(time + params.attack + params.decay + params.release + 0.1);
  }

  // Envelope
  // Start at 0
  gain.gain.setValueAtTime(0, time);
  // Attack to 1 (or max vol)
  gain.gain.linearRampToValueAtTime(0.3, time + params.attack);
  // Decay to Sustain
  gain.gain.linearRampToValueAtTime(0.3 * params.sustain, time + params.attack + params.decay);
  // Release to 0
  gain.gain.linearRampToValueAtTime(0, time + params.attack + params.decay + params.release);

  // Master Volume Application
  masterGain.gain.value = volume;

  // Routing
  // osc -> envelope_gain -> master_gain -> destination/analyser
  osc.connect(gain);
  gain.connect(masterGain);

  if (dest) {
    masterGain.connect(dest);
  } else {
    // Live playback routing
    const mainAnalyser = getAnalyser();
    if (mainAnalyser && ctx instanceof AudioContext) {
      masterGain.connect(mainAnalyser);
      mainAnalyser.connect(ctx.destination);
    } else {
      masterGain.connect(ctx.destination);
    }
  }

  osc.start(time);
  osc.stop(time + params.attack + params.decay + params.release + 0.1);
};

// Simulate a character speaking a short phrase (3-6 blips)
export const playSpeech = (params: SoundParams, volume: number = 1.0) => {
  const ctx = getAudioContext();
  if (ctx.state === 'suspended') {
    ctx.resume();
  }

  const now = ctx.currentTime;
  const syllableCount = Math.floor(Math.random() * 4) + 3; // 3 to 6 syllables

  for (let i = 0; i < syllableCount; i++) {
    const syllableStart = now + (i * (params.speed / 1000));
    playTone(ctx, params, syllableStart, volume);
  }
};

// Play a single tone for previewing adjustments
export const playPreview = (params: SoundParams, volume: number = 1.0) => {
  const ctx = getAudioContext();
  if (ctx.state === 'suspended') {
    ctx.resume();
  }
  playTone(ctx, params, ctx.currentTime, volume);
};

// --- Download Logic ---

const writeString = (view: DataView, offset: number, string: string) => {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
};

const bufferToWav = (buffer: AudioBuffer) => {
  const numOfChan = buffer.numberOfChannels;
  const length = buffer.length * numOfChan * 2 + 44;
  const bufferArr = new ArrayBuffer(length);
  const view = new DataView(bufferArr);
  const channels = [];
  let sample;
  let offset = 0;
  let pos = 0;

  // write WAVE header
  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + buffer.length * numOfChan * 2, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numOfChan, true);
  view.setUint32(24, buffer.sampleRate, true);
  view.setUint32(28, buffer.sampleRate * 2 * numOfChan, true);
  view.setUint16(32, numOfChan * 2, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, 'data');
  view.setUint32(40, buffer.length * numOfChan * 2, true);

  // write interleaved data
  for (let i = 0; i < buffer.numberOfChannels; i++) {
    channels.push(buffer.getChannelData(i));
  }

  offset = 44;
  while (pos < buffer.length) {
    for (let i = 0; i < numOfChan; i++) {
      sample = Math.max(-1, Math.min(1, channels[i][pos])); // clamp
      sample = (0.5 + sample < 0 ? sample * 32768 : sample * 32767) | 0; // scale to 16-bit signed int
      view.setInt16(offset, sample, true);
      offset += 2;
    }
    pos++;
  }

  return new Blob([view], { type: 'audio/wav' });
};

export const downloadAudio = async (params: SoundParams, volume: number = 1.0) => {
  // 1. Create Offline Context (2 seconds is usually enough for a speech burst)
  const duration = 2.0;
  const sampleRate = 44100;
  const offlineCtx = new OfflineAudioContext(1, sampleRate * duration, sampleRate);

  // 2. Schedule sounds
  const syllableCount = 5; // Fixed count for a nice balanced export
  
  for (let i = 0; i < syllableCount; i++) {
    const syllableStart = i * (params.speed / 1000);
    // We pass offlineCtx as the context, so it schedules on the render graph
    playTone(offlineCtx, params, syllableStart, volume, offlineCtx.destination);
  }

  // 3. Render
  const renderedBuffer = await offlineCtx.startRendering();

  // 4. Encode to Wav
  const wavBlob = bufferToWav(renderedBuffer);

  // 5. Trigger Download
  const url = URL.createObjectURL(wavBlob);
  const a = document.createElement('a');
  a.style.display = 'none';
  a.href = url;
  a.download = `bitspeak_${Date.now()}.wav`;
  document.body.appendChild(a);
  a.click();
  
  // Cleanup
  setTimeout(() => {
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  }, 100);
};