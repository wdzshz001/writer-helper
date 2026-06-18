import { NextResponse } from 'next/server';
import { buildAnalysisPrompt } from '@/lib/prompts';
import { callDeepSeek } from '@/lib/deepseek';
import { fetchSource } from '@/lib/fetch-source';
import { formatCacheStats } from '@/lib/cache-tracker';
import type { AnalysisResult } from '@/types';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { characterName, workName, sourceUrl, manualText } = body;

    if (!characterName?.trim()) {
      return NextResponse.json(
        { success: false, error: '请输入角色名' },
        { status: 400 }
      );
    }

    // Step 1: Fetch source material
    const source = await fetchSource(sourceUrl, manualText);
    const sourceNote = source.source === 'model-knowledge'
      ? '（基于 AI 训练数据，可能不是最新信息）'
      : '';

    // Step 2: Build prompts
    const messages = buildAnalysisPrompt(
      characterName.trim(),
      source.text || `角色《${characterName.trim()}》${workName ? `，出自《${workName.trim()}》` : ''}。请根据你对这个角色的了解进行分析。`,
      workName?.trim()
    );

    // Step 3: Call DeepSeek
    const result = await callDeepSeek(messages);

    // Step 4: Parse response
    let parsed: AnalysisResult;
    try {
      parsed = JSON.parse(result.content);
    } catch {
      // Try to extract JSON from markdown code blocks
      const jsonMatch = result.content.match(/```(?:json)?\s*([\s\S]*?)```/);
      if (jsonMatch) {
        parsed = JSON.parse(jsonMatch[1]);
      } else {
        throw new Error('AI 返回格式异常，请重试');
      }
    }

    // Step 5: Validate structure
    if (!parsed.character?.name) {
      throw new Error('AI 未返回有效的角色信息');
    }

    // Step 6: Return result (include source text for reroll)
    return NextResponse.json({
      success: true,
      data: {
        character: {
          ...parsed.character,
          source_type: 'extracted',
          source_work: parsed.character.source_work || workName || '',
        },
        abilities: (parsed.abilities || []).map((a) => ({
          ...a,
          source_role: parsed.character.name,
          source_work: parsed.character.source_work || workName || '',
        })),
        quotes: parsed.quotes || [],
      },
      cacheStats: result.cacheStats,
      sourceNote,
      sourceText: source.text,  // Pass raw source for reroll
      cacheStatusText: formatCacheStats(result.cacheStats),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('Analyze error:', message);
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
