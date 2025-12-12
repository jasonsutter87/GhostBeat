/**
 * CHECKER MODULE TESTS
 * ====================
 * TDD tests for uptime check functionality.
 */

import { jest } from '@jest/globals';

describe('Checker Module', () => {
  describe('calculateUptime', () => {
    it('should return 100% for all up checks', async () => {
      const { calculateUptime } = await import('../../../netlify/functions/lib/checker.js');
      const results = [
        { checkCount: 100, upCount: 100, downCount: 0 },
        { checkCount: 100, upCount: 100, downCount: 0 }
      ];
      expect(calculateUptime(results)).toBe(100);
    });

    it('should calculate correct percentage with downtime', async () => {
      const { calculateUptime } = await import('../../../netlify/functions/lib/checker.js');
      const results = [
        { checkCount: 100, upCount: 90, downCount: 10 }
      ];
      expect(calculateUptime(results)).toBe(90);
    });

    it('should return 100% for empty results', async () => {
      const { calculateUptime } = await import('../../../netlify/functions/lib/checker.js');
      expect(calculateUptime([])).toBe(100);
      expect(calculateUptime(null)).toBe(100);
    });

    it('should handle 99.9% uptime calculation', async () => {
      const { calculateUptime } = await import('../../../netlify/functions/lib/checker.js');
      const results = [
        { checkCount: 1000, upCount: 999, downCount: 1 }
      ];
      expect(calculateUptime(results)).toBe(99.9);
    });
  });

  describe('calculateAverageLatency', () => {
    it('should calculate average latency', async () => {
      const { calculateAverageLatency } = await import('../../../netlify/functions/lib/checker.js');
      const results = [
        { checkCount: 10, totalLatency: 1000 },
        { checkCount: 10, totalLatency: 2000 }
      ];
      expect(calculateAverageLatency(results)).toBe(150); // 3000/20
    });

    it('should return 0 for empty results', async () => {
      const { calculateAverageLatency } = await import('../../../netlify/functions/lib/checker.js');
      expect(calculateAverageLatency([])).toBe(0);
      expect(calculateAverageLatency(null)).toBe(0);
    });
  });

  describe('isHighLatency', () => {
    it('should detect high latency', async () => {
      const { isHighLatency } = await import('../../../netlify/functions/lib/checker.js');
      expect(isHighLatency(6000)).toBe(true);
      expect(isHighLatency(5001)).toBe(true);
    });

    it('should pass normal latency', async () => {
      const { isHighLatency } = await import('../../../netlify/functions/lib/checker.js');
      expect(isHighLatency(4999)).toBe(false);
      expect(isHighLatency(100)).toBe(false);
    });

    it('should use custom threshold', async () => {
      const { isHighLatency } = await import('../../../netlify/functions/lib/checker.js');
      expect(isHighLatency(2000, 1000)).toBe(true);
      expect(isHighLatency(500, 1000)).toBe(false);
    });
  });

  describe('formatDowntime', () => {
    it('should format seconds', async () => {
      const { formatDowntime } = await import('../../../netlify/functions/lib/checker.js');
      const now = new Date();
      const thirtySecondsAgo = new Date(now - 30000);
      expect(formatDowntime(thirtySecondsAgo, now)).toBe('30s');
    });

    it('should format minutes', async () => {
      const { formatDowntime } = await import('../../../netlify/functions/lib/checker.js');
      const now = new Date();
      const fiveMinutesAgo = new Date(now - 5 * 60 * 1000);
      expect(formatDowntime(fiveMinutesAgo, now)).toBe('5m 0s');
    });

    it('should format hours', async () => {
      const { formatDowntime } = await import('../../../netlify/functions/lib/checker.js');
      const now = new Date();
      const twoHoursAgo = new Date(now - 2 * 60 * 60 * 1000);
      expect(formatDowntime(twoHoursAgo, now)).toBe('2h 0m');
    });

    it('should format days', async () => {
      const { formatDowntime } = await import('../../../netlify/functions/lib/checker.js');
      const now = new Date();
      const threeDaysAgo = new Date(now - 3 * 24 * 60 * 60 * 1000);
      expect(formatDowntime(threeDaysAgo, now)).toBe('3d 0h');
    });
  });
});
