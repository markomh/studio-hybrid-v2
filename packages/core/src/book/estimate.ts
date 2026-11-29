/**
 * KDP cost and royalty estimations.
 * Source data provided by kdp-data.ts.
 * Formulas are UNVERIFIED and for estimation purposes only.
 */

import { kdpData } from './kdp-data';

export const ESTIMATE_VERIFIED_ON = kdpData.verifiedOn;

/**
 * Basic print cost estimation.
 * Formula (V1): 1.00 + (pageCount * 0.012)
 */
export function printCostEstimateUsd(pageCount: number): number {
  if (pageCount < kdpData.minPages || pageCount > kdpData.maxPages) {
    return NaN;
  }
  return 1.0 + pageCount * 0.012;
}

/**
 * Basic royalty estimation.
 * Formula (V1): (listPriceUsd * 0.60) - printCostUsd
 */
export function royaltyEstimateUsd(listPriceUsd: number, printCostUsd: number): number {
  const royalty = listPriceUsd * 0.60 - printCostUsd;
  return Math.max(0, royalty);
}
