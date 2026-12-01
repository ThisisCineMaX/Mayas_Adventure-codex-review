import type { Ui } from '../../content/schema';
import { fillText } from '../../content/text';
import { weekday } from '../../systems/days';
import { sleepLines, type SleepResult } from '../../systems/sleepReport';

function vars(ui: Ui, day: number): { day: number; weekday: string } {
  return { day, weekday: ui.town.weekdays[weekday(day)] ?? '' };
}

/** HUD line: "Day 3 · Wednesday". */
export function dayLabel(ui: Ui, day: number): string {
  return fillText(ui.town.day, vars(ui, day));
}

/** The toast after sleeping: the new day, plus what the rent did if it moved. */
export function sleepToast(ui: Ui, result: SleepResult, money: number): string {
  const text = {
    slept: fillText(ui.town.slept, vars(ui, result.day)),
    sleptBroke: fillText(ui.town.sleptBroke, vars(ui, result.day)),
    rentPaid: fillText(ui.town.rentPaid, { amount: result.paid }),
    rentOwed: fillText(ui.town.rentOwed, { amount: result.owed }),
  };
  return sleepLines(result, money)
    .map((line) => text[line])
    .join('\n');
}
