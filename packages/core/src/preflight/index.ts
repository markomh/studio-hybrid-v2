import { Document } from '../schema';
import { Issue, PreflightOptions, PreflightResult, PreflightSummary } from './types';
import { ALL_PREFLIGHT_RULES } from './rules';
import { hashDocument } from '../book/hash';

export * from './types';
export * from './rules';

/**
 * Pure function that runs all preflight checks on a Document against Amazon KDP publishing standards.
 * Produces structured actionable issues without side effects.
 */
export function preflight(doc: Document, options: PreflightOptions = {}): PreflightResult {
  const issues: Issue[] = [];

  for (const rule of ALL_PREFLIGHT_RULES) {
    const ruleIssues = rule(doc, options);
    issues.push(...ruleIssues);
  }

  let errors = 0;
  let warnings = 0;
  let infos = 0;

  for (const issue of issues) {
    if (issue.severity === 'error') errors++;
    else if (issue.severity === 'warning') warnings++;
    else if (issue.severity === 'info') infos++;
  }

  const summary: PreflightSummary = {
    errors,
    warnings,
    infos,
  };

  const docHash = hashDocument(doc);
  const checkedAt = new Date().toISOString();

  return {
    issues,
    summary,
    docHash,
    checkedAt,
  };
}
