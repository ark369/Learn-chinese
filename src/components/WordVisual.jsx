import React from 'react';
import { assetUrl } from '../utils/assets';

/**
 * Renders a word's bespoke watercolor illustration when available,
 * falling back cleanly to its emoji glyph.
 */
export default function WordVisual({ word, size = 'md' }) {
  if (!word) return null;

  if (word.image) {
    return (
      <span className={`word-visual-frame size-${size}`}>
        <img
          src={assetUrl(word.image)}
          alt={word.en || word.zh || ''}
          className="word-visual-img"
          loading="lazy"
        />
      </span>
    );
  }

  return (
    <span className={`word-visual-emoji size-${size}`} aria-hidden="true">
      {word.emoji}
    </span>
  );
}
