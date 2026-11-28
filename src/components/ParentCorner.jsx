import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Lock, RotateCcw } from 'lucide-react';
import curriculum from '../data/curriculum.json';
import { playCantoneseAudio, playSfx } from '../utils/audio';

const AVATAR_OPTIONS = curriculum.zodiacAnimals.filter((z) => z.playable);

export default function ParentCorner({
  state,
  onBack,
  onUpdateProfile,
  onCheckOffMission,
  onResetAll,
}) {
  const [unlocked, setUnlocked] = useState(false);
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');

  const handleUnlock = (e) => {
    e.preventDefault();
    if (answer.trim() === '13') {
      playSfx('correct');
      setUnlocked(true);
      setError('');
    } else {
      setError('Try again! (Hint: 6 + 7 = 13)');
    }
  };

  if (!unlocked) {
    return (
      <main className="quest-shell" style={{ maxWidth: 500 }}>
        <div className="vocab-stage-card">
          <div style={{ fontSize: '2.8rem', marginBottom: 6 }}>
            <Lock size={44} color="var(--ink-secondary)" />
          </div>
          <h1 className="display-font" style={{ margin: '0 0 8px' }}>
            Parent Corner
          </h1>
          <p style={{ color: 'var(--ink-secondary)', marginBottom: 16 }}>
            Quick grown-up check so little fingers don’t accidentally change settings:
            <br />
            <strong>What is 6 + 7?</strong>
          </p>
          <form onSubmit={handleUnlock} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
            <input
              id="parent-gate-input"
              type="number"
              className="jyutping-input"
              style={{ maxWidth: 160 }}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="?"
            />
            {error && <div style={{ color: 'var(--vermilion)', fontWeight: 700 }}>{error}</div>}
            <div style={{ display: 'flex', gap: 10 }}>
              <button type="button" className="btn btn-soft" onClick={onBack}>
                Back
              </button>
              <button id="parent-gate-submit" type="submit" className="btn btn-primary">
                Unlock
              </button>
            </div>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main>
      <div className="quest-header">
        <button type="button" className="btn btn-soft btn-sm" onClick={onBack}>
          <ArrowLeft size={16} /> Done
        </button>
        <h1 className="display-font" style={{ margin: 0, fontSize: '1.5rem' }}>
          Parent Corner &amp; Family Settings
        </h1>
        <button
          type="button"
          className="btn btn-soft btn-sm"
          onClick={() => {
            if (window.confirm('Reset all local family progress on this device?')) {
              onResetAll();
            }
          }}
        >
          <RotateCcw size={15} /> Reset Data
        </button>
      </div>

      {/* Customize 3 Sibling Profiles */}
      <section className="surface-card" style={{ marginBottom: 22 }}>
        <h2 className="display-font" style={{ margin: '0 0 4px', fontSize: '1.25rem' }}>
          Customize Your Kids’ Profiles
        </h2>
        <p style={{ margin: '0 0 12px', color: 'var(--ink-secondary)', fontSize: '0.92rem' }}>
          Research tip: keep Jyutping <strong>OFF</strong> for your 5-year-old while English phonics cements, and <strong>ON</strong> for ages 7 &amp; 9.
        </p>

        <div className="parent-grid">
          {state.profiles.map((p) => {
            const mastered = Object.values(p.wordsMastery || {}).filter((m) => m.box >= 3).length;
            const seen = Object.keys(p.wordsMastery || {}).length;

            return (
              <div
                key={p.id}
                style={{
                  background: 'var(--paper-warm)',
                  borderRadius: 18,
                  padding: 16,
                  border: '1.5px solid var(--border-soft)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <span className={`age-badge ${p.track}`}>Age {p.age} Track</span>
                  <span style={{ fontWeight: 800, fontSize: '0.86rem' }}>🏮 {p.lanterns}</span>
                </div>

                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 800, marginBottom: 4 }}>
                  Child’s Name
                </label>
                <input
                  type="text"
                  className="parent-input"
                  maxLength={24}
                  value={p.name}
                  placeholder="Enter child's name"
                  onChange={(e) => onUpdateProfile(p.id, { name: e.target.value })}
                  onBlur={(e) => {
                    const trimmed = e.target.value.trim();
                    if (!trimmed) {
                      const defaults = {
                        kid5: 'Little Explorer',
                        kid7: 'Story Builder',
                        kid9: 'Quest Master',
                      };
                      onUpdateProfile(p.id, { name: defaults[p.id] || 'Explorer' });
                    } else if (trimmed !== e.target.value) {
                      onUpdateProfile(p.id, { name: trimmed });
                    }
                  }}
                />

                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 800, margin: '10px 0 4px' }}>
                  Zodiac Avatar
                </label>
                <select
                  className="parent-input"
                  value={p.avatarId}
                  onChange={(e) => onUpdateProfile(p.id, { avatarId: e.target.value })}
                >
                  {AVATAR_OPTIONS.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.emoji} {z.en} ({z.zh})
                    </option>
                  ))}
                </select>

                <div className="toggle-row" style={{ marginTop: 12 }}>
                  <span>Show Graphical Jyutping</span>
                  <input
                    type="checkbox"
                    checked={Boolean(p.showJyutping)}
                    onChange={(e) => onUpdateProfile(p.id, { showJyutping: e.target.checked })}
                  />
                </div>

                <div className="toggle-row">
                  <span>Default Slow Audio (🐢)</span>
                  <input
                    type="checkbox"
                    checked={Boolean(p.slowAudioDefault)}
                    onChange={(e) => onUpdateProfile(p.id, { slowAudioDefault: e.target.checked })}
                  />
                </div>

                <div style={{ marginTop: 10, fontSize: '0.84rem', color: 'var(--ink-secondary)', fontWeight: 700 }}>
                  Progress: {seen}/48 words met · {mastered} mastered
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Dinner Table Missions Check-In */}
      <section className="surface-card">
        <h2 className="display-font" style={{ margin: '0 0 4px', fontSize: '1.25rem' }}>
          🍽️ Family “Dinner Table Mission” Check-In
        </h2>
        <p style={{ margin: '0 0 14px', color: 'var(--ink-secondary)', fontSize: '0.92rem' }}>
          Whenever any of your kids uses one of these Cantonese phrases in real life at home, tap <strong>Heard It!</strong> to award <strong>+2 Family Village Lanterns</strong>!
        </p>

        <div className="choices-grid" style={{ maxWidth: '100%', margin: 0 }}>
          {curriculum.realms.map((r) => {
            const count = (state.family.completedMissions || []).filter(
              (m) => m.realmId === r.id
            ).length;
            return (
              <div
                key={r.id}
                style={{
                  background: 'var(--paper-warm)',
                  border: '1.5px solid var(--border-soft)',
                  borderRadius: 18,
                  padding: 16,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>
                    {r.emoji} {r.zodiacName} Mission
                  </strong>
                  {count > 0 && (
                    <span className="radical-pill" style={{ fontSize: '0.78rem' }}>
                      ✅ Heard {count}×
                    </span>
                  )}
                </div>
                <div className="zh" lang="zh-HK" style={{ fontSize: '1.25rem' }}>
                  {r.dinnerMission.zh}
                </div>
                <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--sky)' }}>
                  {r.dinnerMission.jyutping}
                </div>
                <div style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
                  {r.dinnerMission.en}
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 'auto', paddingTop: 6 }}>
                  <button
                    type="button"
                    className="btn btn-soft btn-sm"
                    onClick={() =>
                      playCantoneseAudio(`realm_${r.id}_mission`, {
                        fallbackText: r.dinnerMission.zh,
                      })
                    }
                  >
                    Hear Phrase
                  </button>
                  <button
                    type="button"
                    className="btn btn-jade btn-sm"
                    onClick={() => {
                      playSfx('fanfare');
                      onCheckOffMission(r.id);
                    }}
                  >
                    <CheckCircle2 size={15} />
                    Heard It! (+2 🏮)
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
