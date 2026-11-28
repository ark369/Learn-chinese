import React from 'react';
import { Volume2, Users, BookOpen, Music, Sparkles, ArrowRight } from 'lucide-react';
import curriculum from '../data/curriculum.json';
import { playCantoneseAudio, playSfx } from '../utils/audio';
import { getDisplayName } from '../utils/storage';
import { assetUrl } from '../utils/assets';

const TRACK_GOAL = {
  age5: 'Today’s Goal: 5–8 min of listening, tapping & silly voice play!',
  age7: 'Today’s Goal: 10–12 min of radicals, word recipes & story reading!',
  age9: 'Today’s Goal: 15 min of tone mastery, Jyutping typing & Cantonese comics!',
};

export default function VillageHub({
  profile,
  totalFamilyLanterns,
  weeklyActiveDays,
  onStartRealm,
  onOpenCoop,
  onOpenSoundboard,
  onOpenWordBook,
}) {
  const upcomingZodiac = curriculum.zodiacAnimals.filter((z) => !z.playable);
  const festivalLit = Math.min(5, weeklyActiveDays);

  return (
    <main>
      {/* Shared Family Village Header */}
      <section className="village-hero">
        <img
          src={assetUrl('/images/zodiac_village_banner.jpg')}
          alt="Zodiac Lantern Village"
          className="village-hero-img"
        />
        <div className="village-hero-bar">
          <div className="village-hero-title">
            <h1>
              Welcome back, {getDisplayName(profile)}!{' '}
              <span className="zh" lang="zh-HK" style={{ color: 'var(--vermilion)' }}>
                早晨呀！
              </span>
            </h1>
            <p>{TRACK_GOAL[profile.track]}</p>
          </div>

          <div className="festival-meter" title="Play any 4+ days a week as a family to light up the festival!">
            <div>
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#8a5d07', textTransform: 'uppercase' }}>
                Weekly Family Festival
              </div>
              <div className="lantern-row" aria-label={`${festivalLit} of 5 weekly lanterns lit`}>
                {[0, 1, 2, 3, 4].map((i) => (
                  <span
                    key={i}
                    className={`lantern-icon ${i < festivalLit ? 'lit' : 'dim'}`}
                  >
                    🏮
                  </span>
                ))}
              </div>
            </div>
            <div style={{ borderLeft: '1.5px solid #e6c675', paddingLeft: 14, textAlign: 'center' }}>
              <div className="display-font" style={{ fontSize: '1.45rem', fontWeight: 700, color: 'var(--vermilion)' }}>
                {totalFamilyLanterns}
              </div>
              <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#7a5410' }}>
                Village Lanterns
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Playable Zodiac Realms */}
      <div className="section-header">
        <h2>
          Zodiac Guardian Realms · <span className="zh" lang="zh-HK">生肖王國</span>
        </h2>
        <span>All 3 siblings share the same weekly theme at their own pace</span>
      </div>

      <section className="realms-grid">
        {curriculum.realms.map((realm) => {
          const prog = profile.realmProgress?.[realm.id] || {
            stages: [false, false, false, false],
            completed: 0,
          };
          const stagesDone = prog.stages.filter(Boolean).length;
          const pct = Math.round((stagesDone / 4) * 100);

          return (
            <div key={realm.id} className="realm-card">
              <div className="realm-card-top">
                <div className="realm-avatar">
                  <img src={assetUrl(realm.image)} alt={`${realm.zodiacName} guardian`} />
                </div>
                <div>
                  <div className="realm-week-tag">
                    Realm {realm.week} · {realm.zodiacName} (<span className="zh" lang="zh-HK">{realm.zodiacZh}</span>)
                  </div>
                  <div className="realm-title-zh" lang="zh-HK">
                    {realm.titleZh}
                  </div>
                  <div className="realm-title-en">{realm.titleEn}</div>
                </div>
              </div>

              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--ink-secondary)', lineHeight: 1.4 }}>
                {realm.subtitle}
              </p>

              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '0.78rem',
                    fontWeight: 800,
                    color: 'var(--ink-muted)',
                    marginBottom: 4,
                  }}
                >
                  <span>Quest Progress</span>
                  <span>{stagesDone}/4 stages</span>
                </div>
                <div className="realm-progress-bar">
                  <div className="realm-progress-fill" style={{ width: `${pct}%` }} />
                </div>
              </div>

              <div className="realm-card-footer">
                <button
                  type="button"
                  className="btn btn-soft btn-sm"
                  aria-label={`Hear ${realm.zodiacName} greeting`}
                  onClick={() =>
                    playCantoneseAudio(`realm_${realm.id}_greeting`, {
                      fallbackText: realm.greetingZh,
                    })
                  }
                >
                  <Volume2 size={16} />
                  Hear Hello
                </button>

                <button
                  id={`start-realm-${realm.id}`}
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    playSfx('pop');
                    onStartRealm(realm.id);
                  }}
                >
                  {stagesDone === 4 ? 'Replay Quest' : 'Play Quest'}
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          );
        })}
      </section>

      {/* Bonus Family & Mastery Modes */}
      <section className="feature-strip">
        <button
          id="open-coop-tile"
          type="button"
          className="feature-tile"
          onClick={() => {
            playSfx('pop');
            onOpenCoop();
          }}
        >
          <span className="feature-icon">🥟</span>
          <h3>
            Sibling Co-Op: Dim Sum Express
          </h3>
          <p>
            Play together on one screen! Older sibling coaches the order in Cantonese while younger sibling serves the steamer!
          </p>
          <span style={{ color: 'var(--vermilion)', fontWeight: 800, fontSize: '0.9rem', display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
            <Users size={16} /> 2-Player Family Mode
          </span>
        </button>

        <button
          id="open-soundboard-tile"
          type="button"
          className="feature-tile"
          onClick={() => {
            playSfx('pop');
            onOpenSoundboard();
          }}
        >
          <span className="feature-icon">🎵</span>
          <h3>
            6-Tone &amp; 12-Zodiac Soundboard
          </h3>
          <p>
            Tap any of the 6 Cantonese tones, explore all 12 Zodiac animals, and unlock the 4 Jyutping Spy Letters!
          </p>
          <span style={{ color: 'var(--jade)', fontWeight: 800, fontSize: '0.9rem', display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
            <Music size={16} /> Interactive Audio Wall
          </span>
        </button>

        <button
          id="open-wordbook-tile"
          type="button"
          className="feature-tile"
          onClick={() => {
            playSfx('pop');
            onOpenWordBook();
          }}
        >
          <span className="feature-icon">🏮</span>
          <h3>
            My Lantern Word Book
          </h3>
          <p>
            Watch every Cantonese word grow from 🌱 Seed to 🌿 Sprout to 🏮 Glowing Lantern as you review!
          </p>
          <span style={{ color: 'var(--sky)', fontWeight: 800, fontSize: '0.9rem', display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
            <BookOpen size={16} /> {Object.keys(profile.wordsMastery || {}).length} / 48 words discovered
          </span>
        </button>
      </section>

      {/* Upcoming Zodiac Realms (7–12) — Tappable for Cantonese Audio Preview! */}
      <div className="section-header">
        <h2>
          Upcoming Zodiac Realms (7–12) · <span className="zh" lang="zh-HK">更多生肖朋友</span>
        </h2>
        <span>Tap any animal to hear its Cantonese name &amp; classifier!</span>
      </div>

      <section className="upcoming-grid">
        {upcomingZodiac.map((z) => (
          <button
            key={z.id}
            type="button"
            className="upcoming-tile"
            onClick={() => {
              playSfx('pop');
              playCantoneseAudio(`zodiac_${z.id}`, {
                fallbackText: `一${z.classifier}${z.colloquial}`,
              });
            }}
          >
            <span className="upcoming-emoji">{z.emoji}</span>
            <div className="zh" lang="zh-HK" style={{ fontSize: '1.15rem' }}>
              一{z.classifier}{z.zh}
            </div>
            {profile.showJyutping && (
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--sky)' }}>
                {z.colloquialJyutping}
              </div>
            )}
            <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)', marginTop: 3 }}>
              <Sparkles size={11} style={{ verticalAlign: '-1px' }} /> {z.upcomingTheme}
            </div>
          </button>
        ))}
      </section>
    </main>
  );
}
