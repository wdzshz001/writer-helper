import { SaveButton } from './save-button';
import { CacheIndicator } from './cache-indicator';
import type { CacheStats } from '@/types';

interface ModuleHeaderProps {
  title: string;
  desc: string;
  cacheStats?: CacheStats | null;
  hasEdits?: boolean;
  // Accept both AnalysisResult and GenerationResult
  result?: { character: { name: string }; abilities: unknown[]; quotes?: unknown[] } | null;
}

export function ModuleHeader({ title, desc, cacheStats, hasEdits, result }: ModuleHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
      <div>
        <h2 className="text-lg font-semibold mb-0.5">{title}</h2>
        <p className="text-sm text-muted-foreground">{desc}</p>
      </div>
      <div className="flex items-center gap-3 shrink-0">
        {cacheStats && <CacheIndicator stats={cacheStats} />}
        {hasEdits && result && (
          <SaveButton data={result} />
        )}
      </div>
    </div>
  );
}
