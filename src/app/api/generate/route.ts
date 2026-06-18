import { NextResponse } from 'next/server';
import { buildGenerationPrompt, buildGenerationRerollPrompt, buildGenerationAppendPrompt, type RerollSection } from '@/lib/prompts';
import { callDeepSeek } from '@/lib/deepseek';
import { getDb } from '@/lib/db';
import { formatCacheStats } from '@/lib/cache-tracker';
import type { GenerationResult } from '@/types';

// Serialize + extract reference info
let lastReferences: { name: string; source: string }[] = [];

function serializeAbilityPool(abilities: Record<string, unknown>[]): string {
  if (!abilities.length) return '';
  const shuffled = [...abilities].sort(() => Math.random() - 0.5);
  const sample = shuffled.slice(0, 10);
  // Save reference info
  lastReferences = sample.map((a) => ({
    name: (a.name as string) || '',
    source: (a.source_role as string) || (a.source_work as string) || '',
  })).filter((r) => r.name);
  return sample.map((a, i) =>
    `[${i + 1}] name="${a.name}", category="${a.category || ''}", sub_category="${a.sub_category || ''}", mechanism="${(a.mechanism as string || '').slice(0, 80)}", limitation="${(a.limitation as string || '').slice(0, 60)}", flavor="${a.flavor || ''}", power_level=${a.power_level || 5}, rarity="${a.rarity || 'common'}"`
  ).join('\n');
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { keywords, mode, section, currentResult } = body;

    // Validate keywords
    const keywordList: string[] = Array.isArray(keywords) ? keywords.filter(Boolean) : [];
    if (!keywordList.length) {
      return NextResponse.json(
        { success: false, error: '请输入至少一个关键词' },
        { status: 400 }
      );
    }

    // Fetch ability pool
    let abilityPoolText = '';
    try {
      const db = await getDb();
      const result = db.exec('SELECT * FROM abilities ORDER BY RANDOM() LIMIT 10');
      if (result.length && result[0].values.length) {
        const columns = result[0].columns;
        const abilities = result[0].values.map((row) => {
          const obj: Record<string, unknown> = {};
          columns.forEach((col, i) => {
            let val: unknown = row[i];
            if (typeof val === 'string' && (val.startsWith('[') || val.startsWith('{'))) {
              try { val = JSON.parse(val); } catch { /* keep string */ }
            }
            obj[col] = val;
          });
          return obj;
        });
        abilityPoolText = serializeAbilityPool(abilities);
      }
    } catch (err) {
      console.warn('Failed to fetch ability pool:', err);
    }

    // Determine mode: initial generation vs reroll vs append
    const isReroll = mode === 'reroll' && section && currentResult;
    const isAppend = mode === 'append' && body.existingItems;

    let messages;
    if (isReroll) {
      messages = buildGenerationRerollPrompt(
        section as RerollSection,
        keywordList,
        typeof currentResult === 'string' ? currentResult : JSON.stringify(currentResult),
        abilityPoolText,
      );
    } else if (isAppend) {
      messages = buildGenerationAppendPrompt(keywordList, abilityPoolText, body.existingItems);
    } else {
      messages = buildGenerationPrompt(keywordList, abilityPoolText);
    }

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

    // Handle append mode: return raw abilities array, not full character
    if (isAppend) {
      const newAbilities = Array.isArray(parsed) ? parsed : (parsed.abilities || []);
      return NextResponse.json({
        success: true,
        data: newAbilities,
        mode: 'append',
        cacheStats: result.cacheStats,
        references: lastReferences,
      });
    }

    // Validate full generation
    if (!parsed.character?.name) {
      throw new Error('AI 未返回有效的角色信息');
    }

    // Build result
    const generationResult: GenerationResult = {
      character: {
        ...parsed.character,
        source_type: 'original',
        source_work: '',
      },
      abilities: (parsed.abilities || []).map((a: Record<string, unknown>) => ({
        ...a,
        source_role: parsed.character.name,
        source_work: '',
      })),
    };

    return NextResponse.json({
      success: true,
      data: generationResult,
      section: isReroll ? section : undefined,
      cacheStats: result.cacheStats,
      cacheStatusText: formatCacheStats(result.cacheStats),
      references: lastReferences,
      poolSize: abilityPoolText ? '能力池有数据' : '能力池为空，AI 完全原创',
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('Generate error:', message);
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
