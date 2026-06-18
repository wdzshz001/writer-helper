import { NextResponse } from 'next/server';
import { L1_DISCOVER, L0_SYSTEM } from '@/lib/prompts';
import { callDeepSeek } from '@/lib/deepseek';
import { fetchSource } from '@/lib/fetch-source';

export async function POST(request: Request) {
  try {
    const { workName, sourceUrl } = await request.json();

    if (!workName?.trim()) {
      return NextResponse.json(
        { success: false, error: '请输入作品名' },
        { status: 400 }
      );
    }

    // Try to fetch from wiki
    let sourceNote = '';
    let characters: { name: string; alias: string; brief: string; archetype_tags: string[] }[] = [];

    if (sourceUrl?.trim()) {
      const source = await fetchSource(sourceUrl, undefined);
      if (source.source === 'url') {
        // Ask AI to extract character list from the page content
        const { callDeepSeek: callDs } = await import('@/lib/deepseek');
        const result = await callDs([
          { role: 'system', content: L0_SYSTEM },
          {
            role: 'user',
            content: `以下是一个百科页面的内容。请从中提取《${workName}》的角色列表。\n\n${L1_DISCOVER}\n\n页面内容：\n${source.text.slice(0, 6000)}`,
          },
        ]);

        try {
          const parsed = JSON.parse(result.content);
          if (Array.isArray(parsed) && parsed.length > 0) {
            characters = parsed;
            sourceNote = '（来自 Wiki 页面）';
          }
        } catch {
          // Fall through to AI generation
        }
      }
    }

    // Fallback: AI generates from training data
    if (!characters.length) {
      const result = await callDeepSeek([
        { role: 'system', content: L0_SYSTEM },
        { role: 'user', content: `${L1_DISCOVER}\n\n作品：《${workName}》\n\n请列出该作品的主要角色。` },
      ]);

      try {
        const parsed = JSON.parse(result.content);
        if (Array.isArray(parsed)) {
          characters = parsed;
          sourceNote = '（基于 AI 训练数据）';
        }
      } catch {
        const jsonMatch = result.content.match(/```(?:json)?\s*([\s\S]*?)```/);
        if (jsonMatch) {
          try {
            characters = JSON.parse(jsonMatch[1]);
            sourceNote = '（基于 AI 训练数据）';
          } catch { /* empty */ }
        }
      }
    }

    if (!characters.length) {
      return NextResponse.json(
        { success: false, error: '未能获取角色列表，请尝试提供 Wiki 链接' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      characters,
      sourceNote,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: (error as Error).message },
      { status: 500 }
    );
  }
}
