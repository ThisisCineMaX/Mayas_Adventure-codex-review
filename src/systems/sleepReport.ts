export type SleepResult = { day: number; rentCharged: number; paid: number; owed: number };
export type SleepLine = 'slept' | 'sleptBroke' | 'rentPaid' | 'rentOwed';

/** Which ui.town lines the morning toast shows. `money` is what Maya holds after the rent was taken. */
export function sleepLines(result: SleepResult, money: number): SleepLine[] {
  const lines: SleepLine[] = [money > 0 ? 'slept' : 'sleptBroke'];
  if (result.paid > 0) lines.push('rentPaid');
  if (result.owed > 0 && (result.rentCharged > 0 || result.paid > 0)) lines.push('rentOwed');
  return lines;
}
