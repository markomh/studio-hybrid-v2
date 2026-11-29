import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { getStorageQuota } from '../../src/persistence/projects';

describe('F4-10 Storage Quota Monitoring', () => {
  const originalNavigator = globalThis.navigator;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    Object.defineProperty(globalThis, 'navigator', {
      value: originalNavigator,
      writable: true,
      configurable: true,
    });
  });

  it('detects 85% storage usage and flags warning (>= 80%)', async () => {
    Object.defineProperty(globalThis, 'navigator', {
      value: {
        storage: {
          estimate: vi.fn().mockResolvedValue({
            usage: 850 * 1024 * 1024, // 850 MB
            quota: 1000 * 1024 * 1024, // 1000 MB
          }),
        },
      },
      writable: true,
      configurable: true,
    });

    const result = await getStorageQuota();
    expect(result.percent).toBeCloseTo(85, 1);
    expect(result.isWarning).toBe(true);
  });

  it('detects 50% storage usage and does NOT flag warning (< 80%)', async () => {
    Object.defineProperty(globalThis, 'navigator', {
      value: {
        storage: {
          estimate: vi.fn().mockResolvedValue({
            usage: 500 * 1024 * 1024, // 500 MB
            quota: 1000 * 1024 * 1024, // 1000 MB
          }),
        },
      },
      writable: true,
      configurable: true,
    });

    const result = await getStorageQuota();
    expect(result.percent).toBeCloseTo(50, 1);
    expect(result.isWarning).toBe(false);
  });
});
