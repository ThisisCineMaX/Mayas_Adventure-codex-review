export type Feedback<L extends string> = { sound: 'cash' | 'deny'; line: L | null };

/** Which sound and which message a shop purchase result gets. `line` is a key under ui.shop (null = no message). */
export function buyFeedback(result: { ok: true; price: number } | { ok: false; reason: 'money' | 'notStocked' }): Feedback<'broke'> {
  if (result.ok) return { sound: 'cash', line: null };
  return { sound: 'deny', line: result.reason === 'money' ? 'broke' : null };
}

/** Which sound and which message buying a nudge gets. `line` is a key under ui.board (null = no message). */
export function nudgeFeedback(result: 'ok' | 'money' | 'none'): Feedback<'nudgeBought' | 'broke' | 'noNudge'> {
  if (result === 'ok') return { sound: 'cash', line: 'nudgeBought' };
  return { sound: 'deny', line: result === 'money' ? 'broke' : 'noNudge' };
}
