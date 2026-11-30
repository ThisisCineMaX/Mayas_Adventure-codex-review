import { describe, expect, it } from 'vitest';
import { buildContent, feetOriginY } from './registry';
import { validRaw } from './testFixtures';

describe('feetOriginY', () => {
  const hero = () => {
    const sprite = buildContent(validRaw()).sprites.get('hero');
    if (!sprite) throw new Error('fixture sprite missing');
    return sprite;
  };

  it('defaults to 2 px above the frame bottom (the placeholder soles)', () => {
    expect(feetOriginY(hero())).toBe(62 / 64);
  });

  it('uses feetY from the sprite layout when set', () => {
    expect(feetOriginY({ ...hero(), feetY: 48 })).toBe(48 / 64);
  });
});
