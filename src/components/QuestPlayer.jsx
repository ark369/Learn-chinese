import React, { useState, useMemo, useEffect } from 'react';
import {
  ArrowLeft,
  Volume2,
  Turtle,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import curriculum from '../data/curriculum.json';
import CantoText from './CantoText';
import { EchoParrot, PitchRiderWidget } from './PitchRiderGame';
import { playCantoneseAudio, playRandomCheer, playSfx } from '../utils/audio';
import { getDisplayName } from '../utils/storage';
import { assetUrl } from '../utils/assets';
import WordVisual from './WordVisual';

const TONE_MAP = Object.fromEntries(curriculum.tones.map((t) => [t.tone, t]));

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function normalizeJyutping(str) {
  return str.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function stripToneDigits(str) {
  return str.toLowerCase().replace(/[^a-z]/g, '');
}

function isSingleSyllableChecked(word) {
  if (!word.syllables || word.syllables.length !== 1) return false;
  const base = word.syllables[0].jp.replace(/[1-6]$/, '');
  return /[ptk]$/.test(base);
}

function isSingleSyllableSmooth(word) {
  if (!word.syllables || word.syllables.length !== 1) return false;
  const base = word.syllables[0].jp.replace(/[1-6]$/, '');
  return !/[ptk]$/.test(base);
}

function buildEarRounds(realm, track, wordsForSession) {
  if (track === 'age9') {
    return shuffle(curriculum.minimalPairs).slice(0, 4).map((mp) => {
      const pickA = Math.random() > 0.5;
      return {
        kind: 'minimalPair',
        mp,
        targetSide: pickA ? 'a' : 'b',
        targetAudioId: `${mp.id}_${pickA ? 'a' : 'b'}`,
        targetObj: pickA ? mp.a : mp.b,
      };
    });
  }

  const allWords = curriculum.realms.flatMap((r) => r.words);
  const singleCheckedPool = allWords.filter(isSingleSyllableChecked);
  const singleSmoothPool = allWords.filter(isSingleSyllableSmooth);

  const chosenWords = shuffle(wordsForSession).slice(0, track === 'age5' ? 4 : 5);
  return chosenWords.map((word, idx) => {
    if (track === 'age7' && idx === 2 && singleCheckedPool.length > 0 && singleSmoothPool.length > 0) {
      const askChecked = Math.random() > 0.45;
      const sampleWord = askChecked
        ? singleCheckedPool[Math.floor(Math.random() * singleCheckedPool.length)]
        : singleSmoothPool[Math.floor(Math.random() * singleSmoothPool.length)];
      return {
        kind: 'checkedPop',
        word: sampleWord,
        expectedChecked: askChecked,
      };
    }
    const distractors = shuffle(realm.words.filter((w) => w.id !== word.id)).slice(
      0,
      track === 'age5' ? 2 : 3
    );
    return {
      kind: 'listenPick',
      word,
      options: shuffle([word, ...distractors]),
    };
  });
}

function buildMasteryRounds(realm, track, wordsForSession) {
  if (track === 'age5') {
    return shuffle(wordsForSession).slice(0, 4).map((word) => {
      const distractors = shuffle(realm.words.filter((w) => w.id !== word.id)).slice(0, 2);
      return {
        kind: 'feedGuardian',
        word,
        options: shuffle([word, ...distractors]),
      };
    });
  }
  if (track === 'age7') {
    const rads = realm.radicalChallenges.slice(0, 2).map((rc) => ({
      kind: 'radical',
      challenge: rc,
    }));
    const recipes = realm.wordRecipes.slice(0, 2).map((wr) => ({
      kind: 'recipe',
      recipe: wr,
      options: shuffle([wr.b, ...wr.distractors]),
    }));
    return [...rads, ...recipes];
  }
  const typing = shuffle(realm.words).slice(0, 2).map((w) => ({
    kind: 'jyutpingType',
    word: w,
  }));
  const sentences = realm.sentenceForge.slice(0, 2).map((sf) => ({
    kind: 'sentenceForge',
    sf,
    shuffledTiles: shuffle(sf.tiles.map((text, i) => ({ id: `${i}-${text}`, text }))),
  }));
  return [...typing, ...sentences];
}

export default function QuestPlayer({
  realm,
  profile,
  onBack,
  onRecordWord,
  onStageComplete,
  onQuestFinished,
}) {
  const track = profile.track; // 'age5' | 'age7' | 'age9'
  const showJp = profile.showJyutping;

  const [stage, setStage] = useState(0); // 0: discover, 1: ear/tones, 2: mastery, 3: story, 4: celebration
  const [completedStages, setCompletedStages] = useState([false, false, false, false]);
  const [claimedThisRun, setClaimedThisRun] = useState(false);

  // Stage 1: Discovery card index
  const wordsForSession = useMemo(() => {
    if (track === 'age5') return realm.words.slice(0, 5);
    if (track === 'age7') return realm.words.slice(0, 6);
    return realm.words;
  }, [realm.words, track]);

  const [cardIdx, setCardIdx] = useState(0);

  // Stage 2: Ear & Tone rounds
  const [earRounds, setEarRounds] = useState(() => buildEarRounds(realm, track, wordsForSession));
  const [earIdx, setEarIdx] = useState(0);
  const [earStatus, setEarStatus] = useState(null); // { type, text, done }

  // Stage 3: Age-Adaptive Core Mastery Game
  const [masteryRounds, setMasteryRounds] = useState(() =>
    buildMasteryRounds(realm, track, wordsForSession)
  );
  const [masteryIdx, setMasteryIdx] = useState(0);
  const [masteryStatus, setMasteryStatus] = useState(null);
  const [typerVal, setTyperVal] = useState('');
  const [selectedTiles, setSelectedTiles] = useState([]);

  // Stage 4: Story & Riddle
  const [storyPage, setStoryPage] = useState(0);
  const [showStoryEn, setShowStoryEn] = useState(track === 'age5');
  const [riddleAnswered, setRiddleAnswered] = useState(null);

  // Scroll smoothly to top on stage switches
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [stage]);

  // Auto-play audio cleanly when switching discovery cards
  useEffect(() => {
    if (stage === 0 && wordsForSession[cardIdx]) {
      const w = wordsForSession[cardIdx];
      playCantoneseAudio(w.id, { slow: profile.slowAudioDefault, fallbackText: w.zh });
    }
  }, [stage, cardIdx, wordsForSession, profile.slowAudioDefault]);

  // Auto-play prompt audio on Stage 2 ear rounds
  useEffect(() => {
    if (stage === 1 && earRounds[earIdx]) {
      const r = earRounds[earIdx];
      if (r.kind === 'minimalPair') {
        playCantoneseAudio(r.targetAudioId, { fallbackText: r.targetObj.carrier });
      } else if (r.kind === 'checkedPop') {
        playCantoneseAudio(r.word.id, { fallbackText: r.word.zh });
      } else {
        playCantoneseAudio(`${r.word.id}_carrier`, { fallbackText: r.word.carrierZh });
      }
    }
  }, [stage, earIdx, earRounds]);

  // Auto-play prompt on Stage 3 for 5yo Feed Guardian & 9yo Jyutping Typer
  useEffect(() => {
    if (stage === 2 && masteryRounds[masteryIdx]) {
      const r = masteryRounds[masteryIdx];
      if (r.kind === 'feedGuardian' || r.kind === 'jyutpingType') {
        playCantoneseAudio(r.word.id, { fallbackText: r.word.zh });
      }
    }
  }, [stage, masteryIdx, masteryRounds]);

  // Auto-play story narration page
  useEffect(() => {
    if (stage === 3 && storyPage < realm.story.pages.length) {
      const p = realm.story.pages[storyPage];
      playCantoneseAudio(p.id, { fallbackText: p.zh });
    }
  }, [stage, storyPage, realm.story.pages]);

  const markStageDone = (stageIndex) => {
    setCompletedStages((prev) => {
      const next = [...prev];
      next[stageIndex] = true;
      return next;
    });
    onStageComplete(realm.id, stageIndex);
  };

  const handleSelectStage = (idx) => {
    playSfx('pop');
    setEarStatus(null);
    setMasteryStatus(null);
    setSelectedTiles([]);
    setTyperVal('');
    // If re-entering a finished stage, reset its round index so the child can play fresh from Round 1
    if (idx === 0 && (completedStages[0] || cardIdx >= wordsForSession.length - 1)) {
      setCardIdx(0);
    } else if (idx === 1 && (completedStages[1] || earIdx >= earRounds.length - 1)) {
      setEarIdx(0);
    } else if (idx === 2 && (completedStages[2] || masteryIdx >= masteryRounds.length - 1)) {
      setMasteryIdx(0);
    } else if (idx === 3 && (completedStages[3] || storyPage >= realm.story.pages.length)) {
      setStoryPage(0);
      setRiddleAnswered(null);
    }
    setStage(idx);
  };

  const handleReplayRealm = () => {
    playSfx('pop');
    setStage(0);
    setCompletedStages([false, false, false, false]);
    setClaimedThisRun(false);
    setCardIdx(0);
    setEarRounds(buildEarRounds(realm, track, wordsForSession));
    setEarIdx(0);
    setEarStatus(null);
    setMasteryRounds(buildMasteryRounds(realm, track, wordsForSession));
    setMasteryIdx(0);
    setMasteryStatus(null);
    setTyperVal('');
    setSelectedTiles([]);
    setStoryPage(0);
    setRiddleAnswered(null);
  };

  const advanceStage = (fromIndex) => {
    markStageDone(fromIndex);
    playSfx('pop');
    setEarStatus(null);
    setMasteryStatus(null);
    setSelectedTiles([]);
    setTyperVal('');
    if (fromIndex < 3) {
      setStage(fromIndex + 1);
    } else {
      if (claimedThisRun) return;
      setClaimedThisRun(true);
      playSfx('fanfare');
      playRandomCheer();
      onQuestFinished(realm.id);
      setStage(4);
    }
  };

  const STAGE_LABELS = [
    '1. Meet Words',
    track === 'age5' ? '2. Ear Play' : track === 'age7' ? '2. Tone & Pop' : '2. Tone Lab',
    track === 'age5' ? '3. Feed Guardian' : track === 'age7' ? '3. Radicals & Wok' : '3. Type & Forge',
    '4. Story & Speak',
  ];

  // ========================================================================
  // STAGE 4 COMPLETE — CELEBRATION & DINNER TABLE MISSION
  // ========================================================================
  if (stage === 4) {
    return (
      <main className="quest-shell">
        <div className="vocab-stage-card">
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}>
            <div className="profile-portrait" style={{ width: 120, height: 120 }}>
              <img src={assetUrl(realm.image)} alt={realm.zodiacName} />
            </div>
          </div>
          <h1 className="display-font" style={{ margin: '0 0 6px', fontSize: '2rem' }}>
            Quest Complete! <span className="zh" lang="zh-HK" style={{ color: 'var(--vermilion)' }}>好叻呀！</span>
          </h1>
          <p style={{ margin: '0 auto 14px', maxWidth: 500, color: 'var(--ink-secondary)', fontSize: '1.05rem' }}>
            {getDisplayName(profile)} helped <strong>{realm.zodiacName}</strong> and lit{' '}
            <strong>+3 Glowing Lanterns 🏮🏮🏮</strong> for the family village!
          </p>

          <div className="mission-card">
            <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#8f5d07', textTransform: 'uppercase' }}>
              🍽️ Tonight’s Family Dinner Table Mission
            </div>
            <div className="zh" lang="zh-HK" style={{ fontSize: '1.75rem', margin: '8px 0 4px' }}>
              {realm.dinnerMission.zh}
            </div>
            <div style={{ fontWeight: 800, color: 'var(--sky)', marginBottom: 8 }}>
              {realm.dinnerMission.jyutping}
            </div>
            <p style={{ margin: '0 auto 14px', maxWidth: 480, fontSize: '0.96rem', color: 'var(--ink-primary)' }}>
              {realm.dinnerMission.en}
            </p>
            <button
              type="button"
              className="btn btn-gold btn-sm"
              onClick={() =>
                playCantoneseAudio(`realm_${realm.id}_mission`, {
                  fallbackText: realm.dinnerMission.zh,
                })
              }
            >
              <Volume2 size={16} />
              Practice Tonight’s Mission
            </button>
          </div>

          <div className="audio-controls-row" style={{ marginTop: 22 }}>
            <button type="button" className="btn btn-soft" onClick={handleReplayRealm}>
              <RotateCcw size={17} /> Replay Realm
            </button>
            <button type="button" className="btn btn-primary btn-lg" onClick={onBack}>
              Return to Zodiac Village 🏮
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="quest-shell">
      {/* Quest Top Bar */}
      <div className="quest-header">
        <button type="button" className="btn btn-soft btn-sm" onClick={onBack}>
          <ArrowLeft size={16} /> Village
        </button>

        <div className="stage-stepper" role="navigation" aria-label="Quest stages">
          {STAGE_LABELS.map((label, idx) => (
            <button
              key={label}
              type="button"
              className={`stage-pill ${stage === idx ? 'current' : completedStages[idx] ? 'done' : ''}`}
              onClick={() => handleSelectStage(idx)}
            >
              {completedStages[idx] && <CheckCircle2 size={14} />}
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* ====================================================================
          STAGE 1: MEET THE WORDS (Interactive Discovery Cards)
         ==================================================================== */}
      {stage === 0 && (() => {
        const word = wordsForSession[cardIdx];
        const firstTone = TONE_MAP[word.syllables[0].tone];

        return (
          <section className="vocab-stage-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <span style={{ fontWeight: 800, color: 'var(--ink-muted)', fontSize: '0.88rem' }}>
                {realm.emoji} {realm.zodiacName} · Word {cardIdx + 1} of {wordsForSession.length}
              </span>
              {track !== 'age5' && (
                <span className="radical-pill">
                  Clue Badge: <span className="zh" lang="zh-HK">{word.radical}</span> ({word.radicalMeaning})
                </span>
              )}
            </div>

            <div className="vocab-emoji-hero">
              <WordVisual word={word} size="xl" />
            </div>

            <CantoText
              syllables={word.syllables}
              showJyutping={showJp}
              showToneArc={true}
              size="xl"
            />

            <div className="vocab-english">{word.en}</div>

            <div className="audio-controls-row">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => playCantoneseAudio(word.id, { fallbackText: word.zh })}
              >
                <Volume2 size={20} />
                Listen
              </button>
              <button
                type="button"
                className="btn btn-soft"
                onClick={() => playCantoneseAudio(word.id, { slow: true, fallbackText: word.zh })}
              >
                <Turtle size={19} />
                Slow
              </button>
            </div>

            {/* Context Carrier Phrase (Critical for Cantonese Level Tone Calibration!) */}
            <div className="carrier-box">
              <div>
                <div style={{ fontSize: '0.76rem', fontWeight: 800, color: 'var(--ink-muted)', textTransform: 'uppercase' }}>
                  Hear it in real Cantonese:
                </div>
                <div className="zh" lang="zh-HK" style={{ fontSize: '1.22rem', marginTop: 2 }}>
                  {word.carrierZh}
                </div>
                {showJp && (
                  <div style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--sky)' }}>
                    {word.carrierJyutping}
                  </div>
                )}
                <div style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
                  “{word.carrierEn}”
                </div>
              </div>
              <button
                type="button"
                className="btn btn-jade btn-sm"
                onClick={() =>
                  playCantoneseAudio(`${word.id}_carrier`, { fallbackText: word.carrierZh })
                }
              >
                <Volume2 size={16} />
                Phrase
              </button>
            </div>

            {/* Age-Tailored Pedagogical Insight */}
            {track === 'age5' ? (
              <div className="insight-strip">
                <span style={{ fontSize: '1.35rem' }}>🐦</span>
                <div>
                  <strong>Tone Flight Cue:</strong> Trace the colored line in the air!{' '}
                  {firstTone.kidCue}
                </div>
              </div>
            ) : (
              <div className="insight-strip">
                <span style={{ fontSize: '1.35rem' }}>{word.isChecked ? '⚡' : '💡'}</span>
                <div>
                  <strong>{word.isChecked ? 'Checked Tone Secret (-p/-t/-k):' : 'Cantonese Secret:'}</strong>{' '}
                  {word.funFact}
                </div>
              </div>
            )}

            <div className="audio-controls-row" style={{ marginTop: 22, justifyContent: 'space-between' }}>
              <button
                type="button"
                className="btn btn-soft"
                disabled={cardIdx === 0}
                style={{ opacity: cardIdx === 0 ? 0.45 : 1 }}
                onClick={() => setCardIdx((i) => Math.max(0, i - 1))}
              >
                ← Previous
              </button>

              {cardIdx + 1 < wordsForSession.length ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    onRecordWord(word.id, true);
                    playSfx('pop');
                    setCardIdx((i) => i + 1);
                  }}
                >
                  Next Word →
                </button>
              ) : (
                <button
                  id="finish-stage-1"
                  type="button"
                  className="btn btn-jade"
                  onClick={() => {
                    onRecordWord(word.id, true);
                    advanceStage(0);
                  }}
                >
                  Start {STAGE_LABELS[1]} <ArrowRight size={18} />
                </button>
              )}
            </div>
          </section>
        );
      })()}

      {/* ====================================================================
          STAGE 2: EAR & TONE PLAYGROUND (Stratified for Ages 5, 7, and 9!)
         ==================================================================== */}
      {stage === 1 && (() => {
        const round = earRounds[earIdx];

        const goNextEar = () => {
          setEarStatus(null);
          if (earIdx + 1 < earRounds.length) {
            setEarIdx((i) => i + 1);
          } else {
            advanceStage(1);
          }
        };

        // ---- 9YO: MINIMAL-PAIR TONE DETECTIVE + VOICE PITCH RIDER ----
        if (round.kind === 'minimalPair') {
          const { mp, targetSide, targetAudioId, targetObj } = round;
          const handlePickPair = (side) => {
            if (earStatus?.done) return;
            if (side === targetSide) {
              playSfx('correct');
              const cheer = playRandomCheer();
              setEarStatus({
                type: 'success',
                done: true,
                text: `${cheer.zh} That was ${targetObj.zh} (${targetObj.jyutping} — ${targetObj.en})!`,
              });
            } else {
              playSfx('gentle');
              setEarStatus({
                type: 'encourage',
                done: false,
                text: 'Close! Listen again to the pitch inside the carrier sentence.',
              });
            }
          };

          const practiceWord = wordsForSession[earIdx % wordsForSession.length];
          const practiceTone = TONE_MAP[practiceWord.syllables[0].tone];

          return (
            <section className="vocab-stage-card">
              <div style={{ fontWeight: 800, color: 'var(--ink-muted)', fontSize: '0.88rem', marginBottom: 6 }}>
                🎧 Minimal-Pair Tone Detective · Round {earIdx + 1} / {earRounds.length}
              </div>
              <h2 className="display-font" style={{ margin: '0 0 6px' }}>
                Which Cantonese word did you hear?
              </h2>
              <p style={{ margin: '0 0 14px', color: 'var(--ink-secondary)', fontSize: '0.94rem' }}>
                {mp.contrastLabel} — listen to the pitch inside the full sentence!
              </p>

              <button
                type="button"
                className="btn btn-primary"
                onClick={() => playCantoneseAudio(targetAudioId, { fallbackText: targetObj.carrier })}
              >
                <Volume2 size={20} />
                Play Mystery Sentence
              </button>

              <div className="choices-grid" style={{ maxWidth: 520 }}>
                {['a', 'b'].map((side) => {
                  const item = mp[side];
                  const isRight = earStatus?.done && side === targetSide;
                  return (
                    <button
                      key={side}
                      type="button"
                      className={`choice-btn ${isRight ? 'correct' : ''}`}
                      onClick={() => handlePickPair(side)}
                    >
                      <span className="choice-emoji">{item.emoji}</span>
                      <span className="zh" lang="zh-HK" style={{ fontSize: '2rem' }}>
                        {item.zh}
                      </span>
                      <span style={{ fontWeight: 800, color: TONE_MAP[item.tone].color }}>
                        {item.jyutping} · Tone {item.tone}
                      </span>
                      <span style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>
                        {item.en}
                      </span>
                    </button>
                  );
                })}
              </div>

              {earStatus && (
                <div className={`feedback-banner ${earStatus.type}`}>
                  <span>{earStatus.text}</span>
                  {earStatus.done && (
                    <button type="button" className="btn btn-jade btn-sm" onClick={goNextEar}>
                      {earIdx + 1 < earRounds.length ? 'Next Pair →' : 'Go to Stage 3 →'}
                    </button>
                  )}
                </div>
              )}

              {/* Bonus Live Voice Pitch Rider for 9yo */}
              <PitchRiderWidget targetWord={practiceWord} targetToneInfo={practiceTone} />
            </section>
          );
        }

        // ---- 7YO: FROZEN ENDING POP (入聲急煞車 — Checked Tones -p/-t/-k) ----
        if (round.kind === 'checkedPop') {
          const w = round.word;
          const isShort = round.expectedChecked;
          const handleCheckedGuess = (guessedChecked) => {
            if (earStatus?.done) return;
            if (guessedChecked === isShort) {
              playSfx('correct');
              onRecordWord(w.id, true);
              setEarStatus({
                type: 'success',
                done: true,
                text: isShort
                  ? `⚡ Spot on! ${w.zh} (${w.jyutping}) stops crisp & short with -p/-t/-k!`
                  : `🌊 Nice ear! ${w.zh} (${w.jyutping}) rings smoothly with no clipped stop!`,
              });
            } else {
              playSfx('gentle');
              setEarStatus({
                type: 'encourage',
                done: false,
                text: 'Listen super closely to the very end of the sound — does it stop short or ring smoothly?',
              });
            }
          };

          return (
            <section className="vocab-stage-card">
              <div style={{ fontWeight: 800, color: 'var(--ink-muted)', fontSize: '0.88rem', marginBottom: 6 }}>
                ⚡ Frozen Ending Pop (入聲急煞車) · Round {earIdx + 1} / {earRounds.length}
              </div>
              <h2 className="display-font" style={{ margin: '0 0 6px' }}>
                Does this Cantonese word stop SHORT or ring SMOOTH?
              </h2>
              <p style={{ margin: '0 0 14px', color: 'var(--ink-secondary)', fontSize: '0.94rem' }}>
                Cantonese checked tones (-p, -t, -k) freeze suddenly like hitting a drum!
              </p>

              <div className="audio-controls-row">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => playCantoneseAudio(w.id, { fallbackText: w.zh })}
                >
                  <Volume2 size={20} />
                  Hear “<span className="zh" lang="zh-HK">{w.zh}</span>”
                </button>
                <button
                  type="button"
                  className="btn btn-soft"
                  onClick={() => playCantoneseAudio(w.id, { slow: true, fallbackText: w.zh })}
                >
                  <Turtle size={18} /> Slow
                </button>
              </div>

              <div className="choices-grid" style={{ maxWidth: 520 }}>
                <button
                  type="button"
                  className={`choice-btn ${earStatus?.done && isShort ? 'correct' : ''}`}
                  onClick={() => handleCheckedGuess(true)}
                >
                  <span className="choice-emoji">⚡</span>
                  <strong className="display-font" style={{ fontSize: '1.15rem' }}>
                    Short Clipped Pop!
                  </strong>
                  <span style={{ fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
                    Ends cleanly in -p, -t, or -k
                  </span>
                </button>

                <button
                  type="button"
                  className={`choice-btn ${earStatus?.done && !isShort ? 'correct' : ''}`}
                  onClick={() => handleCheckedGuess(false)}
                >
                  <span className="choice-emoji">🌊</span>
                  <strong className="display-font" style={{ fontSize: '1.15rem' }}>
                    Smooth &amp; Ringing!
                  </strong>
                  <span style={{ fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
                    Flows smoothly at the end
                  </span>
                </button>
              </div>

              {earStatus && (
                <div className={`feedback-banner ${earStatus.type}`}>
                  <span>{earStatus.text}</span>
                  {earStatus.done && (
                    <button type="button" className="btn btn-jade btn-sm" onClick={goNextEar}>
                      Next →
                    </button>
                  )}
                </div>
              )}
            </section>
          );
        }

        // ---- 5YO & 7YO: CONTEXT-ANCHORED LISTEN & PICK ----
        const { word, options } = round;
        const handleListenPick = (opt) => {
          if (earStatus?.done) return;
          if (opt.id === word.id) {
            playSfx('correct');
            onRecordWord(word.id, true);
            const cheer = playRandomCheer();
            setEarStatus({
              type: 'success',
              done: true,
              text: `${cheer.zh} Yes! ${word.zh} = ${word.en}!`,
            });
          } else {
            playSfx('gentle');
            playCantoneseAudio(opt.id, { fallbackText: opt.zh });
            setEarStatus({
              type: 'encourage',
              done: false,
              text: `That one is ${opt.zh} (${opt.en}) — listen again and tap the match!`,
            });
          }
        };

        return (
          <section className="vocab-stage-card">
            <div style={{ fontWeight: 800, color: 'var(--ink-muted)', fontSize: '0.88rem', marginBottom: 6 }}>
              👂 Ear Play · Round {earIdx + 1} / {earRounds.length}
            </div>
            <h2 className="display-font" style={{ margin: '0 0 8px' }}>
              Listen to Cantonese &amp; tap the matching picture!
            </h2>

            <div className="audio-controls-row">
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={() =>
                  playCantoneseAudio(`${word.id}_carrier`, { fallbackText: word.carrierZh })
                }
              >
                <Volume2 size={22} />
                Hear Sentence
              </button>
              <button
                type="button"
                className="btn btn-soft"
                onClick={() => playCantoneseAudio(word.id, { slow: true, fallbackText: word.zh })}
              >
                <Turtle size={18} />
                Word Only
              </button>
            </div>

            <div className={`choices-grid ${options.length === 3 ? 'cols-3' : ''}`}>
              {options.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`choice-btn ${earStatus?.done && opt.id === word.id ? 'correct' : ''}`}
                  onClick={() => handleListenPick(opt)}
                >
                  <WordVisual word={opt} size="md" />
                  <span className="zh" lang="zh-HK" style={{ fontSize: '1.5rem' }}>
                    {opt.zh}
                  </span>
                  {track === 'age5' && (
                    <span style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
                      {opt.en}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {earStatus && (
              <div className={`feedback-banner ${earStatus.type}`}>
                <span>{earStatus.text}</span>
                {earStatus.done && (
                  <button type="button" className="btn btn-jade btn-sm" onClick={goNextEar}>
                    {earIdx + 1 < earRounds.length ? 'Next →' : 'Go to Stage 3 →'}
                  </button>
                )}
              </div>
            )}
          </section>
        );
      })()}

      {/* ====================================================================
          STAGE 3: AGE-TAILORED CORE MASTERY GAME
         ==================================================================== */}
      {stage === 2 && (() => {
        const round = masteryRounds[masteryIdx];
        const goNextMastery = () => {
          setMasteryStatus(null);
          setTyperVal('');
          setSelectedTiles([]);
          if (masteryIdx + 1 < masteryRounds.length) {
            setMasteryIdx((i) => i + 1);
          } else {
            advanceStage(2);
          }
        };

        // ---- 5YO: FEED / HELP THE ZODIAC GUARDIAN ----
        if (round.kind === 'feedGuardian') {
          const { word, options } = round;
          const handleGift = (opt) => {
            if (masteryStatus?.done) return;
            if (opt.id === word.id) {
              playSfx('correct');
              onRecordWord(word.id, true);
              const cheer = playRandomCheer();
              setMasteryStatus({
                type: 'success',
                done: true,
                text: `${cheer.zh} ${realm.zodiacName} loves ${word.zh} (${word.en})!`,
              });
            } else {
              playSfx('gentle');
              playCantoneseAudio(opt.id, { fallbackText: opt.zh });
              setMasteryStatus({
                type: 'encourage',
                done: false,
                text: `Haha, that's ${opt.en}! Tap Listen again to see what ${realm.zodiacName} wants!`,
              });
            }
          };

          return (
            <section className="vocab-stage-card">
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 14, marginBottom: 10 }}>
                <div className="realm-avatar" style={{ width: 84, height: 84, borderRadius: '50%' }}>
                  <img src={assetUrl(realm.image)} alt={realm.zodiacName} />
                </div>
                <div style={{ textAlign: 'left' }}>
                  <div style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--ink-muted)' }}>
                    Round {masteryIdx + 1} / {masteryRounds.length}
                  </div>
                  <h2 className="display-font" style={{ margin: '2px 0' }}>
                    Give {realm.zodiacName} the right card!
                  </h2>
                </div>
              </div>

              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={() => playCantoneseAudio(word.id, { fallbackText: word.zh })}
              >
                <Volume2 size={22} />
                Hear {realm.zodiacName} Ask!
              </button>

              <div className="choices-grid cols-3">
                {options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`choice-btn ${masteryStatus?.done && opt.id === word.id ? 'correct' : ''}`}
                    onClick={() => handleGift(opt)}
                  >
                    <WordVisual word={opt} size="lg" />
                    <span className="zh" lang="zh-HK" style={{ fontSize: '1.65rem' }}>
                      {opt.zh}
                    </span>
                  </button>
                ))}
              </div>

              {masteryStatus && (
                <div className={`feedback-banner ${masteryStatus.type}`}>
                  <span>{masteryStatus.text}</span>
                  {masteryStatus.done && (
                    <button type="button" className="btn btn-jade btn-sm" onClick={goNextMastery}>
                      {masteryIdx + 1 < masteryRounds.length ? 'Next Gift →' : 'Read the Story →'}
                    </button>
                  )}
                </div>
              )}
            </section>
          );
        }

        // ---- 7YO PART A: RADICAL DETECTIVE ----
        if (round.kind === 'radical') {
          const { challenge } = round;
          const handlePickChar = (ch) => {
            if (masteryStatus?.done) return;
            if (ch === challenge.correct) {
              playSfx('correct');
              const cheer = playRandomCheer();
              setMasteryStatus({
                type: 'success',
                done: true,
                text: `${cheer.zh} You spotted the ${challenge.radical} (${challenge.meaning}) clue inside ${ch}!`,
              });
            } else {
              playSfx('gentle');
              setMasteryStatus({
                type: 'encourage',
                done: false,
                text: `Look closely at the shape of ${challenge.radical} — can you find it hiding inside one of the characters?`,
              });
            }
          };

          return (
            <section className="vocab-stage-card">
              <div style={{ fontWeight: 800, color: 'var(--ink-muted)', fontSize: '0.88rem', marginBottom: 6 }}>
                🔎 Radical Detective (部首偵探) · Round {masteryIdx + 1} / {masteryRounds.length}
              </div>
              <div style={{ margin: '10px 0' }}>
                <span className="radical-pill" style={{ fontSize: '1.2rem', padding: '8px 18px' }}>
                  Clue Badge: <span className="zh" lang="zh-HK" style={{ fontSize: '1.6rem' }}>{challenge.radical}</span> = {challenge.meaning}
                </span>
              </div>
              <h2 className="display-font" style={{ margin: '6px 0 12px' }}>
                {challenge.prompt}
              </h2>

              <div className="choices-grid" style={{ maxWidth: 460 }}>
                {challenge.options.map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    className={`choice-btn ${masteryStatus?.done && ch === challenge.correct ? 'correct' : ''}`}
                    style={{ minHeight: 110 }}
                    onClick={() => handlePickChar(ch)}
                  >
                    <span className="zh" lang="zh-HK" style={{ fontSize: '3rem' }}>
                      {ch}
                    </span>
                  </button>
                ))}
              </div>

              {masteryStatus && (
                <div className={`feedback-banner ${masteryStatus.type}`}>
                  <span>{masteryStatus.text}</span>
                  {masteryStatus.done && (
                    <button type="button" className="btn btn-jade btn-sm" onClick={goNextMastery}>
                      Next Puzzle →
                    </button>
                  )}
                </div>
              )}
            </section>
          );
        }

        // ---- 7YO PART B: WORD RECIPE WOK ----
        if (round.kind === 'recipe') {
          const { recipe, options } = round;
          const handlePickIngredient = (ing) => {
            if (masteryStatus?.done) return;
            if (ing.zh === recipe.b.zh) {
              playSfx('correct');
              playCantoneseAudio(recipe.result.audioId, { fallbackText: recipe.result.zh });
              setMasteryStatus({
                type: 'success',
                done: true,
                text: `🍳 Sizzle! ${recipe.a.zh} + ${recipe.b.zh} = ${recipe.result.zh} (${recipe.result.jyutping} — ${recipe.result.en})!`,
              });
            } else {
              playSfx('gentle');
              setMasteryStatus({
                type: 'encourage',
                done: false,
                text: `Hmm, "${recipe.a.en} + ${ing.en}" sounds funny! Try another tile to make "${recipe.result.en}"`,
              });
            }
          };

          return (
            <section className="vocab-stage-card">
              <div style={{ fontWeight: 800, color: 'var(--ink-muted)', fontSize: '0.88rem', marginBottom: 6 }}>
                🍳 Word Recipe Wok (詞語大廚) · Round {masteryIdx + 1} / {masteryRounds.length}
              </div>
              <h2 className="display-font" style={{ margin: '0 0 8px' }}>
                Cook up the Cantonese word for “{recipe.result.en}”!
              </h2>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 14,
                  margin: '18px 0',
                  flexWrap: 'wrap',
                }}
              >
                <div className="word-tile selected">
                  <span lang="zh-HK">{recipe.a.zh}</span>
                  <div style={{ fontSize: '0.78rem', fontFamily: 'var(--font-body)', color: 'var(--ink-secondary)' }}>
                    {recipe.a.en}
                  </div>
                </div>
                <span className="display-font" style={{ fontSize: '2rem', color: 'var(--vermilion)' }}>
                  +
                </span>
                <div
                  className="word-tile"
                  style={{
                    borderStyle: 'dashed',
                    background: masteryStatus?.done ? 'var(--jade-soft)' : 'var(--paper-warm)',
                    minWidth: 88,
                  }}
                >
                  {masteryStatus?.done ? recipe.b.zh : '?'}
                  <div style={{ fontSize: '0.78rem', fontFamily: 'var(--font-body)', color: 'var(--ink-secondary)' }}>
                    {masteryStatus?.done ? recipe.b.en : 'pick below'}
                  </div>
                </div>
                <span className="display-font" style={{ fontSize: '2rem', color: 'var(--jade)' }}>
                  =
                </span>
                <div style={{ fontWeight: 800, fontSize: '1.15rem', color: 'var(--ink-primary)' }}>
                  {recipe.result.en}
                </div>
              </div>

              <div className="tile-bank">
                {options.map((opt) => (
                  <button
                    key={opt.zh}
                    type="button"
                    className="word-tile"
                    onClick={() => handlePickIngredient(opt)}
                  >
                    <span lang="zh-HK">{opt.zh}</span>
                    <div style={{ fontSize: '0.78rem', fontFamily: 'var(--font-body)', color: 'var(--ink-secondary)' }}>
                      {opt.en}
                    </div>
                  </button>
                ))}
              </div>

              {masteryStatus && (
                <div className={`feedback-banner ${masteryStatus.type}`}>
                  <span>{masteryStatus.text}</span>
                  {masteryStatus.done && (
                    <button type="button" className="btn btn-jade btn-sm" onClick={goNextMastery}>
                      {masteryIdx + 1 < masteryRounds.length ? 'Next Recipe →' : 'Read the Story →'}
                    </button>
                  )}
                </div>
              )}
            </section>
          );
        }

        // ---- 9YO PART A: JYUTPING SPEED TYPER ----
        if (round.kind === 'jyutpingType') {
          const w = round.word;
          const handleCheckTyping = (e) => {
            e.preventDefault();
            if (masteryStatus?.done) return;
            const exact = normalizeJyutping(typerVal) === normalizeJyutping(w.jyutping);
            const soundsRight = stripToneDigits(typerVal) === stripToneDigits(w.jyutping);
            if (exact || soundsRight) {
              playSfx('correct');
              onRecordWord(w.id, true);
              playCantoneseAudio(w.id, { fallbackText: w.zh });
              setMasteryStatus({
                type: 'success',
                done: true,
                text: exact
                  ? `⭐ Perfect Jyutping WITH tones: ${w.jyutping} (${w.zh})!`
                  : `🎉 Great spelling! With tones it’s ${w.jyutping} (${w.zh})!`,
              });
            } else {
              playSfx('gentle');
              setMasteryStatus({
                type: 'encourage',
                done: false,
                text: `Almost! Hint: starts with "${w.jyutping.slice(0, 2)}..." — tap Hear Word or Peek Jyutping!`,
              });
            }
          };

          return (
            <section className="vocab-stage-card">
              <div style={{ fontWeight: 800, color: 'var(--ink-muted)', fontSize: '0.88rem', marginBottom: 6 }}>
                ⌨️ Jyutping Speed Typer (粵拼打字) · Round {masteryIdx + 1} / {masteryRounds.length}
              </div>
              <h2 className="display-font" style={{ margin: '0 0 8px' }}>
                Type the Cantonese Jyutping!
              </h2>
              <p style={{ margin: '0 0 12px', color: 'var(--ink-secondary)', fontSize: '0.92rem' }}>
                Type letters with or without tone numbers (bonus star if you include tone digits!)
              </p>

              <div className="vocab-emoji-hero">
                <WordVisual word={w} size="lg" />
              </div>
              <div className="zh" lang="zh-HK" style={{ fontSize: '2.8rem', marginBottom: 4 }}>
                {w.zh}
              </div>
              <div style={{ fontWeight: 700, color: 'var(--ink-secondary)', marginBottom: 14 }}>
                {w.en}
              </div>

              <div className="audio-controls-row" style={{ marginTop: 0 }}>
                <button
                  type="button"
                  className="btn btn-soft btn-sm"
                  onClick={() => playCantoneseAudio(w.id, { fallbackText: w.zh })}
                >
                  <Volume2 size={16} /> Hear Word
                </button>
                <button
                  type="button"
                  className="btn btn-soft btn-sm"
                  onClick={() => setTyperVal(w.jyutping)}
                >
                  💡 Fill Hint ({w.jyutping})
                </button>
              </div>

              <form onSubmit={handleCheckTyping} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
                <input
                  type="text"
                  className="jyutping-input"
                  value={typerVal}
                  onChange={(e) => setTyperVal(e.target.value)}
                  placeholder="e.g. sik6 faan6"
                  autoComplete="off"
                />
                <button type="submit" className="btn btn-primary">
                  Check Jyutping
                </button>
              </form>

              {masteryStatus && (
                <div className={`feedback-banner ${masteryStatus.type}`}>
                  <span>{masteryStatus.text}</span>
                  {masteryStatus.done && (
                    <button type="button" className="btn btn-jade btn-sm" onClick={goNextMastery}>
                      Next Challenge →
                    </button>
                  )}
                </div>
              )}
            </section>
          );
        }

        // ---- 9YO PART B: CANTONESE SENTENCE FORGE ----
        const { sf, shuffledTiles } = round;

        const toggleTile = (tile) => {
          if (masteryStatus?.done) return;
          playSfx('pop');
          const exists = selectedTiles.find((t) => t.id === tile.id);
          const next = exists
            ? selectedTiles.filter((t) => t.id !== tile.id)
            : [...selectedTiles, tile];
          setSelectedTiles(next);

          if (next.length === sf.tiles.length) {
            const built = next.map((t) => t.text).join('');
            if (built === sf.tiles.join('')) {
              playSfx('correct');
              playCantoneseAudio(sf.audioId, { fallbackText: sf.zh });
              setMasteryStatus({
                type: 'success',
                done: true,
                text: `🎉 Authentic Cantonese! ${sf.tip}`,
              });
            } else {
              playSfx('gentle');
              setMasteryStatus({
                type: 'encourage',
                done: false,
                text: `Almost! Tap a tile to swap the order — tip: listen to the sentence first!`,
              });
            }
          }
        };

        return (
          <section className="vocab-stage-card">
            <div style={{ fontWeight: 800, color: 'var(--ink-muted)', fontSize: '0.88rem', marginBottom: 6 }}>
              🧩 Cantonese Sentence Forge (砌句子) · Round {masteryIdx + 1} / {masteryRounds.length}
            </div>
            <h2 className="display-font" style={{ margin: '0 0 6px' }}>
              Build this Cantonese sentence:
            </h2>
            <div style={{ fontSize: '1.22rem', fontWeight: 800, color: 'var(--vermilion)', marginBottom: 10 }}>
              “{sf.en}”
            </div>

            <button
              type="button"
              className="btn btn-soft btn-sm"
              onClick={() => playCantoneseAudio(sf.audioId, { fallbackText: sf.zh })}
            >
              <Volume2 size={16} /> Hear Sentence Clue
            </button>

            <div className="sentence-tray">
              {selectedTiles.length === 0 ? (
                <span style={{ color: 'var(--ink-muted)', fontWeight: 700 }}>
                  Tap tiles below in authentic Cantonese word order...
                </span>
              ) : (
                selectedTiles.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className="word-tile selected"
                    onClick={() => toggleTile(t)}
                  >
                    {t.text}
                  </button>
                ))
              )}
            </div>

            <div className="tile-bank">
              {shuffledTiles.map((tile) => {
                const used = Boolean(selectedTiles.find((t) => t.id === tile.id));
                return (
                  <button
                    key={tile.id}
                    type="button"
                    className="word-tile"
                    disabled={used}
                    style={{ opacity: used ? 0.35 : 1 }}
                    onClick={() => toggleTile(tile)}
                  >
                    {tile.text}
                  </button>
                );
              })}
            </div>

            {masteryStatus && (
              <div className={`feedback-banner ${masteryStatus.type}`}>
                <span>{masteryStatus.text}</span>
                {masteryStatus.done && (
                  <button type="button" className="btn btn-jade btn-sm" onClick={goNextMastery}>
                    {masteryIdx + 1 < masteryRounds.length ? 'Next Sentence →' : 'Read the Story →'}
                  </button>
                )}
              </div>
            )}
          </section>
        );
      })()}

      {/* ====================================================================
          STAGE 4: INTERACTIVE GRADED STORY + ECHO PARROT
         ==================================================================== */}
      {stage === 3 && (() => {
        const story = realm.story;
        const onRiddlePage = storyPage >= story.pages.length;

        if (!onRiddlePage) {
          const page = story.pages[storyPage];
          return (
            <section className="story-book">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
                <span style={{ fontWeight: 800, color: 'var(--ink-muted)', fontSize: '0.88rem' }}>
                  📖 <span className="zh" lang="zh-HK">{story.titleZh}</span> · {story.titleEn}
                </span>
                <span className="radical-pill">
                  Page {storyPage + 1} / {story.pages.length}
                </span>
              </div>

              <div className="story-scene">
                {Array.isArray(page.images) && page.images.length > 0 ? (
                  <div className="story-scene-gallery">
                    {page.images.map((imgPath, i) => (
                      <div key={i} className="story-scene-art">
                        <img src={assetUrl(imgPath)} alt={`${story.titleEn} scene ${i + 1}`} />
                      </div>
                    ))}
                  </div>
                ) : (
                  page.emoji
                )}
              </div>

              <p className="story-zh-line" lang="zh-HK">
                {page.zh}
              </p>

              {showJp && <p className="story-jp-line">{page.jyutping}</p>}

              {showStoryEn && <p className="story-en-line">“{page.en}”</p>}

              <div className="audio-controls-row">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => playCantoneseAudio(page.id, { fallbackText: page.zh })}
                >
                  <Volume2 size={20} />
                  Read Page Aloud
                </button>
                <button
                  type="button"
                  className="btn btn-soft btn-sm"
                  onClick={() => setShowStoryEn((v) => !v)}
                >
                  {showStoryEn ? 'Hide English' : 'Show English'}
                </button>
              </div>

              <div className="audio-controls-row" style={{ justifyContent: 'space-between', marginTop: 18 }}>
                <button
                  type="button"
                  className="btn btn-soft"
                  disabled={storyPage === 0}
                  style={{ opacity: storyPage === 0 ? 0.45 : 1 }}
                  onClick={() => setStoryPage((p) => Math.max(0, p - 1))}
                >
                  ← Previous Page
                </button>
                <button
                  type="button"
                  className="btn btn-jade"
                  onClick={() => {
                    playSfx('pop');
                    setStoryPage((p) => p + 1);
                  }}
                >
                  {storyPage + 1 < story.pages.length ? 'Next Page →' : 'Speak & Finish →'}
                </button>
              </div>
            </section>
          );
        }

        // Final Page: Echo Parrot + Story Riddle (for 7yo & 9yo) + Finish Quest!
        return (
          <section className="story-book">
            <h2 className="display-font" style={{ margin: '0 0 6px' }}>
              🎉 Almost Done! Speak &amp; Solve {realm.zodiacName}’s Riddle!
            </h2>

            <EchoParrot
              phraseZh={realm.dinnerMission.zh}
              phraseJyutping={realm.dinnerMission.jyutping}
              audioId={`realm_${realm.id}_mission`}
              showJyutping={showJp}
              allowFunnySpeeds={track !== 'age9'}
            />

            {track !== 'age5' && (
              <div style={{ marginTop: 22, textAlign: 'left', maxWidth: 560, marginInline: 'auto' }}>
                <div style={{ fontWeight: 800, marginBottom: 10, fontSize: '1.02rem' }}>
                  🧩 Story Riddle: {story.riddle.questionEn}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {story.riddle.options.map((opt, idx) => {
                    const picked = riddleAnswered === idx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        className={`choice-btn ${
                          picked ? (opt.correct ? 'correct' : 'try-again') : ''
                        }`}
                        style={{ minHeight: 54, padding: '12px 16px', alignItems: 'flex-start', textAlign: 'left' }}
                        onClick={() => {
                          setRiddleAnswered(idx);
                          if (opt.correct) {
                            playSfx('correct');
                            playRandomCheer();
                          } else {
                            playSfx('gentle');
                          }
                        }}
                      >
                        <span style={{ fontWeight: 700, fontSize: '0.96rem' }}>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="audio-controls-row" style={{ marginTop: 24 }}>
              <button
                id="complete-quest-btn"
                type="button"
                className="btn btn-gold btn-lg"
                onClick={() => advanceStage(3)}
              >
                <Sparkles size={20} />
                Claim +3 Village Lanterns 🏮
              </button>
            </div>
          </section>
        );
      })()}
    </main>
  );
}
