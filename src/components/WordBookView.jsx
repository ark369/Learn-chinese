import React, { useState } from 'react';
import { ArrowLeft, Volume2, Turtle } from 'lucide-react';
import curriculum from '../data/curriculum.json';
import { playCantoneseAudio } from '../utils/audio';
import { getDisplayName } from '../utils/storage';
import WordVisual from './WordVisual';

const ALL_WORDS = curriculum.realms.flatMap((realm) =>
  realm.words.map((word) => ({ ...word, realmId: realm.id, realmEmoji: realm.emoji, realmName: realm.zodiacName }))
);

function masteryMeta(entry) {
  if (!entry) return { label: 'New', icon: '⚪', bg: '#f2ece3', color: '#847669' };
  if (entry.box >= 3) return { label: 'Glowing Lantern', icon: '🏮', bg: '#fef6e1', color: '#9c6806' };
  if (entry.box === 2) return { label: 'Sprout', icon: '🌿', bg: '#e7f4ef', color: '#216b54' };
  return { label: 'Seed', icon: '🌱', bg: '#f6ede0', color: '#7a5a3a' };
}

export default function WordBookView({ profile, onBack }) {
  const [filterRealm, setFilterRealm] = useState('all');

  const filtered = filterRealm === 'all'
    ? ALL_WORDS
    : ALL_WORDS.filter((w) => w.realmId === filterRealm);

  const discovered = Object.keys(profile.wordsMastery || {}).length;
  const mastered = Object.values(profile.wordsMastery || {}).filter((m) => m.box >= 3).length;

  return (
    <main>
      <div className="quest-header">
        <button type="button" className="btn btn-soft btn-sm" onClick={onBack}>
          <ArrowLeft size={16} /> Back to Village
        </button>
        <h1 className="display-font" style={{ margin: 0, fontSize: '1.5rem' }}>
          🏮 {getDisplayName(profile)}’s Lantern Word Book
        </h1>
        <span className="radical-pill">
          {discovered} seen · {mastered} 🏮 mastered
        </span>
      </div>

      {/* Realm Filter Pills */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
        <button
          type="button"
          className={`nav-pill ${filterRealm === 'all' ? 'active' : ''}`}
          onClick={() => setFilterRealm('all')}
        >
          All Realms (48)
        </button>
        {curriculum.realms.map((r) => (
          <button
            key={r.id}
            type="button"
            className={`nav-pill ${filterRealm === r.id ? 'active' : ''}`}
            onClick={() => setFilterRealm(r.id)}
          >
            {r.emoji} {r.zodiacName}
          </button>
        ))}
      </div>

      <section className="wordbook-grid">
        {filtered.map((w) => {
          const entry = profile.wordsMastery?.[w.id];
          const badge = masteryMeta(entry);
          return (
            <div key={w.id} className="wordbook-card">
              <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.78rem' }}>{w.realmEmoji}</span>
                <span
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    padding: '2px 8px',
                    borderRadius: 999,
                    background: badge.bg,
                    color: badge.color,
                  }}
                >
                  {badge.icon} {badge.label}
                </span>
              </div>

              <WordVisual word={w} size="sm" />
              <div className="zh" lang="zh-HK" style={{ fontSize: '1.6rem' }}>
                {w.zh}
              </div>
              {profile.showJyutping && (
                <div style={{ fontSize: '0.84rem', fontWeight: 800, color: 'var(--sky)' }}>
                  {w.jyutping}
                </div>
              )}
              <div style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--ink-secondary)' }}>
                {w.en}
              </div>

              <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                <button
                  type="button"
                  className="btn btn-soft btn-sm"
                  style={{ padding: '6px 10px' }}
                  aria-label={`Listen to ${w.en}`}
                  onClick={() => playCantoneseAudio(w.id, { fallbackText: w.zh })}
                >
                  <Volume2 size={14} />
                </button>
                <button
                  type="button"
                  className="btn btn-soft btn-sm"
                  style={{ padding: '6px 10px' }}
                  aria-label={`Listen slowly to ${w.en}`}
                  onClick={() => playCantoneseAudio(w.id, { slow: true, fallbackText: w.zh })}
                >
                  <Turtle size={14} />
                </button>
              </div>
            </div>
          );
        })}
      </section>
    </main>
  );
}
