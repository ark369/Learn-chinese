import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, Play, Volume2 } from 'lucide-react';
import { detectPitchHz, playCantoneseAudio, playSfx } from '../utils/audio';

/**
 * Echo Parrot (學舌鸚鵡) — Zero-pressure voice recording & playful playback!
 * Kids record themselves saying a Cantonese phrase and hear it right next to
 * the native HK audio (plus funny Baby Squeak / Giant Dragon speeds for 5yo!).
 */
export function EchoParrot({ phraseZh, phraseJyutping, audioId, showJyutping, allowFunnySpeeds = true }) {
  const [recording, setRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState(null);
  const [micError, setMicError] = useState('');
  const mediaRecRef = useRef(null);
  const chunksRef = useRef([]);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const startRecording = async () => {
    setMicError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        setAudioUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
        stream.getTracks().forEach((t) => t.stop());
      };
      mediaRecRef.current = rec;
      rec.start();
      setRecording(true);
      playSfx('pop');
    } catch {
      setMicError('Microphone not enabled — you can still practice aloud with the Cantonese speaker!');
    }
  };

  const stopRecording = () => {
    if (mediaRecRef.current && mediaRecRef.current.state !== 'inactive') {
      mediaRecRef.current.stop();
    }
    setRecording(false);
    playSfx('correct');
  };

  const playMine = (rate = 1) => {
    if (!audioUrl) return;
    const el = new Audio(audioUrl);
    el.playbackRate = rate;
    el.play().catch(() => {});
  };

  return (
    <div
      style={{
        background: 'var(--sky-soft)',
        border: '1.5px solid #bdd3ea',
        borderRadius: 20,
        padding: 18,
        marginTop: 18,
        textAlign: 'center',
      }}
    >
      <div style={{ fontWeight: 800, color: '#244d77', marginBottom: 6 }}>
        🦜 Echo Parrot — Speak &amp; Compare!
      </div>
      <div className="zh" lang="zh-HK" style={{ fontSize: '1.55rem', marginBottom: 4 }}>
        {phraseZh}
      </div>
      {showJyutping && (
        <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--sky)', marginBottom: 10 }}>
          {phraseJyutping}
        </div>
      )}

      <div className="audio-controls-row">
        <button
          type="button"
          className="btn btn-soft btn-sm"
          onClick={() => playCantoneseAudio(audioId, { fallbackText: phraseZh })}
        >
          <Volume2 size={16} />
          Hear Native HK
        </button>

        {!recording ? (
          <button type="button" className="btn btn-primary btn-sm" onClick={startRecording}>
            <Mic size={16} />
            Record My Voice
          </button>
        ) : (
          <button type="button" className="btn btn-gold btn-sm" onClick={stopRecording}>
            <Square size={15} />
            Stop Recording
          </button>
        )}
      </div>

      {audioUrl && (
        <div className="audio-controls-row" style={{ marginTop: 8 }}>
          <button type="button" className="btn btn-jade btn-sm" onClick={() => playMine(1)}>
            <Play size={15} /> Play Normal
          </button>
          {allowFunnySpeeds && (
            <>
              <button type="button" className="btn btn-soft btn-sm" onClick={() => playMine(1.38)}>
                🐭 Baby Squeak!
              </button>
              <button type="button" className="btn btn-soft btn-sm" onClick={() => playMine(0.76)}>
                🐲 Giant Dragon!
              </button>
            </>
          )}
        </div>
      )}

      {micError && (
        <p style={{ margin: '8px 0 0', fontSize: '0.85rem', color: 'var(--ink-secondary)' }}>
          {micError}
        </p>
      )}
    </div>
  );
}

/**
 * Live Web Audio Tone Pitch Rider for Age 9 Quest Master!
 * Plots the child's relative vocal pitch path (high/mid/low/rising/falling)
 * right over the target Cantonese tone contour.
 */
export function PitchRiderWidget({ targetWord, targetToneInfo }) {
  const [listening, setListening] = useState(false);
  const [points, setPoints] = useState([]);
  const [error, setError] = useState('');
  const rafRef = useRef(null);
  const streamRef = useRef(null);
  const ctxRef = useRef(null);

  const stopListening = () => {
    setListening(false);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (ctxRef.current) {
      ctxRef.current.close().catch(() => {});
      ctxRef.current = null;
    }
  };

  useEffect(() => () => stopListening(), []);

  const startListening = async () => {
    setError('');
    setPoints([]);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const Ctx = window.AudioContext || window.webkitAudioContext;
      const ctx = new Ctx();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      src.connect(analyser);

      streamRef.current = stream;
      ctxRef.current = ctx;
      setListening(true);

      const buf = new Float32Array(analyser.fftSize);
      const collected = [];
      const startTime = performance.now();

      const tick = () => {
        const elapsed = performance.now() - startTime;
        if (elapsed > 2600) {
          stopListening();
          playSfx('correct');
          return;
        }
        analyser.getFloatTimeDomainData(buf);
        const hz = detectPitchHz(buf, ctx.sampleRate);
        if (hz > 0) {
          // Convert Hz to semitones so child & adult voices normalize smoothly
          const semi = 12 * Math.log2(hz / 110);
          collected.push({ x: Math.min(280, (elapsed / 2600) * 260 + 20), semi });
          // Normalize Y within collected range
          const mean = collected.reduce((s, p) => s + p.semi, 0) / collected.length;
          const mapped = collected.map((p) => {
            const rel = p.semi - mean; // semitones relative to speaker center
            const y = Math.max(18, Math.min(132, 75 - rel * 9));
            return { x: p.x, y };
          });
          setPoints(mapped);
        }
        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
    } catch {
      setError('Microphone permission unavailable — listen & trace the lantern path with your hand instead!');
    }
  };

  const polylineStr = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return (
    <div className="pitch-canvas-box">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, flexWrap: 'wrap', gap: 8 }}>
        <strong style={{ fontSize: '0.96rem' }}>
          🏮 Voice Pitch Rider: Say <span className="zh" lang="zh-HK">{targetWord.zh}</span> ({targetWord.jyutping})
        </strong>
        <span
          className="jp-chip"
          style={{ background: targetToneInfo.bg, color: targetToneInfo.color }}
        >
          Tone {targetToneInfo.tone} · {targetToneInfo.name} ({targetToneInfo.chao})
        </span>
      </div>

      <svg viewBox="0 0 300 150" className="pitch-svg" aria-label="Live Cantonese pitch contour tracker">
        <line x1="15" y1="30" x2="285" y2="30" stroke="#e6dac8" strokeDasharray="5 5" />
        <line x1="15" y1="75" x2="285" y2="75" stroke="#e6dac8" strokeDasharray="5 5" />
        <line x1="15" y1="120" x2="285" y2="120" stroke="#e6dac8" strokeDasharray="5 5" />
        <text x="8" y="34" fontSize="10" fill="#847669">High</text>
        <text x="8" y="79" fontSize="10" fill="#847669">Mid</text>
        <text x="8" y="124" fontSize="10" fill="#847669">Low</text>

        {/* Target tone reference curve scaled to 300x150 */}
        <g transform="translate(40, 12) scale(2.2, 1.35)" opacity="0.35">
          <path
            d={targetToneInfo.path}
            fill="none"
            stroke={targetToneInfo.color}
            strokeWidth="7"
            strokeLinecap="round"
          />
        </g>

        {/* Live child voice trail */}
        {points.length > 1 && (
          <polyline
            fill="none"
            stroke="#e8a317"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={polylineStr}
          />
        )}
        {points.length > 0 && (
          <circle
            cx={points[points.length - 1].x}
            cy={points[points.length - 1].y}
            r="7"
            fill="#d94436"
          />
        )}
      </svg>

      <div className="audio-controls-row" style={{ marginBottom: 0 }}>
        <button
          type="button"
          className="btn btn-soft btn-sm"
          onClick={() => playCantoneseAudio(targetWord.id, { fallbackText: targetWord.zh })}
        >
          <Volume2 size={15} />
          Hear Model
        </button>

        {!listening ? (
          <button type="button" className="btn btn-primary btn-sm" onClick={startListening}>
            <Mic size={15} />
            Fly the Pitch Lantern (2.5s)
          </button>
        ) : (
          <button type="button" className="btn btn-gold btn-sm" onClick={stopListening}>
            <Square size={15} />
            Listening... Speak Now!
          </button>
        )}
      </div>

      {error && (
        <p style={{ margin: '8px 0 0', fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
          {error}
        </p>
      )}
    </div>
  );
}
