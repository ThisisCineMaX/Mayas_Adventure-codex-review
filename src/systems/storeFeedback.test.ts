import { describe, expect, it } from 'vitest';
import { buyFeedback, nudgeFeedback } from './storeFeedback';

describe('buyFeedback', () => {
  it('cash for a sale, deny + broke line when short, deny and no line when not stocked', () => {
    expect(buyFeedback({ ok: true, price: 5 })).toEqual({ sound: 'cash', line: null });
    expect(buyFeedback({ ok: false, reason: 'money' })).toEqual({ sound: 'deny', line: 'broke' });
    expect(buyFeedback({ ok: false, reason: 'notStocked' })).toEqual({ sound: 'deny', line: null });
  });
});

describe('nudgeFeedback', () => {
  it('cash and the bought line, deny and the broke line, deny and the no-nudge line (already bought, or none)', () => {
    expect(nudgeFeedback('ok')).toEqual({ sound: 'cash', line: 'nudgeBought' });
    expect(nudgeFeedback('money')).toEqual({ sound: 'deny', line: 'broke' });
    expect(nudgeFeedback('none')).toEqual({ sound: 'deny', line: 'noNudge' });
  });
});
