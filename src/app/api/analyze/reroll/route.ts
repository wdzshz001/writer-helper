import { NextResponse } from 'next/server';
import { buildRerollPrompt, buildAppendPrompt, type RerollSection } from '@/lib/prompts';
import { callDeepSeek } from '@/lib/deepseek';
import { formatCacheStats } from '@/lib/cache-tracker';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { section, characterName, currentResult, sourceText, mode, existingItems } = body;

    if (!characterName?.trim()) {
      return NextResponse.json(
        { success: false, error: '缺少角色名' },
        { status: 400 }
      );
    }

    if (!section || !['character', 'abilities', 'quotes'].includes(section)) {
      return NextResponse.json(
        { success: false, error: '无效的目标：' + section },
        { status: 400 }
      );
    }

    const isAppend = mode === 'append';

    if (!isAppend && !currentResult) {
      return NextResponse.json(
        { success: false, error: '缺少当前分析结果' },
        { status: 400 }
      );
    }

    // Build prompt based on mode
    const messages = isAppend
      ? buildAppendPrompt(
          section as RerollSection,
          characterName.trim(),
          sourceText || '',
          existingItems || [],
        )
      : buildRerollPrompt(
          section as RerollSection,
          characterName.trim(),
          typeof currentResult === 'string' ? currentResult : JSON.stringify(currentResult),
          sourceText || '',
        );

    // Call DeepSeek
    const result = await callDeepSeek(messages);

    // Parse response
    let parsed;
    try {
      parsed = JSON.parse(result.content);
    } catch {
      const jsonMatch = result.content.match(/```(?:json)?\s*([\s\S]*?)```/);
      if (jsonMatch) {
        parsed = JSON.parse(jsonMatch[1]);
      } else {
        throw new Error('AI 返回格式异常');
      }
    }

    return NextResponse.json({
      success: true,
      data: parsed,
      section,
      mode: isAppend ? 'append' : 'reroll',
      cacheStats: result.cacheStats,
      cacheStatusText: formatCacheStats(result.cacheStats),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('Reroll/Append error:', message);
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
