'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Save, Check, AlertCircle } from 'lucide-react';
import { useAppStore } from '@/stores/app-store';
export function SaveButton({ data }: { data: Record<string, unknown> }) {
  const refreshData = useAppStore((s) => s.refreshData);
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSave = async () => {
    setStatus('saving');
    try {
      const res = await fetch('/api/db', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_all',
          data,
          merge_strategy: (() => {
            try { return JSON.parse(localStorage.getItem('merge_strategy') || '"smart_merge"'); }
            catch { return 'smart_merge'; }
          })(),
        }),
      });

      const result = await res.json();

      if (!result.success) {
        throw new Error(result.error || '保存失败');
      }

      // Build status message based on action
      const action = result.action_taken || 'created';
      if (action === 'merged') {
        const mA = result.merged_abilities || 0;
        const mQ = result.merged_quotes || 0;
        setErrorMsg(`已合并：${mA > 0 || mQ > 0 ? `新增 ${mA} 项能力、${mQ} 条名句` : '角色信息已更新'}（同名角色）`);
        setStatus('saved');
      } else if (action === 'replaced') {
        setErrorMsg('已替换同名角色的全部数据');
        setStatus('saved');
      } else {
        setStatus('saved');
      }
      refreshData(); // Trigger home page + library to re-fetch
      setTimeout(() => { setStatus('idle'); setErrorMsg(''); }, 2500);
    } catch (err) {
      setStatus('error');
      setErrorMsg(err instanceof Error ? err.message : '保存失败');
      setTimeout(() => setStatus('idle'), 3000);
    }
  };

  return (
    <Button
      onClick={handleSave}
      disabled={status === 'saving' || status === 'saved'}
      size="sm"
      variant={status === 'saved' ? 'outline' : 'default'}
    >
      {status === 'saving' && (
        <>
          <span className="animate-spin mr-1.5">⏳</span>
          保存中...
        </>
      )}
      {status === 'saved' && (
        <>
          <Check size={14} className="mr-1.5 text-emerald-500" />
          已保存
        </>
      )}
      {status === 'error' && (
        <>
          <AlertCircle size={14} className="mr-1.5 text-red-500" />
          {errorMsg}
        </>
      )}
      {status === 'idle' && (
        <>
          <Save size={14} className="mr-1.5" />
          存入数据库
        </>
      )}
    </Button>
  );
}
