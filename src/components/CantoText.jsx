import React from 'react';
import curriculum from '../data/curriculum.json';

const TONE_MAP = Object.fromEntries(curriculum.tones.map((t) => [t.tone, t]));

export function ToneContourBadge({ tone, size = 50 }) {
  const info = TONE_MAP[tone] || TONE_MAP[1];
  const endY =
    tone === 1 ? 18 : tone === 2 ? 16 : tone === 3 ? 44 : tone === 4 ? 78 : tone === 5 ? 44 : 66;

  return (
    <span
      className="tone-contour-pill"
      style={{ backgroundColor: info.bg, borderColor: `${info.color}38` }}
      title={`Tone ${tone}: ${info.name} (${info.chao})`}
    >
      <svg
        viewBox="0 0 100 92"
        width={size}
        height={Math.round(size * 0.66)}
        className="tone-mini-svg"
        aria-label={`Tone ${tone}: ${info.name}`}
      >
        <line x1="8" y1="20" x2="92" y2="20" stroke="#d8cbb8" strokeWidth="3.5" strokeDasharray="5 5" />
        <line x1="8" y1="46" x2="92" y2="46" stroke="#d8cbb8" strokeWidth="3.5" strokeDasharray="5 5" />
        <line x1="8" y1="72" x2="92" y2="72" stroke="#d8cbb8" strokeWidth="3.5" strokeDasharray="5 5" />
        <path
          d={info.path}
          fill="none"
          stroke={info.color}
          strokeWidth="12"
          strokeLinecap="round"
        />
        <circle cx="86" cy={endY} r="8" fill={info.color} />
      </svg>
    </span>
  );
}

/**
 * Renders a Cantonese word in Hong Kong Traditional characters with optional
 * Graphical Jyutping and high-visibility color+contour visual tone arcs.
 */
export default function CantoText({
  syllables,
  showJyutping = true,
  showToneArc = true,
  size = 'xl',
}) {
  return (
    <div className="canto-word-display" lang="zh-HK">
      {syllables.map((syl, index) => {
        const toneInfo = TONE_MAP[syl.tone] || TONE_MAP[1];
        return (
          <div className="canto-syllable" key={`${syl.char}-${index}`}>
            {showToneArc && <ToneContourBadge tone={syl.tone} size={size === 'xl' ? 50 : 38} />}
            <span className={`canto-char size-${size}`}>{syl.char}</span>
            {showJyutping && (
              <span
                className="jp-chip"
                style={{
                  backgroundColor: toneInfo.bg,
                  color: toneInfo.color,
                }}
              >
                {syl.jp}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
