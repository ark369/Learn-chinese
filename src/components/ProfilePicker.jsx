import React from 'react';
import { Users, ShieldCheck, Volume2 } from 'lucide-react';
import curriculum from '../data/curriculum.json';
import { playCantoneseAudio, playSfx } from '../utils/audio';
import { getDisplayName } from '../utils/storage';
import { assetUrl } from '../utils/assets';

const TRACK_META = {
  age5: {
    label: 'Age 5 · Little Explorer',
    desc: 'Listen, tap & play! Pure audio, tone flight paths, and joyful stories.',
  },
  age7: {
    label: 'Age 7 · Story Builder',
    desc: 'Graphical Jyutping, radical clue badges, word recipes & graded stories.',
  },
  age9: {
    label: 'Age 9 · Quest Master',
    desc: 'Jyutping typing, tone pitch rider, Cantonese syntax & mystery stories.',
  },
};

export default function ProfilePicker({
  profiles,
  totalFamilyLanterns,
  onSelectProfile,
  onOpenCoop,
  onOpenParent,
}) {
  const getAvatarImg = (avatarId) => {
    const found = curriculum.zodiacAnimals.find((z) => z.id === avatarId);
    return assetUrl(found?.image || '/images/guardian_rabbit.jpg');
  };

  return (
    <main className="picker-page">
      <section className="hero-banner-wrap">
        <img
          src={assetUrl('/images/zodiac_village_banner.jpg')}
          alt="Zodiac Lantern Village illustrated panorama"
          className="hero-banner-img"
        />
        <div className="hero-banner-overlay">
          <h1>
            Zodiac Lanterns · <span className="zh" lang="zh-HK">生肖廣東話</span>
          </h1>
          <p>
            Explore the 12 Chinese Zodiac realms together — daily Cantonese quests tailored for ages 5, 7, and 9!
          </p>
        </div>
      </section>

      <h2 className="picker-heading">Who is playing today?</h2>
      <p className="picker-sub">
        Every quest lights up lanterns for your shared family village ({totalFamilyLanterns} 🏮 lit together!)
      </p>

      <div className="profiles-grid">
        {profiles.map((profile) => {
          const meta = TRACK_META[profile.track] || TRACK_META.age7;
          const displayName = getDisplayName(profile);
          const masteredCount = Object.values(profile.wordsMastery || {}).filter(
            (w) => w.box >= 3
          ).length;

          return (
            <button
              key={profile.id}
              id={`select-profile-${profile.id}`}
              type="button"
              className="profile-card"
              onClick={() => {
                playSfx('pop');
                playCantoneseAudio('word_rat_1', { fallbackText: '早晨' });
                onSelectProfile(profile.id);
              }}
            >
              <div className="profile-portrait">
                <img src={getAvatarImg(profile.avatarId)} alt={`${displayName} Zodiac avatar`} />
              </div>
              <div className="profile-name">{displayName}</div>
              <span className={`age-badge ${profile.track}`}>{meta.label}</span>
              <div className="profile-track-desc">{meta.desc}</div>
              <div className="profile-stats-row">
                <span>🏮 {profile.lanterns} lanterns</span>
                <span>⭐ {masteredCount} mastered</span>
              </div>
              <span className="btn btn-primary btn-sm" style={{ marginTop: 6, width: '100%' }}>
                Enter Village
              </span>
            </button>
          );
        })}
      </div>

      <div className="picker-footer-bar">
        <button
          id="open-coop-from-picker"
          type="button"
          className="btn btn-gold"
          onClick={() => {
            playSfx('pop');
            onOpenCoop();
          }}
        >
          <Users size={19} />
          Play Sibling Co-Op: Dim Sum Express
        </button>

        <button
          id="open-parent-from-picker"
          type="button"
          className="btn btn-soft"
          onClick={() => {
            playSfx('pop');
            onOpenParent();
          }}
        >
          <ShieldCheck size={19} />
          Parent Corner &amp; Names
        </button>

        <button
          type="button"
          className="btn btn-soft"
          onClick={() => {
            playCantoneseAudio('cheer_1', { fallbackText: '好叻呀！' });
          }}
        >
          <Volume2 size={19} />
          Test Cantonese Audio
        </button>
      </div>
    </main>
  );
}
