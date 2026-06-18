import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Badge } from '@/components/ui/badge';
import type { CacheStats } from '@/types';

export function CacheIndicator({ stats }: { stats: CacheStats }) {
  const getStatus = () => {
    if (stats.hitRate >= 80) return { label: '缓存活跃', color: 'bg-emerald-500' };
    if (stats.hitRate >= 40) return { label: '预热中', color: 'bg-amber-500' };
    if (stats.hitRate > 0) return { label: '冷却中', color: 'bg-slate-400' };
    return { label: '首次', color: 'bg-slate-400' };
  };

  const status = getStatus();

  return (
    <Tooltip>
      <TooltipTrigger>
        <div className="flex items-center gap-1.5 cursor-help">
          <span className={`w-2 h-2 rounded-full ${status.color}`} />
          <span className="text-[11px] text-muted-foreground">
            命中 {stats.hitRate}%
          </span>
        </div>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="text-xs">
        <div className="space-y-1">
          <div>缓存命中：{stats.hitTokens.toLocaleString()} token</div>
          <div>缓存未命中：{stats.missTokens.toLocaleString()} token</div>
          <div>命中率：{stats.hitRate}%</div>
          <div>本次估算费用：¥{stats.estimatedCost.toFixed(4)}</div>
          <div className="text-muted-foreground mt-1">
            120x 价差 | 同作品连续分析更省
          </div>
        </div>
      </TooltipContent>
    </Tooltip>
  );
}
