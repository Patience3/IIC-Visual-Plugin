import { describe, expect, it } from 'vitest';
import { contrast, focusOutline, imageNotes, textLens, textSize, tts } from '@iic/a-visual';
import { API_VERSION } from '@iic/core';
import {
  alerts,
  chunking,
  focusModes,
  motion,
  pageCheck,
  progress,
  readingMode,
  readingRuler,
  textSpacing,
  steps,
} from '@iic/b-cognitive';
import { MODULES } from '../src/modules';

describe('registered features', () => {
  it('registers Company A and Company B features in one toolbar', () => {
    expect(MODULES.map((module) => module.id)).toEqual([
      textSize.id,
      contrast.id,
      focusOutline.id,
      imageNotes.id,
      textLens.id,
      tts.id,
      readingMode.id,
      chunking.id,
      focusModes.id,
      textSpacing.id,
      motion.id,
      alerts.id,
      pageCheck.id,
      progress.id,
      steps.id,
      readingRuler.id,
    ]);
  });

  it('every feature matches the shared contract', () => {
    const ids = new Set<string>();
    for (const module of MODULES) {
      expect(module.apiVersion).toBe(API_VERSION);
      expect(ids.has(module.id)).toBe(false);
      ids.add(module.id);
      expect(typeof module.init).toBe('function');
      expect(typeof module.apply).toBe('function');
      expect(typeof module.teardown).toBe('function');
    }
  });
});
