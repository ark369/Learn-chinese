import React, { useState } from 'react';
import { ArrowLeft, Volume2, Sparkles, RotateCcw } from 'lucide-react';
import curriculum from '../data/curriculum.json';
import { playCantoneseAudio, playRandomCheer, playSfx } from '../utils/audio';
import { assetUrl } from '../utils/assets';
import WordVisual from './WordVisual';

const OX_WORDS = curriculum.realms.find((r) => r.id === 'ox').words;
const WORD_MAP = Object.fromEntries(OX_WORDS.map((w) => [w.id, w]));

const CUSTOMER_IMAGES = {
  'Clever Rat': '/images/guardian_rat.jpg',
  'Baby Tiger': '/images/guardian_tiger.jpg',
  'Jade Rabbit': '/images/guardian_rabbit.jpg',
  'Sky Dragon': '/images/guardian_dragon.jpg',
  'Cozy Snake': '/images/guardian_snake.jpg',
};

export default function CoopDimSum({ onBack, onCompleteCoop }) {
  const [orderIdx, setOrderIdx] = useState(0);
  const [tray, setTray] = useState([]);
  const [feedback, setFeedback] = useState(null);
  const [completedAll, setCompletedAll] = useState(false);
  const [showEnglishHint, setShowEnglishHint] = useState(false);

  const orders = curriculum.coopOrders;
  const currentOrder = orders[orderIdx];
  const customerImg = CUSTOMER_IMAGES[currentOrder.customerName]
    ? assetUrl(CUSTOMER_IMAGES[currentOrder.customerName])
    : null;

  const handleTapDish = (word) => {
    playCantoneseAudio(word.id, { fallbackText: word.zh });
    if (tray.includes(word.id)) return;

    const isNeeded = currentOrder.targetItems.includes(word.id);
    if (isNeeded) {
      playSfx('correct');
      const nextTray = [...tray, word.id];
      setTray(nextTray);

      if (nextTray.length === currentOrder.targetItems.length) {
        const cheer = playRandomCheer();
        setFeedback({
          type: 'success',
          text: `${cheer.zh} (${cheer.en}) Amazing teamwork — order served!`,
        });
      } else {
        setFeedback({
          type: 'success',
          text: `Great! One more item on ${currentOrder.customerName}'s order!`,
        });
      }
    } else {
      playSfx('gentle');
      setFeedback({
        type: 'encourage',
        text: `Ooh, ${word.zh} (${word.en}) is yummy too — ask your Head Chef which dish the customer ordered!`,
      });
    }
  };

  const handleNextOrder = () => {
    if (completedAll) return;
    playSfx('pop');
    if (orderIdx + 1 < orders.length) {
      setOrderIdx((i) => i + 1);
      setTray([]);
      setFeedback(null);
      setShowEnglishHint(false);
    } else {
      playSfx('fanfare');
      setCompletedAll(true);
      onCompleteCoop();
    }
  };

  const resetGame = () => {
    setOrderIdx(0);
    setTray([]);
    setFeedback(null);
    setCompletedAll(false);
    setShowEnglishHint(false);
  };

  if (completedAll) {
    return (
      <main className="quest-shell">
        <div className="vocab-stage-card">
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 10 }}>
            <div className="profile-portrait" style={{ width: 112, height: 112 }}>
              <img src={assetUrl('/images/guardian_ox.jpg')} alt="Chef Ox" />
            </div>
          </div>
          <h1 className="display-font" style={{ margin: '0 0 8px' }}>
            Dim Sum Champions! <span className="zh" lang="zh-HK" style={{ color: 'var(--vermilion)' }}>好叻呀！</span>
          </h1>
          <p style={{ fontSize: '1.05rem', color: 'var(--ink-secondary)', maxWidth: 480, margin: '0 auto 20px' }}>
            Amazing sibling teamwork! You served every Zodiac customer and earned{' '}
            <strong>+2 Family Village Lanterns 🏮🏮</strong>!
          </p>
          <div className="audio-controls-row">
            <button type="button" className="btn btn-gold" onClick={resetGame}>
              <RotateCcw size={18} />
              Play Again (Switch Roles!)
            </button>
            <button type="button" className="btn btn-primary" onClick={onBack}>
              Back to Village
            </button>
          </div>
        </div>
      </main>
    );
  }

  const orderDone = tray.length === currentOrder.targetItems.length;

  return (
    <main className="quest-shell" style={{ maxWidth: 960 }}>
      <div className="quest-header">
        <button type="button" className="btn btn-soft btn-sm" onClick={onBack}>
          <ArrowLeft size={16} /> Back
        </button>
        <div className="display-font" style={{ fontSize: '1.25rem', fontWeight: 700 }}>
          🥟 Sibling Co-Op: Dim Sum Express · Order {orderIdx + 1} / {orders.length}
        </div>
        <span className="radical-pill">
          <Sparkles size={14} /> +2 🏮 Family Bonus
        </span>
      </div>

      <div className="coop-split">
        {/* Player 1: Older Sibling (7yo / 9yo) — Head Chef */}
        <section className="coop-chef-panel">
          <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#244e7a', textTransform: 'uppercase' }}>
            Player 1 · Head Chef (Age 7 or 9)
          </div>
          <h2 className="display-font" style={{ margin: '4px 0 12px', fontSize: '1.25rem' }}>
            Read &amp; Coach in Cantonese!
          </h2>

          <div
            style={{
              background: 'var(--card-surface)',
              borderRadius: 18,
              padding: 18,
              textAlign: 'center',
              border: '1.5px solid #c9dcef',
            }}
          >
            {customerImg ? (
              <div className="coop-customer-portrait">
                <img src={customerImg} alt={currentOrder.customerName} />
              </div>
            ) : (
              <div style={{ fontSize: '3.2rem', lineHeight: 1.1 }}>{currentOrder.customerEmoji}</div>
            )}
            <div style={{ fontWeight: 800, color: 'var(--ink-secondary)', marginBottom: 8 }}>
              {currentOrder.customerName} says:
            </div>
            <div className="zh" lang="zh-HK" style={{ fontSize: '1.5rem', marginBottom: 6 }}>
              {currentOrder.zh}
            </div>
            <div style={{ fontSize: '0.96rem', fontWeight: 800, color: 'var(--sky)', marginBottom: 12 }}>
              {currentOrder.jyutping}
            </div>

            <div className="audio-controls-row" style={{ margin: '6px 0 0' }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() =>
                  playCantoneseAudio(currentOrder.id, { fallbackText: currentOrder.zh })
                }
              >
                <Volume2 size={16} />
                Hear Customer
              </button>
              <button
                type="button"
                className="btn btn-soft btn-sm"
                onClick={() => setShowEnglishHint((v) => !v)}
              >
                {showEnglishHint ? 'Hide English' : 'Peek English'}
              </button>
            </div>

            {showEnglishHint && (
              <div style={{ marginTop: 10, fontSize: '0.92rem', color: 'var(--ink-secondary)' }}>
                “{currentOrder.en}”
              </div>
            )}
          </div>

          <p style={{ margin: '12px 0 0', fontSize: '0.88rem', color: '#2b537d', lineHeight: 1.45 }}>
            <strong>Coach Tip:</strong> Say the dish names out loud in Cantonese (without pointing!) so your teammate finds them on the cart!
          </p>
        </section>

        {/* Player 2: Younger Sibling (5yo) — Dim Sum Runner */}
        <section className="coop-runner-panel">
          <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#8a5d07', textTransform: 'uppercase' }}>
            Player 2 · Dim Sum Runner (Age 5)
          </div>
          <h2 className="display-font" style={{ margin: '4px 0 12px', fontSize: '1.25rem' }}>
            Tap the Dishes to Fill the Steamer!
          </h2>

          {/* Bamboo Steamer Tray */}
          <div
            style={{
              background: '#fffdf8',
              border: '2px dashed #dfb75f',
              borderRadius: 16,
              padding: '10px 14px',
              marginBottom: 14,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 12,
              minHeight: 62,
              flexWrap: 'wrap',
            }}
          >
            {tray.length === 0 ? (
              <span style={{ color: 'var(--ink-muted)', fontWeight: 700, fontSize: '0.9rem' }}>
                🧺 Bamboo steamer empty — tap {currentOrder.targetItems.length}{' '}
                {currentOrder.targetItems.length === 1 ? 'dish' : 'dishes'} below!
              </span>
            ) : (
              tray.map((id) => (
                <span
                  key={id}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  title={WORD_MAP[id].en}
                >
                  <WordVisual word={WORD_MAP[id]} size="xs" />
                  <span className="zh" lang="zh-HK" style={{ fontSize: '1.08rem' }}>
                    {WORD_MAP[id].zh}
                  </span>
                </span>
              ))
            )}
          </div>

          <div className="choices-grid coop-cart-grid" style={{ margin: 0, maxWidth: 'none' }}>
            {OX_WORDS.map((w) => {
              const picked = tray.includes(w.id);
              return (
                <button
                  key={w.id}
                  type="button"
                  className={`choice-btn ${picked ? 'correct' : ''}`}
                  style={{ minHeight: 118, padding: 12 }}
                  onClick={() => handleTapDish(w)}
                >
                  <WordVisual word={w} size="md" />
                  <span className="zh" lang="zh-HK" style={{ fontSize: '1.15rem' }}>
                    {w.zh}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {feedback && (
        <div className={`feedback-banner ${feedback.type}`} style={{ maxWidth: '100%' }}>
          <span>{feedback.text}</span>
          {orderDone && (
            <button type="button" className="btn btn-jade btn-sm" onClick={handleNextOrder}>
              {orderIdx + 1 < orders.length ? 'Next Customer →' : 'Finish Shift 🎉'}
            </button>
          )}
        </div>
      )}
    </main>
  );
}
