import React, { useState } from 'react';
import { ArrowLeft, Volume2 } from 'lucide-react';
import curriculum from '../data/curriculum.json';
import { ToneContourBadge } from './CantoText';
import { playCantoneseAudio, playSfx } from '../utils/audio';
import { assetUrl } from '../utils/assets';

export default function SoundboardView({ profile, onBack }) {
  const [toneMode, setToneMode] = useState('kid'); // 'kid' | 'classic'

  return (
    <main>
      <div className="quest-header">
        <button type="button" className="btn btn-soft btn-sm" onClick={onBack}>
          <ArrowLeft size={16} /> Back to Village
        </button>
        <h1 className="display-font" style={{ margin: 0, fontSize: '1.5rem' }}>
          🎵 6-Tone &amp; 12-Zodiac Soundboard
        </h1>
        <div style={{ width: 90 }} />
      </div>

      {/* Section 1: 6 Cantonese Tones Explorer */}
      <section className="surface-card" style={{ marginBottom: 24 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <h2 className="display-font" style={{ margin: '0 0 4px', fontSize: '1.3rem' }}>
              The 6 Cantonese Tones · <span className="zh" lang="zh-HK">廣東話六個聲調</span>
            </h2>
            <p style={{ margin: 0, color: 'var(--ink-secondary)', fontSize: '0.94rem' }}>
              Tap any tone card and trace the pitch path in the air with your finger!
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className={`btn btn-sm ${toneMode === 'kid' ? 'btn-primary' : 'btn-soft'}`}
              onClick={() => setToneMode('kid')}
            >
              Everyday Words
            </button>
            <button
              type="button"
              className={`btn btn-sm ${toneMode === 'classic' ? 'btn-primary' : 'btn-soft'}`}
              onClick={() => setToneMode('classic')}
            >
              Classic si1–si6
            </button>
          </div>
        </div>

        <div className="tones-grid">
          {curriculum.tones.map((t) => {
            const isKid = toneMode === 'kid';
            const displayChar = isKid ? t.kidWord : t.classicChar;
            const displayJp = isKid ? t.kidJyutping : t.classicJyutping;
            const displayMeaning = isKid ? t.kidMeaning : t.classicMeaning;
            const audioId = isKid ? t.audioId : t.classicAudioId;

            return (
              <button
                key={t.tone}
                type="button"
                className="tone-card"
                style={{ textAlign: 'left', borderColor: `${t.color}55` }}
                onClick={() => {
                  playCantoneseAudio(audioId, { fallbackText: displayChar });
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span
                    className="jp-chip"
                    style={{ backgroundColor: t.bg, color: t.color, fontSize: '0.88rem' }}
                  >
                    Tone {t.tone} · {t.chao}
                  </span>
                  <ToneContourBadge tone={t.tone} size={46} />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span className="zh" lang="zh-HK" style={{ fontSize: '2.5rem', color: t.color }}>
                    {displayChar}
                  </span>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '1.05rem' }}>
                      {isKid ? `${t.kidEmoji} ` : ''}
                      {displayMeaning}
                    </div>
                    {profile.showJyutping && (
                      <div style={{ fontWeight: 800, color: t.color, fontSize: '0.94rem' }}>
                        {displayJp}
                      </div>
                    )}
                    <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                      {t.name} ({t.zhName})
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    fontSize: '0.84rem',
                    color: 'var(--ink-secondary)',
                    background: 'var(--paper-warm)',
                    padding: '6px 10px',
                    borderRadius: 10,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <span>{t.kidCue}</span>
                  <Volume2 size={15} color={t.color} />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Section 2: 4 Jyutping Spy Letters (for 7yo & 9yo!) */}
      <section className="surface-card" style={{ marginBottom: 24 }}>
        <h2 className="display-font" style={{ margin: '0 0 4px', fontSize: '1.3rem' }}>
          🕵️ The 4 Jyutping Spy Letters (English Phonics Tricksters!)
        </h2>
        <p style={{ margin: '0 0 14px', color: 'var(--ink-secondary)', fontSize: '0.94rem' }}>
          Most Jyutping letters match English sounds — except these 4 sneaky spies! Tap to hear them:
        </p>

        <div className="choices-grid" style={{ maxWidth: '100%', margin: 0 }}>
          {curriculum.spyLetters.map((spy) => (
            <button
              key={spy.letter}
              type="button"
              className="choice-btn"
              style={{ alignItems: 'flex-start', textAlign: 'left', padding: 18, minHeight: 112 }}
              onClick={() => {
                playCantoneseAudio(spy.audioId, { fallbackText: spy.exampleZh });
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', justifyContent: 'space-between' }}>
                <span
                  className="display-font"
                  style={{
                    fontSize: '1.65rem',
                    fontWeight: 700,
                    background: 'var(--vermilion-soft)',
                    color: 'var(--vermilion-dark)',
                    padding: '2px 14px',
                    borderRadius: 12,
                  }}
                >
                  “{spy.letter}”
                </span>
                <span className="zh" lang="zh-HK" style={{ fontSize: '1.5rem' }}>
                  {spy.exampleZh}{' '}
                  <span style={{ fontSize: '0.95rem', color: 'var(--sky)', fontFamily: 'var(--font-body)' }}>
                    ({spy.exampleJyutping})
                  </span>
                </span>
              </div>
              <div style={{ fontWeight: 800, color: 'var(--jade-dark)', fontSize: '0.95rem' }}>
                Sounds like: {spy.soundsLike}
              </div>
              <div style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
                ⚠️ {spy.trap} · Example: {spy.exampleEn}
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Section 3: All 12 Chinese Zodiac Animals */}
      <section className="surface-card">
        <h2 className="display-font" style={{ margin: '0 0 4px', fontSize: '1.3rem' }}>
          🏮 The 12 Chinese Zodiac Wall · <span className="zh" lang="zh-HK">十二生肖</span>
        </h2>
        <p style={{ margin: '0 0 12px', color: 'var(--ink-secondary)', fontSize: '0.94rem' }}>
          Tap any Zodiac animal to hear it in natural Hong Kong Cantonese with its classifier (隻 vs. 條)!
        </p>

        <div className="zodiac-board-grid">
          {curriculum.zodiacAnimals.map((z) => (
            <button
              key={z.id}
              type="button"
              className="zodiac-tile"
              onClick={() => {
                playSfx('pop');
                playCantoneseAudio(`zodiac_${z.id}`, {
                  fallbackText: `一${z.classifier}${z.colloquial}`,
                });
              }}
            >
              <div style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--ink-muted)' }}>
                #{z.order}
              </div>
              {z.image ? (
                <div className="zodiac-tile-portrait">
                  <img src={assetUrl(z.image)} alt={z.en} />
                </div>
              ) : (
                <div style={{ fontSize: '2.5rem', margin: '6px 0' }}>{z.emoji}</div>
              )}
              <div className="zh" lang="zh-HK" style={{ fontSize: '1.35rem' }}>
                一<span style={{ color: 'var(--vermilion)' }}>{z.classifier}</span>
                {z.colloquial}
              </div>
              {profile.showJyutping && (
                <div style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--sky)' }}>
                  jat1 {z.classifierJyutping} {z.colloquialJyutping}
                </div>
              )}
              <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--ink-secondary)', marginTop: 2 }}>
                {z.en}
              </div>
            </button>
          ))}
        </div>
      </section>
    </main>
  );
}
