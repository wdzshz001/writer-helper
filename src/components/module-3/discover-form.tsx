'use client';

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { WikiSelector } from '@/components/shared/wiki-selector';
import { Search } from 'lucide-react';

interface DiscoverFormProps {
  onDiscover: (workName: string, sourceUrl?: string) => void;
  isLoading: boolean;
}

export function DiscoverForm({ onDiscover, isLoading }: DiscoverFormProps) {
  const [workName, setWorkName] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!workName.trim()) return;
    onDiscover(workName.trim(), sourceUrl.trim() || undefined);
  };

  return (
    <Card>
      <CardContent className="pt-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <Input
                placeholder="输入作品名（如：诡秘之主）"
                value={workName}
                onChange={(e) => setWorkName(e.target.value)}
                disabled={isLoading}
                autoFocus
              />
            </div>
            <Button type="submit" disabled={!workName.trim() || isLoading} size="sm" className="sm:w-auto">
              {isLoading ? (
                <><span className="animate-spin mr-1.5">⏳</span>获取中...</>
              ) : (
                <><Search size={14} className="mr-1.5" />获取角色列表</>
              )}
            </Button>
          </div>

          <WikiSelector
            searchText={workName}
            disabled={isLoading}
            onChange={setSourceUrl}
          />
        </form>
      </CardContent>
    </Card>
  );
}
