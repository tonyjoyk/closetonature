// Score logic (T10): the fixed risk table (LR-S6) and the words for each score (CH-20, CH-27, LR-S7).
// Pure functions, no state. The words themselves live in src/copy/panel.ts (rule C-5).
import { scoreWords } from '../copy/panel';

export type RiskCategory = 'LC' | 'NT' | 'VU' | 'EN' | 'CR' | 'EW' | 'DD' | 'NE';
export type TrendDirection = 'rising' | 'stable' | 'falling';
export type TrendScope = 'worldwide' | 'india';
export type SpotBand = 'easy' | 'good' | 'hard' | 'very-hard';

/**
 * LR-S6: one risk number per Red List category. Data deficient and not evaluated have no number.
 * Must match RISK_NUMBER in scripts/data/schema.mjs (tested).
 */
export const RISK_TABLE: Readonly<Record<RiskCategory, number | null>> = Object.freeze({
  LC: 1,
  NT: 3,
  VU: 5,
  EN: 7,
  CR: 9,
  EW: 10,
  DD: null,
  NE: null,
});

/** The risk number for a category, or null when there is none (not assessed, or no category). */
export function riskNumber(category: RiskCategory | null | undefined): number | null {
  if (!category) return null;
  return RISK_TABLE[category] ?? null;
}

/**
 * The risk word: "Vulnerable". Data deficient and not evaluated read "Not assessed yet"; no category found reads "No risk category yet" (review F4).
 * A category the build holds back because the audit disputes it reads "Being checked" (copy review M2).
 */
export function riskWord(category: RiskCategory | null | undefined, held = false): string {
  if (held) return scoreWords.risk.held;
  if (!category) return scoreWords.risk.none;
  return scoreWords.risk[category];
}

/** Spotting bands (CH-20): 8 to 10 easy, 5 to 7 fairly easy, 3 to 4 hard, 1 to 2 very hard. */
export function spotBand(score: number | null | undefined): SpotBand | null {
  if (score === null || score === undefined || !Number.isFinite(score) || score < 1) return null;
  const s = Math.min(10, Math.round(score));
  if (s >= 8) return 'easy';
  if (s >= 5) return 'good';
  if (s >= 3) return 'hard';
  return 'very-hard';
}

/** The spotting word: "Hard to spot". No score reads "No score yet"; a held score "Being checked". */
export function spotWord(score: number | null | undefined, held = false): string {
  if (held) return scoreWords.spot.held;
  const band = spotBand(score);
  return band ? scoreWords.spot[band] : scoreWords.spot.none;
}

/** The trend word (LR-S7: a direction, never a number): "Falling". No trend reads "No trend yet"; a held trend "Being checked". */
export function trendWord(direction: TrendDirection | null | undefined, held = false): string {
  if (held) return scoreWords.trend.held;
  return direction ? scoreWords.trend[direction] : scoreWords.trend.none;
}

/** Whose trend it is: "Worldwide", "Across India". */
export function trendScopeWord(scope: TrendScope | null | undefined): string | null {
  return scope ? scoreWords.trendScope[scope] : null;
}

/** "4 out of 10": every number on screen has words next to it. */
export function outOfTen(n: number): string {
  return scoreWords.outOfTen(n);
}
