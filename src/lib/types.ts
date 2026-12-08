/** A calendar day as `YYYY-MM-DD`, with no time zone */
export type ISODate = string;

/** Amounts are integer cents, always positive; the entry type decides the sign */
export type Cents = number;

export const ENTRY_TYPES = ['income', 'expense', 'daily', 'savings', 'card'] as const;
export type EntryType = (typeof ENTRY_TYPES)[number];

export type Entry = {
  id: string;
  type: EntryType;
  amount: Cents;
  description: string;
  date: ISODate;
  tags: string[];
  /** Shared by the entries one monthly repeat created */
  seriesId: string | null;
  /** Milliseconds since the epoch; orders entries on the same day */
  createdAt: number;
  updatedAt: number;
};

/** One item of the Daily cost list: what the person expects to spend day to day each month */
export type ExpectedExpense = {
  id: string;
  name: string;
  amount: Cents;
  updatedAt: number;
};
