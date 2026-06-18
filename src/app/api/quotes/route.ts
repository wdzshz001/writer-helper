import { NextResponse } from 'next/server';
import { L0_SYSTEM, L1_MODULE_5 } from '@/lib/prompts';
import { callDeepSeek } from '@/lib/deepseek';
import { fetchSource } from '@/lib/fetch-source';
import { insertQuote } from '@/lib/db';
import crypto from 'crypto';

function uid(): string {
  return crypto.randomUUID();
}

export async function POST(request: Request) {
  try {
    const { action, target, sourceUrl, quotes: saveQuotes } = await request.json();

    // === SAVE action ===
    if (action === 'save' && saveQuotes?.length) {
      const ids: string[] = [];
      for (const q of saveQuotes) {
        const id = uid();
        await insertQuote({
          id,
          ...q,
          created_at: new Date().toISOString(),
        });
        ids.push(id);
      }
      return NextResponse.json({ success: true, ids });
    }

    // === DISCOVER action ===
    if (!target?.trim()) {
      return NextResponse.json(
        { success: false, error: '请输入作品名或角色名' },
        { status: 400 }
      );
    }

    const source = await fetchSource(sourceUrl, undefined);
    const sourceBlock = source.text
      ? `以下是从百科获取的关于《${target}》的内容，请从中提取名句：\n\n${source.text.slice(0, 6000)}`
      : `请根据你对《${target}》的了解，列出其中的经典名句。`;

    const result = await callDeepSeek([
      { role: 'system', content: L0_SYSTEM },
      { role: 'user', content: `${L1_MODULE_5}\n\n${sourceBlock}` },
    ]);

    let quotes;
    try {
      quotes = JSON.parse(result.content);
    } catch {
      const m = result.content.match(/```(?:json)?\s*([\s\S]*?)```/);
      if (m) quotes = JSON.parse(m[1]);
    }

    if (!Array.isArray(quotes) || !quotes.length) {
      throw new Error('未能提取到名句');
    }

    return NextResponse.json({
      success: true,
      quotes,
      sourceNote: source.source === 'url' ? '（来自 Wiki）' : '（基于 AI 训练数据）',
      cacheStats: result.cacheStats,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: (error as Error).message },
      { status: 500 }
    );
  }
}
