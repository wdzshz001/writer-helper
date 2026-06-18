'use client';

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Sparkles, Plus, X } from 'lucide-react';

interface GenerationFormProps {
  onGenerate: (keywords: string[]) => void;
  isGenerating: boolean;
  poolInfo?: string;
}

export function GenerationForm({ onGenerate, isGenerating, poolInfo }: GenerationFormProps) {
  const [input, setInput] = useState('');
  const [keywords, setKeywords] = useState<string[]>([]);

  const addKeyword = () => {
    const trimmed = input.trim();
    if (trimmed && !keywords.includes(trimmed)) {
      setKeywords([...keywords, trimmed]);
      setInput('');
    }
  };

  const removeKeyword = (index: number) => {
    setKeywords(keywords.filter((_, i) => i !== index));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addKeyword();
    }
  };

  const handleGenerate = () => {
    const allKeywords = input.trim() ? [...keywords, input.trim()] : keywords;
    if (allKeywords.length === 0) return;
    onGenerate(allKeywords);
    setInput('');
  };

  return (
    <Card>
      <CardContent className="pt-6 space-y-4">
        <div className="flex gap-2">
          <div className="flex-1">
            <Input
              placeholder="输入关键词后按 Enter 添加（如：阴郁、剑修、复仇者）"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isGenerating}
              autoFocus
            />
          </div>
          <Button
            variant="outline"
            size="icon"
            onClick={addKeyword}
            disabled={!input.trim() || isGenerating}
            aria-label="添加关键词"
          >
            <Plus size={16} />
          </Button>
        </div>

        {/* Keyword tags */}
        {keywords.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {keywords.map((kw) => (
              <Badge key={kw} variant="secondary" className="gap-1 pr-1">
                {kw}
                <button
                  onClick={() => removeKeyword(keywords.indexOf(kw))}
                  disabled={isGenerating}
                  className="ml-0.5 hover:text-destructive transition-colors"
                  aria-label={`删除 ${kw}`}
                >
                  <X size={12} />
                </button>
              </Badge>
            ))}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-between pt-1">
          <div className="text-[11px] text-muted-foreground">
            {poolInfo && (
              <span className="flex items-center gap-1">
                <span className={poolInfo.includes('空') ? 'text-amber-500' : 'text-emerald-500'}>●</span>
                {poolInfo}
              </span>
            )}
            {!poolInfo && (
              <span>输入风格/定位关键词，AI 为你创造角色</span>
            )}
          </div>
          <Button
            onClick={handleGenerate}
            disabled={keywords.length === 0 && !input.trim() || isGenerating}
            size="sm"
          >
            {isGenerating ? (
              <>
                <span className="animate-spin mr-1.5">⏳</span>
                生成中...
              </>
            ) : (
              <>
                <Sparkles size={14} className="mr-1.5" />
                生成角色
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
