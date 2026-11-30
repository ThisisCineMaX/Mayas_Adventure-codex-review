import { describe, expect, it } from 'vitest';
import { findInteractTarget } from './interact';

const maya = { x: 100, y: 100 };
const sam = (dx: number, dy: number, id = 'samantha') => ({ id, x: maya.x + dx, y: maya.y + dy });

describe('findInteractTarget', () => {
  it('finds an NPC in range in the direction Maya faces', () => {
    expect(findInteractTarget(maya, 'right', [sam(20, 0)], 28)?.id).toBe('samantha');
  });

  it('ignores an NPC behind her', () => {
    expect(findInteractTarget(maya, 'left', [sam(20, 0)], 28)).toBeNull();
  });

  it('ignores an NPC out of range', () => {
    expect(findInteractTarget(maya, 'right', [sam(40, 0)], 28)).toBeNull();
  });

  it('picks the nearer of two NPCs in range', () => {
    expect(findInteractTarget(maya, 'down', [sam(0, 25, 'far'), sam(0, 12, 'near')], 28)?.id).toBe('near');
  });

  it('finds an NPC diagonally in front at 45°', () => {
    expect(findInteractTarget(maya, 'down', [sam(14, 14)], 28)?.id).toBe('samantha');
  });

  it('ignores an NPC exactly to the side', () => {
    expect(findInteractTarget(maya, 'up', [sam(20, 0)], 28)).toBeNull();
  });

  it('interact picks the nearest of NPCs and actions in front of Maya', () => {
    const npc = { ...sam(0, -24, 'landlady'), kind: 'npc' as const };
    const bed = { ...sam(6, -10, 'sleep'), kind: 'action' as const };
    const behind = { ...sam(0, 5, 'board'), kind: 'action' as const };
    expect(findInteractTarget(maya, 'up', [npc, bed, behind], 28)).toEqual(bed);
    expect(findInteractTarget(maya, 'up', [npc, behind], 28)).toEqual(npc);
  });
});
