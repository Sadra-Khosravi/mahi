export type Base = 'j' | 'g';
export type Cur = 'IRT' | 'USD' | 'EUR';
export type Cycle = 'w' | 'm' | 'q' | 'h' | 'y' | 'c';
export type CatKey = 'fun' | 'ai' | 'work' | 'shop' | 'net' | 'learn' | 'home' | 'other';
export type Status = 'active' | 'trial' | 'paused' | 'cancelled';
/** done: paid or charged by itself · skip · late: manual and past due · due: today · soon */
export type DueState = 'done' | 'skip' | 'late' | 'due' | 'soon';

export interface Payment { a: number; c: Cur; t: number }
export interface PriceChange { date: string; old: number; new: number; cur: Cur; oldCur: Cur }
export interface Pause { from: string; to: string | null }

export interface Sub {
  id: string; svc: string | null; fa: string; en: string; color: string; glyph: string;
  amount: number; cur: Cur; cycle: Cycle; every: number; anchor: string; base: Base;
  pay: string; last4: string; cat: CatKey; notes: string; auto: boolean;
  trialEnd: string | null; remind: number[]; created: string; lastUsed: string | null; cancelledAt: string | null;
  pauses: Pause[]; history: PriceChange[];
  /** how many people split the price; `amount` stays the whole price */
  share: number;
  /** keyed by ISO day; false means "charged by itself, but the person says it was not paid" */
  paid: Record<string, Payment | false>; skipped: string[];
}

export interface Settings {
  lang: 'fa' | 'en'; cal: Base; theme: 'auto' | 'light' | 'dark';
  usd: number; eur: number; rateAt: string; budget: number;
  scope: 'subs' | 'all'; onboarded: boolean; demo: boolean;
  upSort: 'date' | 'price'; listSort: 'date' | 'price' | 'name';
  notify: boolean; seen: string[]; notified: string[]; mode: 'month' | 'week' | 'year' | 'list';
}
export interface Data { v: 1; subs: Sub[]; set: Settings }

/** One renewal of one subscription on one day. `amount` is this person's part, `t` its worth in toman. */
export interface Item { s: Sub; d: number; st: DueState; amount: number; cur: Cur; t: number }
