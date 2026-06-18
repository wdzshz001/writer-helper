'use client';

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { WikiSelector } from '@/components/shared/wiki-selector';
import { Search, FileText } from 'lucide-react';

interface SearchParams {
  characterName: string;
  workName?: string;
  sourceUrl?: string;
  manualText?: string;
}

interface CharacterSearchProps {
  onAnalyze: (params: SearchParams) => void;
  isAnalyzing: boolean;
}

export function CharacterSearch({ onAnalyze, isAnalyzing }: CharacterSearchProps) {
  const [characterName, setCharacterName] = useState('');
  const [workName, setWorkName] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [manualText, setManualText] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!characterName.trim()) return;
    onAnalyze({
      characterName: characterName.trim(),
      workName: workName.trim() || undefined,
      sourceUrl: sourceUrl.trim() || undefined,
      manualText: manualText.trim() || undefined,
    });
  };

  return (
    <Card>
      <CardContent className="pt-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="char-name" className="text-sm">
                角色名 <span className="text-destructive">*</span>
              </Label>
              <Input
                id="char-name"
                placeholder="例：克莱恩·莫雷蒂"
                value={characterName}
                onChange={(e) => setCharacterName(e.target.value)}
                disabled={isAnalyzing}
                autoFocus
              />
            </div>
            <div className="sm:w-48 space-y-1.5">
              <Label htmlFor="work-name" className="text-sm">作品名</Label>
              <Input
                id="work-name"
                placeholder="例：诡秘之主"
                value={workName}
                onChange={(e) => setWorkName(e.target.value)}
                disabled={isAnalyzing}
              />
            </div>
          </div>

          <div className="space-y-4 pt-1">
            <WikiSelector
              searchText={characterName}
              disabled={isAnalyzing}
              onChange={setSourceUrl}
            />

            <div className="space-y-1.5">
              <Label htmlFor="manual-text" className="text-sm flex items-center gap-1.5">
                <FileText size={14} />
                手动粘贴资料
              </Label>
              <Textarea
                id="manual-text"
                placeholder="粘贴关于这个角色的描述、百科内容等..."
                value={manualText}
                onChange={(e) => setManualText(e.target.value)}
                disabled={isAnalyzing}
                rows={3}
                className="text-sm"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <p className="text-[11px] text-muted-foreground">
              未提供资料时，AI 将基于训练数据进行分析
            </p>
            <Button
              type="submit"
              disabled={!characterName.trim() || isAnalyzing}
              size="sm"
            >
              {isAnalyzing ? (
                <><span className="animate-spin mr-1.5">⏳</span>分析中...</>
              ) : (
                <><Search size={14} className="mr-1.5" />开始分析</>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
