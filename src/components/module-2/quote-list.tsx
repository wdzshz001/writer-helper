'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { EditableField } from '@/components/shared/editable-field';
import { Quote as QuoteIcon, RefreshCw, Sparkles, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

import type { Quote as QuoteType } from '@/types';

type QuoteData = Omit<QuoteType, 'id' | 'created_at'>;

interface QuoteListProps {
  quotes: QuoteData[];
  onUpdate: (quotes: QuoteData[]) => void;
  onReroll: () => void;
  onAppend: () => void;
  isRerolling: boolean;
}

export function QuoteList({ quotes, onUpdate, onReroll, onAppend, isRerolling }: QuoteListProps) {
  const handleDelete = (index: number) => {
    onUpdate(quotes.filter((_, i) => i !== index));
  };
  if (!quotes?.length) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">名句</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-4">
            该角色未提取到名句
          </p>
        </CardContent>
      </Card>
    );
  }

  const handleUpdate = (index: number, field: string, value: string | string[]) => {
    const next = [...quotes];
    next[index] = { ...next[index], [field]: value };
    onUpdate(next);
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">
            名句
            <span className="text-sm font-normal text-muted-foreground ml-2">
              {quotes.length} 条
            </span>
          </CardTitle>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={onReroll}
              disabled={isRerolling}
            >
              <RefreshCw size={14} className={isRerolling ? 'animate-spin mr-1' : 'mr-1'} />
              {isRerolling ? '…' : '重Roll'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={onAppend}
              disabled={isRerolling}
            >
              <Sparkles size={14} className={isRerolling ? 'animate-spin mr-1' : 'mr-1'} />
              {isRerolling ? '…' : '找更多名句'}
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {quotes.map((quote, i) => (
          <div key={i} className="border rounded-lg p-4 space-y-3 group">
            {/* Quote text */}
            <div className="flex gap-2">
              <QuoteIcon size={16} className="text-primary/40 shrink-0 mt-0.5" />
              <EditableField
                value={quote.text}
                onChange={(v) => handleUpdate(i, 'text', v)}
                multiline
                className="text-sm italic flex-1"
                placeholder="原文"
              />
              <Button
                variant="ghost"
                size="icon"
                className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity h-7 w-7"
                onClick={() => handleDelete(i)}
                aria-label="删除此名句"
              >
                <Trash2 size={14} className="text-destructive" />
              </Button>
            </div>

            {/* Context */}
            <div>
              <span className="text-[10px] font-medium text-muted-foreground">上下文</span>
              <EditableField
                value={quote.context}
                onChange={(v) => handleUpdate(i, 'context', v)}
                className="text-xs"
                placeholder="谁在什么场景下说的"
              />
            </div>

            {/* Metadata row */}
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary" className="text-[10px]">
                <EditableField
                  value={quote.scene_type}
                  onChange={(v) => handleUpdate(i, 'scene_type', v)}
                  className="text-[10px]"
                  placeholder="场景类型"
                />
              </Badge>
              {(quote.emotion_tags || []).map((tag, j) => (
                <Badge key={j} variant="outline" className="text-[10px]">
                  {tag}
                </Badge>
              ))}
              <span className="text-[10px] text-muted-foreground ml-auto">
                记忆度：
                <span className="font-mono">{quote.memorability}/5</span>
              </span>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
