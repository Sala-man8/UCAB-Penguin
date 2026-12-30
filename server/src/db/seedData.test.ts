import { describe, expect, it } from 'vitest';
import { MINIGAME_REWARD_TOKENS } from '@ucab-penguin/shared';
import { INITIAL_CATALOG_ITEMS } from './seedData.js';

describe('INITIAL_CATALOG_ITEMS', () => {
  it('contains at least 6 immutable cosmetic items with non-empty fields', () => {
    expect(INITIAL_CATALOG_ITEMS.length).toBeGreaterThanOrEqual(6);
    expect(Object.isFrozen(INITIAL_CATALOG_ITEMS)).toBe(true);

    for (const item of INITIAL_CATALOG_ITEMS) {
      expect(Object.isFrozen(item)).toBe(true);
      expect(item.id.trim().length).toBeGreaterThan(0);
      expect(item.name.trim().length).toBeGreaterThan(0);
      expect(item.spriteKey.trim().length).toBeGreaterThan(0);
    }
  });

  it('has unique item IDs and unique sprite keys', () => {
    const ids = INITIAL_CATALOG_ITEMS.map((item) => item.id);
    const spriteKeys = INITIAL_CATALOG_ITEMS.map((item) => item.spriteKey);

    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(spriteKeys).size).toBe(spriteKeys.length);
  });

  it('uses positive integer prices that are multiples of MINIGAME_REWARD_TOKENS (5)', () => {
    expect(MINIGAME_REWARD_TOKENS).toBe(5);

    for (const item of INITIAL_CATALOG_ITEMS) {
      expect(Number.isInteger(item.priceTokens)).toBe(true);
      expect(item.priceTokens).toBeGreaterThan(0);
      expect(item.priceTokens % MINIGAME_REWARD_TOKENS).toBe(0);
    }
  });

  it('covers both outfit and accessory categories for Casa del Estudiante store', () => {
    const outfits = INITIAL_CATALOG_ITEMS.filter((item) => item.category === 'outfit');
    const accessories = INITIAL_CATALOG_ITEMS.filter((item) => item.category === 'accessory');

    expect(outfits.length).toBeGreaterThanOrEqual(3);
    expect(accessories.length).toBeGreaterThanOrEqual(3);
  });
});
