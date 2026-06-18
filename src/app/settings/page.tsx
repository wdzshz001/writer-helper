'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useThemeContext } from '@/components/providers/theme-provider';
import { Download, Upload, Save, Check } from 'lucide-react';

export default function SettingsPage() {
  const { theme, setTheme } = useThemeContext();

  const [apiKey, setApiKey] = useState('');
  const [temperature, setTemperature] = useState(0.7);
  const [maxTokens, setMaxTokens] = useState(4000);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    // Load settings from backend
    fetch('/api/config')
      .then((r) => r.json())
      .then((data) => {
        if (data.temperature) setTemperature(parseFloat(data.temperature));
        if (data.max_tokens) setMaxTokens(parseInt(data.max_tokens));
      })
      .catch(() => {});
    // API key is handled server-side; we show a masked version
    setApiKey(localStorage.getItem('api_key_hint') ?? '');
  }, []);

  const handleSave = async () => {
    await fetch('/api/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        temperature: String(temperature),
        max_tokens: String(maxTokens),
      }),
    });
    if (apiKey) localStorage.setItem('api_key_hint', apiKey);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleExport = async () => {
    const res = await fetch('/api/db?action=export');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'creator-helper-backup.db';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h2 className="text-lg font-semibold mb-1">设置</h2>
        <p className="text-sm text-muted-foreground">管理 API 密钥、生成参数和应用外观</p>
      </div>

      {/* API Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">API 配置</CardTitle>
          <CardDescription className="text-xs">DeepSeek API 连接设置</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="api-key" className="text-sm">DeepSeek API Key</Label>
            <Input
              id="api-key"
              type="password"
              placeholder="sk-xxxxxxxxxxxxxxxx"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              className="font-mono text-sm"
            />
            <p className="text-[11px] text-muted-foreground">
              API Key 存储在服务端环境变量中。此处仅用于更新提示。
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Generation Parameters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">生成参数</CardTitle>
          <CardDescription className="text-xs">调整 AI 输出行为</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-sm">Temperature</Label>
              <span className="text-sm font-mono text-muted-foreground">{temperature.toFixed(1)}</span>
            </div>
            <Slider
              min={0}
              max={2}
              step={0.1}
              value={[temperature]}
              onValueChange={(v) => setTemperature(
                Array.isArray(v) ? v[0] : v
              )}
            />
            <p className="text-[11px] text-muted-foreground">
              越高越有创意，越低越稳定。角色拆解建议 0.5-0.7，角色生成建议 0.7-1.0
            </p>
          </div>
          <Separator />
          <div className="space-y-2">
            <Label htmlFor="max-tokens" className="text-sm">Max Tokens</Label>
            <Input
              id="max-tokens"
              type="number"
              min={500}
              max={8000}
              value={maxTokens}
              onChange={(e) => setMaxTokens(parseInt(e.target.value) || 4000)}
              className="w-32"
            />
            <p className="text-[11px] text-muted-foreground">
              单次生成的最大输出长度。角色拆解建议 3000-4000
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Merge Strategy */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">保存策略</CardTitle>
          <CardDescription className="text-xs">同名角色已存在时的处理方式</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-2">
            {([
              { value: 'smart_merge', label: '智能合并', desc: '角色信息更新，能力/名句去重后追加（推荐）' },
              { value: 'replace', label: '全部替换', desc: '覆盖同名角色的所有数据' },
              { value: 'create_new', label: '保留两者', desc: '不检测同名，每次新建独立记录' },
            ]).map((opt) => {
              const currentStrategy = (() => {
                try { return JSON.parse(localStorage.getItem('merge_strategy') || '"smart_merge"').replace(/"/g, ''); }
                catch { return 'smart_merge'; }
              })();
              const isActive = currentStrategy === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    localStorage.setItem('merge_strategy', JSON.stringify(opt.value));
                    // Force re-render
                    window.location.reload();
                  }}
                  className={`text-left p-3 rounded-lg border transition-colors ${
                    isActive
                      ? 'border-primary/50 bg-primary/5'
                      : 'hover:border-primary/20'
                  }`}
                >
                  <div className="text-sm font-medium">{opt.label}</div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">{opt.desc}</div>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Appearance */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">外观</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-3">
            {(['light', 'dark', 'system'] as const).map((t) => (
              <Button
                key={t}
                variant={theme === t ? 'default' : 'outline'}
                size="sm"
                onClick={() => setTheme(t)}
                className="text-xs"
              >
                {t === 'light' ? '浅色' : t === 'dark' ? '深色' : '跟随系统'}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Data */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">数据</CardTitle>
          <CardDescription className="text-xs">数据库备份与恢复</CardDescription>
        </CardHeader>
        <CardContent className="flex gap-3">
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download size={14} className="mr-1.5" />
            导出数据库
          </Button>
          <Button variant="outline" size="sm" disabled>
            <Upload size={14} className="mr-1.5" />
            导入数据库
          </Button>
        </CardContent>
      </Card>

      {/* Save */}
      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={saved}>
          {saved ? (
            <>
              <Check size={14} className="mr-1.5" />
              已保存
            </>
          ) : (
            <>
              <Save size={14} className="mr-1.5" />
              保存设置
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
