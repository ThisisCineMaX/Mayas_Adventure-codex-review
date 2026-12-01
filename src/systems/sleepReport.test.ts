import { describe, expect, it } from 'vitest';
import { sleepLines } from './sleepReport';

describe('sleepLines', () => {
  it('an ordinary night with money in pocket: just the new day', () => {
    expect(sleepLines({ day: 3, rentCharged: 0, paid: 0, owed: 0 }, 80)).toEqual(['slept']);
  });

  it('an ordinary night with empty pockets says broke', () => {
    expect(sleepLines({ day: 3, rentCharged: 0, paid: 0, owed: 0 }, 0)).toEqual(['sleptBroke']);
  });

  it('rent paid in full, money left: new day and the rent line, no debt line', () => {
    expect(sleepLines({ day: 8, rentCharged: 150, paid: 150, owed: 0 }, 50)).toEqual(['slept', 'rentPaid']);
  });

  it('rent paid in full to the last dollar: broke but no debt', () => {
    expect(sleepLines({ day: 8, rentCharged: 150, paid: 150, owed: 0 }, 0)).toEqual(['sleptBroke', 'rentPaid']);
  });

  it('rent partly paid: debt left shows owed', () => {
    expect(sleepLines({ day: 8, rentCharged: 150, paid: 40, owed: 110 }, 0)).toEqual(['sleptBroke', 'rentPaid', 'rentOwed']);
  });

  it('debt left with no money and nothing paid: broke and owed', () => {
    expect(sleepLines({ day: 8, rentCharged: 150, paid: 0, owed: 150 }, 0)).toEqual(['sleptBroke', 'rentOwed']);
  });

  it('old debt that did not move stays quiet', () => {
    expect(sleepLines({ day: 9, rentCharged: 0, paid: 0, owed: 110 }, 0)).toEqual(['sleptBroke']);
  });
});
