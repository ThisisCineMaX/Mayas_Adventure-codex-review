import { describe, expect, it } from 'vitest';
import { loadContent } from './registry';
import { findReferenceErrors } from './validate';

// Guards every real file in src/data/. A content edit is done when this passes.
describe('real content', () => {
  it('real content loads', () => {
    expect(() => loadContent()).not.toThrow();
  });

  it('real content has the hook data', () => {
    const db = loadContent();
    expect(db.shoots.get('samantha_hot_buns')?.pay).toEqual([0, 40, 90, 200]);
    expect(db.speakers['glorp']?.blip).toBe(110);
    expect(db.npcs.get('samantha')?.blip).toBe(700);
  });

  it('real content has no broken references', () => {
    expect(findReferenceErrors(loadContent())).toEqual([]);
  });
});
