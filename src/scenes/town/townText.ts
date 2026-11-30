import type { Ui } from '../../content/schema';
import { fillText } from '../../content/text';
import { weekday } from '../../systems/days';

function vars(ui: Ui, day: number): { day: number; weekday: string } {
  return { day, weekday: ui.town.weekdays[weekday(day)] ?? '' };
}

/** HUD line: "Day 3 · Wednesday". */
export function dayLabel(ui: Ui, day: number): string {
  return fillText(ui.town.day, vars(ui, day));
}

/** The toast after sleeping: the new day, plus what the rent did if it moved. */
export function sleepToast(ui: Ui, result: { day: number; rentCharged: number; paid: number; owed: number }): string {
  const lines = [fillText(ui.town.slept, vars(ui, result.day))];
  if (result.paid > 0) lines.push(fillText(ui.town.rentPaid, { amount: result.paid }));
  if (result.owed > 0 && (result.rentCharged > 0 || result.paid > 0)) lines.push(fillText(ui.town.rentOwed, { amount: result.owed }));
  return lines.join('\n');
}
