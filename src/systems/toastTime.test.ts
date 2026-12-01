import { describe, expect, it } from 'vitest';
import { toastDuration } from './toastTime';

describe('toastDuration', () => {
  it('is one unit per line', () => {
    expect(toastDuration('Sound off', 1100)).toBe(1100);
    expect(toastDuration('a\nb\nc', 1100)).toBe(3300);
  });
  it('ignores a trailing newline and empty text', () => {
    expect(toastDuration('a\n', 1100)).toBe(1100);
    expect(toastDuration('', 1100)).toBe(1100);
  });
});
