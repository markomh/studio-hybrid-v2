import { describe, it, expect } from 'vitest';
import { ALL_PREFLIGHT_CODES } from '@studio-hybrid/core';
import { t, i18n } from '../src/i18n';

describe('F4-3 preflight i18n dictionary parity', () => {
  it('ensures every preflight issue code defined in core has a corresponding translation in the i18n dictionary', () => {
    expect(ALL_PREFLIGHT_CODES.length).toBeGreaterThan(0);

    for (const code of ALL_PREFLIGHT_CODES) {
      const messageKey = `preflight.${code}`;
      const translation = t(messageKey);

      // t() returns the key if not found, so we assert it returned a translated string different from key
      expect(translation).toBeDefined();
      expect(translation).not.toBe(messageKey);
      expect(typeof translation).toBe('string');
      expect(translation.length).toBeGreaterThan(0);

      // Verify direct access on i18n object as well
      const direct = (i18n.preflight as Record<string, string>)[code];
      expect(direct).toBeDefined();
      expect(direct).toBe(translation);
    }
  });
});
