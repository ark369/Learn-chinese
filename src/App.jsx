import React, { useState, useEffect } from 'react';
import { Home, Users, Music, BookOpen, ShieldCheck, ArrowLeftRight } from 'lucide-react';
import curriculum from './data/curriculum.json';
import ProfilePicker from './components/ProfilePicker';
import VillageHub from './components/VillageHub';
import QuestPlayer from './components/QuestPlayer';
import CoopDimSum from './components/CoopDimSum';
import SoundboardView from './components/SoundboardView';
import WordBookView from './components/WordBookView';
import ParentCorner from './components/ParentCorner';
import {
  DEFAULT_STATE,
  loadState,
  saveState,
  todayIso,
  getWeeklyActiveCount,
  getTotalFamilyLanterns,
  recordWordPractice,
  getDisplayName,
} from './utils/storage';
import { playSfx } from './utils/audio';
import { assetUrl } from './utils/assets';

export default function App() {
  const [state, setState] = useState(() => loadState());
  // view: 'picker' | 'village' | 'quest' | 'coop' | 'soundboard' | 'wordbook' | 'parent'
  const [view, setView] = useState(() => (loadState().activeProfileId ? 'village' : 'picker'));
  const [activeRealmId, setActiveRealmId] = useState(null);

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [view, activeRealmId]);

  const activeProfile =
    state.profiles.find((p) => p.id === state.activeProfileId) || state.profiles[0];

  const totalFamilyLanterns = getTotalFamilyLanterns(state);
  const weeklyActiveDays = getWeeklyActiveCount(state.family.activeDates);

  const touchFamilyActiveToday = (prev) => {
    const today = todayIso();
    const dates = prev.family.activeDates || [];
    if (dates.includes(today)) return prev.family;
    return {
      ...prev.family,
      activeDates: [...dates.slice(-29), today],
    };
  };

  const handleSelectProfile = (profileId) => {
    setState((prev) => ({
      ...prev,
      activeProfileId: profileId,
    }));
    setView('village');
  };

  const handleRecordWord = (wordId, wasCorrect) => {
    setState((prev) => ({
      ...prev,
      family: touchFamilyActiveToday(prev),
      profiles: prev.profiles.map((p) =>
        p.id === activeProfile.id ? recordWordPractice(p, wordId, wasCorrect) : p
      ),
    }));
  };

  const handleStageComplete = (realmId, stageIndex) => {
    setState((prev) => ({
      ...prev,
      family: touchFamilyActiveToday(prev),
      profiles: prev.profiles.map((p) => {
        if (p.id !== activeProfile.id) return p;
        const curr = p.realmProgress?.[realmId] || {
          stages: [false, false, false, false],
          completed: 0,
        };
        const nextStages = [...curr.stages];
        nextStages[stageIndex] = true;
        return {
          ...p,
          realmProgress: {
            ...p.realmProgress,
            [realmId]: { ...curr, stages: nextStages },
          },
        };
      }),
    }));
  };

  const handleQuestFinished = (realmId) => {
    setState((prev) => ({
      ...prev,
      family: touchFamilyActiveToday(prev),
      profiles: prev.profiles.map((p) => {
        if (p.id !== activeProfile.id) return p;
        const curr = p.realmProgress?.[realmId] || {
          stages: [true, true, true, true],
          completed: 0,
        };
        return {
          ...p,
          lanterns: (p.lanterns || 0) + 3,
          realmProgress: {
            ...p.realmProgress,
            [realmId]: {
              stages: [true, true, true, true],
              completed: (curr.completed || 0) + 1,
            },
          },
        };
      }),
    }));
  };

  const handleCompleteCoop = () => {
    setState((prev) => ({
      ...prev,
      family: {
        ...touchFamilyActiveToday(prev),
        coopCompleted: (prev.family.coopCompleted || 0) + 1,
      },
    }));
  };

  const handleUpdateProfile = (profileId, patch) => {
    setState((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) => (p.id === profileId ? { ...p, ...patch } : p)),
    }));
  };

  const handleCheckOffMission = (realmId) => {
    setState((prev) => ({
      ...prev,
      family: {
        ...touchFamilyActiveToday(prev),
        bonusLanterns: (prev.family.bonusLanterns || 0) + 2,
        completedMissions: [
          ...(prev.family.completedMissions || []),
          { realmId, date: todayIso() },
        ],
      },
    }));
  };

  const handleResetAll = () => {
    const fresh = structuredClone(DEFAULT_STATE);
    setState(fresh);
    setView('picker');
  };

  const activeRealm = curriculum.realms.find((r) => r.id === activeRealmId) || curriculum.realms[0];
  const activeAvatarImg = assetUrl(
    curriculum.zodiacAnimals.find((z) => z.id === activeProfile.avatarId)?.image ||
      '/images/guardian_rabbit.jpg'
  );

  return (
    <div className="app-shell">
      {view !== 'picker' && (
        <header className="top-nav">
          <button
            type="button"
            className="brand-btn"
            onClick={() => {
              playSfx('pop');
              setView('village');
            }}
          >
            <span className="brand-lantern" aria-hidden="true">🏮</span>
            <div>
              <div className="brand-title">Zodiac Lanterns</div>
              <div className="brand-sub zh" lang="zh-HK">生肖廣東話</div>
            </div>
          </button>

          <nav className="nav-actions" aria-label="Main navigation">
            <button
              type="button"
              className={`nav-pill ${view === 'village' ? 'active' : ''}`}
              onClick={() => {
                playSfx('pop');
                setView('village');
              }}
            >
              <Home size={16} /> Village
            </button>
            <button
              type="button"
              className={`nav-pill ${view === 'coop' ? 'active' : ''}`}
              onClick={() => {
                playSfx('pop');
                setView('coop');
              }}
            >
              <Users size={16} /> Co-Op
            </button>
            <button
              type="button"
              className={`nav-pill ${view === 'soundboard' ? 'active' : ''}`}
              onClick={() => {
                playSfx('pop');
                setView('soundboard');
              }}
            >
              <Music size={16} /> Tones &amp; Zodiac
            </button>
            <button
              type="button"
              className={`nav-pill ${view === 'wordbook' ? 'active' : ''}`}
              onClick={() => {
                playSfx('pop');
                setView('wordbook');
              }}
            >
              <BookOpen size={16} /> Word Book
            </button>
            <button
              type="button"
              className={`nav-pill ${view === 'parent' ? 'active' : ''}`}
              onClick={() => {
                playSfx('pop');
                setView('parent');
              }}
            >
              <ShieldCheck size={16} /> Parents
            </button>

            <button
              id="switch-profile-btn"
              type="button"
              className="profile-chip"
              title="Switch sibling profile"
              onClick={() => {
                playSfx('pop');
                setView('picker');
              }}
            >
              <span className="profile-chip-avatar">
                <img src={activeAvatarImg} alt={getDisplayName(activeProfile)} />
              </span>
              <span>{getDisplayName(activeProfile)}</span>
              <ArrowLeftRight size={14} />
            </button>
          </nav>
        </header>
      )}

      {view === 'picker' && (
        <ProfilePicker
          profiles={state.profiles}
          totalFamilyLanterns={totalFamilyLanterns}
          onSelectProfile={handleSelectProfile}
          onOpenCoop={() => setView('coop')}
          onOpenParent={() => setView('parent')}
        />
      )}

      {view === 'village' && (
        <VillageHub
          profile={activeProfile}
          totalFamilyLanterns={totalFamilyLanterns}
          weeklyActiveDays={weeklyActiveDays}
          onStartRealm={(realmId) => {
            setActiveRealmId(realmId);
            setView('quest');
          }}
          onOpenCoop={() => setView('coop')}
          onOpenSoundboard={() => setView('soundboard')}
          onOpenWordBook={() => setView('wordbook')}
        />
      )}

      {view === 'quest' && (
        <QuestPlayer
          key={`${activeProfile.id}-${activeRealm.id}`}
          realm={activeRealm}
          profile={activeProfile}
          onBack={() => setView('village')}
          onRecordWord={handleRecordWord}
          onStageComplete={handleStageComplete}
          onQuestFinished={handleQuestFinished}
        />
      )}

      {view === 'coop' && (
        <CoopDimSum
          onBack={() => setView(state.activeProfileId ? 'village' : 'picker')}
          onCompleteCoop={handleCompleteCoop}
        />
      )}

      {view === 'soundboard' && (
        <SoundboardView
          profile={activeProfile}
          onBack={() => setView('village')}
        />
      )}

      {view === 'wordbook' && (
        <WordBookView
          profile={activeProfile}
          onBack={() => setView('village')}
        />
      )}

      {view === 'parent' && (
        <ParentCorner
          state={state}
          onBack={() => setView(state.activeProfileId ? 'village' : 'picker')}
          onUpdateProfile={handleUpdateProfile}
          onCheckOffMission={handleCheckOffMission}
          onResetAll={handleResetAll}
        />
      )}
    </div>
  );
}
