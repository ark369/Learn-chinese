import curriculum from '../data/curriculum.json';
import { assetUrl } from './assets';

let currentAudio = null;
let audioCtx = null;

function getAudioContext() {
  if (!audioCtx && typeof window !== 'undefined') {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

/**
 * Play a pre-generated Hong Kong Cantonese neural audio clip by ID.
 * Falls back cleanly to Web Speech zh-HK if a file is unavailable.
 */
export function playCantoneseAudio(audioId, { slow = false, fallbackText = '' } = {}) {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }

  const targetId = slow ? `${audioId}_slow` : audioId;
  const src = assetUrl(`/audio/${targetId}.mp3`);

  return new Promise((resolve) => {
    const audio = new Audio(src);
    currentAudio = audio;

    audio.onended = () => {
      if (currentAudio === audio) currentAudio = null;
      resolve(true);
    };

    audio.onerror = () => {
      // If slow variant missing, try normal clip at 0.78x playbackRate
      if (slow) {
        const normalAudio = new Audio(assetUrl(`/audio/${audioId}.mp3`));
        normalAudio.playbackRate = 0.78;
        currentAudio = normalAudio;
        normalAudio.onended = () => resolve(true);
        normalAudio.onerror = () => {
          speakFallback(fallbackText, 0.75);
          resolve(false);
        };
        normalAudio.play().catch(() => {
          speakFallback(fallbackText, 0.75);
          resolve(false);
        });
        return;
      }
      speakFallback(fallbackText, 0.95);
      resolve(false);
    };

    audio.play().catch(() => {
      speakFallback(fallbackText, slow ? 0.75 : 0.95);
      resolve(false);
    });
  });
}

function speakFallback(text, rate = 0.95) {
  if (!text || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'zh-HK';
    utter.rate = rate;
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore browser speech errors gracefully
  }
}

export function playRandomCheer() {
  const cheers = curriculum.cheers;
  const pick = cheers[Math.floor(Math.random() * cheers.length)];
  playCantoneseAudio(pick.id, { fallbackText: pick.zh });
  return pick;
}

/**
 * Gentle pentatonic Chinese chime sound effects via Web Audio API.
 */
export function playSfx(type = 'pop') {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  const playNote = (freq, startOffset, duration, gainPeak = 0.12) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now + startOffset);
    gain.gain.setValueAtTime(0.001, now + startOffset);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + startOffset + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + startOffset);
    osc.stop(now + startOffset + duration + 0.02);
  };

  if (type === 'correct') {
    // Warm C-major pentatonic rising chime (C5 -> E5 -> G5)
    playNote(523.25, 0, 0.18, 0.13);
    playNote(659.25, 0.09, 0.22, 0.13);
    playNote(783.99, 0.18, 0.34, 0.14);
  } else if (type === 'fanfare') {
    // Joyful festival pentatonic flourish (C5 D5 E5 G5 C6)
    playNote(523.25, 0, 0.16, 0.12);
    playNote(587.33, 0.09, 0.16, 0.12);
    playNote(659.25, 0.18, 0.18, 0.12);
    playNote(783.99, 0.28, 0.22, 0.13);
    playNote(1046.5, 0.4, 0.48, 0.15);
  } else if (type === 'gentle') {
    // Soft encouraging boop (never harsh buzzer!)
    playNote(329.63, 0, 0.16, 0.08);
    playNote(293.66, 0.1, 0.2, 0.07);
  } else {
    // Crisp wooden tap pop
    playNote(587.33, 0, 0.09, 0.09);
  }
}

/**
 * Simple client-side autocorrelation pitch detector (Hz) for the 9yo Tone Pitch Rider.
 */
export function detectPitchHz(buffer, sampleRate) {
  let rms = 0;
  for (let i = 0; i < buffer.length; i += 1) {
    rms += buffer[i] * buffer[i];
  }
  rms = Math.sqrt(rms / buffer.length);
  if (rms < 0.015) return -1;

  // Child & adult human voice range: ~110Hz to 580Hz
  const minLag = Math.floor(sampleRate / 580);
  const maxLag = Math.floor(sampleRate / 110);

  let bestLag = -1;
  let bestCorr = 0;

  for (let lag = minLag; lag <= maxLag && lag < buffer.length / 2; lag += 1) {
    let corr = 0;
    let energyA = 0;
    let energyB = 0;
    for (let i = 0; i < buffer.length - lag; i += 1) {
      corr += buffer[i] * buffer[i + lag];
      energyA += buffer[i] * buffer[i];
      energyB += buffer[i + lag] * buffer[i + lag];
    }
    const norm = Math.sqrt(energyA * energyB);
    if (norm > 0) {
      const score = corr / norm;
      if (score > bestCorr) {
        bestCorr = score;
        bestLag = lag;
      }
    }
  }

  if (bestCorr > 0.72 && bestLag > 0) {
    return sampleRate / bestLag;
  }
  return -1;
}
