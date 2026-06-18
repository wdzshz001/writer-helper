import type { CacheStats } from '@/types';

// In-memory store for tracking cache warm-up state
const prefixWarmState = new Map<string, number>(); // key → hit count

export function getPrefixKey(prefixHash: string): string {
  return prefixHash;
}

export function recordWarmHit(prefixHash: string): void {
  const current = prefixWarmState.get(prefixHash) ?? 0;
  prefixWarmState.set(prefixHash, current + 1);
}

export function isPrefixWarm(prefixHash: string): boolean {
  return (prefixWarmState.get(prefixHash) ?? 0) >= 2;
}

export function getWarmCount(prefixHash: string): number {
  return prefixWarmState.get(prefixHash) ?? 0;
}

export function formatCacheStats(stats: CacheStats): string {
  const warmStatus =
    stats.hitRate >= 80 ? '🔥 缓存活跃'
    : stats.hitRate >= 40 ? '🌡️ 预热中'
    : stats.hitRate > 0 ? '❄️ 冷却中'
    : '🆕 首次请求';

  return `${warmStatus} | 命中率 ${stats.hitRate}% | 本次约 ¥${stats.estimatedCost.toFixed(4)}`;
}
