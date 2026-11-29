import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { PreflightScheduler } from '../../src/shell/preflight/preflightHelper';

describe('F4-4 preflight debounce scheduler', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('ten sequential changes within 500 ms trigger exactly one check', () => {
    const checkFn = vi.fn();
    const scheduler = new PreflightScheduler(checkFn, 1000);

    // 10 changes, spaced by 50ms each (total 500ms elapsed)
    for (let i = 0; i < 10; i++) {
      scheduler.trigger();
      vi.advanceTimersByTime(50);
    }

    // At 500ms, debounce period of 1000ms after last change has not elapsed
    expect(checkFn).not.toHaveBeenCalled();

    // Fast-forward by the full debounce delay (1000ms)
    vi.advanceTimersByTime(1000);

    // Verified: exactly 1 check was triggered
    expect(checkFn).toHaveBeenCalledTimes(1);
  });

  it('flush immediately invokes check and cancels pending timer', () => {
    const checkFn = vi.fn();
    const scheduler = new PreflightScheduler(checkFn, 1000);

    scheduler.trigger();
    expect(checkFn).not.toHaveBeenCalled();

    scheduler.flush();
    expect(checkFn).toHaveBeenCalledTimes(1);

    // Advancing timers should not cause a duplicate run
    vi.advanceTimersByTime(2000);
    expect(checkFn).toHaveBeenCalledTimes(1);
  });
});
