import { describe, expect, it } from '@jest/globals';
import { computeDays, startingEntry } from '../balance';
import { dailyCostOn } from '../daily-cost';
import { addMonths, daysInMonth, makeDate } from '../dates';
import { CURRENCIES, formatMoney, formatShort, parseMoney } from '../money';
import { EMPTY_FILTER, filterEntries, summarize } from '../filter';
import { monthTotals } from '../totals';
import type { Entry, EntryType } from '../types';

let clock = 0;
function entry(date: string, type: EntryType, reais: number, description = ''): Entry {
  clock += 1;
  return {
    id: String(clock),
    type,
    amount: Math.round(reais * 100),
    description,
    date,
    tags: [],
    seriesId: null,
    createdAt: clock,
    updatedAt: clock,
  };
}

// August 2026 as in the reference screens: today is Aug 6, and the daily cost is R$ 1.705 a
// month, R$ 55 a day in a 31-day month.
const TODAY = '2026-08-06';
const DAILY = 170_500;
const august = [
  entry('2026-08-06', 'income', 932.84, 'Starting balance'),
  entry('2026-08-09', 'expense', 200),
  entry('2026-08-10', 'expense', 995),
  entry('2026-08-12', 'expense', 169.9),
  entry('2026-08-12', 'card', 556),
  entry('2026-08-15', 'expense', 100),
  entry('2026-08-20', 'expense', 170),
  entry('2026-08-20', 'card', 1443),
  entry('2026-08-25', 'expense', 750),
  entry('2026-08-27', 'expense', 99),
  entry('2026-08-30', 'income', 7800),
  entry('2026-08-30', 'expense', 309),
];

describe('dates', () => {
  it('knows real month lengths', () => {
    expect(daysInMonth(2026, 2)).toBe(28);
    expect(daysInMonth(2028, 2)).toBe(29);
    expect(daysInMonth(2026, 8)).toBe(31);
  });

  it('clamps monthly repeats to the last day of the month', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonths('2026-11-15', 3)).toBe('2027-02-15');
  });
});

describe('daily cost', () => {
  it('divides by the real number of days and spreads the leftover cents', () => {
    const total = 165_000; // R$ 1.650
    const aug = Array.from({ length: 31 }, (_, i) => dailyCostOn(makeDate(2026, 8, i + 1), total));
    const feb = Array.from({ length: 28 }, (_, i) => dailyCostOn(makeDate(2026, 2, i + 1), total));
    expect(aug.reduce((a, b) => a + b)).toBe(total);
    expect(feb.reduce((a, b) => a + b)).toBe(total);
    expect(aug[0]).toBe(5323); // R$ 53,23 on the first 18 days
    expect(aug[30]).toBe(5322); // R$ 53,22 on the rest
    expect(feb[27]).toBe(5892); // R$ 58,92, with the extra cent on earlier days
  });
});

describe('balance', () => {
  it('with no entries, starts today at 0 and takes the daily cost from today', () => {
    const days = computeDays([], DAILY, TODAY, '2026-08-05', '2026-08-08');
    expect(days.map((d) => d.balance)).toEqual([0, -5500, -11000, -16500]);
    expect(days.map((d) => d.forecast)).toEqual([0, 5500, 5500, 5500]);
  });

  it('with no entries, counts the coming days of the month in the Totals forecast', () => {
    const t = monthTotals([], DAILY, TODAY, 2026, 8);
    expect(t.forecastDays).toBe(26);
    expect(t.monthlyCosts).toBe(26 * 5500);
    expect(t.performance).toBe(-26 * 5500);
  });

  it('starts at the earliest entry and is 0 before it', () => {
    expect(startingEntry(august)?.description).toBe('Starting balance');
    const days = computeDays(august, DAILY, TODAY, '2026-08-01', '2026-08-12');
    expect(days[4].balance).toBe(0); // Aug 5
    expect(days[5].balance).toBe(93_284 - 5500); // Aug 6: today, with its daily cost
  });

  it('subtracts the daily cost from today on, and not on past days', () => {
    const days = computeDays(august, DAILY, '2026-08-07', '2026-08-06', '2026-08-12');
    expect(days[0].forecast).toBe(0); // Aug 6 has passed
    expect(days[1].forecast).toBe(5500); // Aug 7: today
    // 932,84 − 55 − 55 − 255 − 1.050 − 55 − 780,90
    expect(days[6].balance).toBe(-131_806);
  });

  it('replaces today’s estimate with the daily entries made today', () => {
    const spent = [...august, entry('2026-08-07', 'daily', 30), entry('2026-08-07', 'daily', 50)];
    const [aug7, aug8] = computeDays(spent, DAILY, '2026-08-07', '2026-08-07', '2026-08-08');
    expect(aug7.daily).toBe(8000);
    expect(aug7.forecast).toBe(0);
    expect(aug8.forecast).toBe(5500);
    const t = monthTotals(spent, DAILY, '2026-08-07', 2026, 8);
    expect(t.forecastDays).toBe(24); // Aug 8–31: Aug 7 has real spending
    expect(t.movements.daily).toBe(8000);
  });

  it('carries the balance into a later window', () => {
    const [aug12] = computeDays(august, DAILY, '2026-08-07', '2026-08-12', '2026-08-12');
    expect(aug12.balance).toBe(-131_806);
  });
});

describe('totals cards (August of the reference)', () => {
  const t = monthTotals(august, DAILY, TODAY, 2026, 8);

  it('leaves the starting balance out of the cards but not out of the movements', () => {
    expect(t.movements.income).toBe(873_284);
    expect(t.income).toBe(780_000);
  });

  it('matches the reference numbers, plus today’s daily cost', () => {
    // The reference starts the daily cost tomorrow (25 days, R$ 1.375); this app counts today too
    expect(t.movements.expense).toBe(279_290);
    expect(t.movements.card).toBe(199_900);
    expect(t.movements.forecast).toBe(137_500 + 5500);
    expect(t.forecastDays).toBe(26);
    expect(t.monthlyCosts).toBe(616_690 + 5500);
    expect(t.performance).toBe(163_310 - 5500);
    expect(t.saved).toBe(0);
    expect(t.dailyAverage).toBe(0);
  });

  it('computes the saved share', () => {
    const sept = [...august, entry('2026-09-05', 'income', 8500), entry('2026-09-06', 'savings', 2000)];
    expect(monthTotals(sept, DAILY, TODAY, 2026, 9).saved).toBeCloseTo(0.2353, 4);
  });

  it('averages real daily spending over the days elapsed', () => {
    const withDaily = [...august, entry('2026-08-03', 'daily', 30), entry('2026-08-05', 'daily', 30)];
    // The earliest entry is now a daily one; average = 60 ÷ 6 days
    expect(monthTotals(withDaily, DAILY, TODAY, 2026, 8).dailyAverage).toBe(1000);
  });
});

describe('money', () => {
  const brl = CURRENCIES[0];

  it('formats in the chosen currency', () => {
    expect(formatMoney(123_456, brl).replace(/\s/g, ' ')).toBe('R$ 1.234,56');
    expect(formatMoney(-50_000, brl).replace(/\s/g, ' ')).toBe('−R$ 500,00');
    expect(formatShort(-131_806)).toBe('−1.3K');
  });

  it('reads typed amounts', () => {
    expect(parseMoney('1.234,56')).toBe(123_456);
    expect(parseMoney('1,234.56')).toBe(123_456);
    expect(parseMoney('169,9')).toBe(16_990);
    expect(parseMoney('50')).toBe(5000);
    expect(parseMoney('')).toBeNull();
  });
});

describe('entry filter', () => {
  const tagged = (date: string, type: EntryType, reais: number, description: string, tags: string[]) => ({
    ...entry(date, type, reais, description),
    tags,
  });
  const list = [
    tagged('2026-12-10', 'card', 320, 'Supermarket', ['nu', 'mercado']),
    tagged('2026-12-03', 'expense', 212.3, 'Electricity', ['c6']),
    tagged('2026-12-05', 'expense', 55.9, 'Café', ['nu']),
    tagged('2026-12-14', 'expense', 428.4, 'Market', ['mercado']),
    tagged('2026-12-30', 'income', 1000, 'Refund', ['nu']),
    tagged('2027-01-04', 'card', 99, 'Gym', ['c6']),
  ];
  const descriptions = (f: Partial<typeof EMPTY_FILTER>) => filterEntries(list, { ...EMPTY_FILTER, ...f }).map((e) => e.description);

  it('matches any or all of the picked tags, oldest first', () => {
    expect(descriptions({ tags: ['nu', 'c6'] })).toEqual(['Electricity', 'Café', 'Supermarket', 'Refund', 'Gym']);
    expect(descriptions({ tags: ['nu', 'mercado'], match: 'all' })).toEqual(['Supermarket']);
  });

  it('narrows by type, month and description', () => {
    expect(descriptions({ tags: ['c6'], month: '2026-12' })).toEqual(['Electricity']);
    expect(descriptions({ types: ['card'] })).toEqual(['Supermarket', 'Gym']);
    expect(descriptions({ query: ' cafe ' })).toEqual(['Café']);
    expect(descriptions({})).toHaveLength(list.length);
  });

  it('sums with each type\'s sign', () => {
    const { total, byType } = summarize(filterEntries(list, { ...EMPTY_FILTER, tags: ['nu'], month: '2026-12' }));
    expect(total).toBe(100_000 - 32_000 - 5590);
    expect(byType).toEqual({ card: 32_000, expense: 5590, income: 100_000 });
  });
});
