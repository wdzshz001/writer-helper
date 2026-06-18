import { NextResponse } from 'next/server';
import { buildWorldPrompt, buildSimilarityPrompt } from '@/lib/prompts';
import { callDeepSeek } from '@/lib/deepseek';
import { fetchSource } from '@/lib/fetch-source';
import { getDb, saveDb } from '@/lib/db';
import crypto from 'crypto';

function uid(): string { return crypto.randomUUID(); }

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action } = body;

    // === SAVE ===
    if (action === 'save') {
      const { world } = body;
      const db = await getDb();
      const id = uid();
      const validCols = ['name', 'source_work', 'era', 'power_system_type', 'power_system_detail',
        'race_system', 'social_structure', 'core_conflict', 'distinctive_features', 'background',
        'similarity_vectors'];
      const fields: string[] = [];
      const vals: (number | string | Uint8Array | null)[] = [];
      for (const f of validCols) {
        if (f in world) {
          fields.push(f);
          const v = world[f];
          vals.push(typeof v === 'object' ? JSON.stringify(v) : String(v ?? ''));
        }
      }
      const ph = fields.map(() => '?').join(', ');
      db.run(`INSERT INTO world_settings (id, ${fields.join(', ')}, created_at) VALUES (?, ${ph}, datetime('now'))`, [id, ...vals]);
      await saveDb();
      return NextResponse.json({ success: true, id });
    }

    // === GENERATE / EXTRACT ===
    const { mode } = body;
    if (mode === 'keyword' || mode === 'extract') {
      let sourceText = '';
      if (mode === 'extract') {
        console.log('[worlds] Fetching source for:', body.workName, 'URLs:', body.sourceUrl);
        const src = await fetchSource(body.sourceUrl, undefined);
        sourceText = src.text;
        console.log('[worlds] Source fetched, length:', sourceText.length, 'type:', src.source);
      }

      console.log('[worlds] Building prompt for mode:', mode, 'sourceText length:', sourceText.length);
      const messages = buildWorldPrompt(mode, {
        keywords: body.keywords,
        workName: body.workName,
        sourceText,
      });

      console.log('[worlds] Calling DeepSeek...');
      const result = await callDeepSeek(messages);
      console.log('[worlds] DeepSeek response received, content length:', result.content.length);

      let world;
      try { world = JSON.parse(result.content); } catch {
        const m = result.content.match(/```(?:json)?\s*([\s\S]*?)```/);
        if (m) {
          try { world = JSON.parse(m[1]); } catch { /* keep trying */ }
        }
        // Try extracting from the raw text
        if (!world) {
          try {
            const objMatch = result.content.match(/\{[\s\S]*"name"[\s\S]*\}/);
            if (objMatch) world = JSON.parse(objMatch[0]);
          } catch { /* last resort */ }
        }
      }
      // Normalize common field name variations
      if (!world.name) world.name = world.world_name || world.title || '';
      if (!world.era) world.era = world.background_era || world.time_period || world.setting || '';
      if (!world.power_system_type) world.power_system_type = world.power_system || world.magic_system || '';
      if (!world.power_system_detail) world.power_system_detail = world.power_system_description || world.power_detail || '';
      if (!world.race_system) world.race_system = world.races || world.species || '';
      if (!world.social_structure) world.social_structure = world.society || world.government || '';
      if (!world.core_conflict) world.core_conflict = world.conflict || world.main_conflict || '';
      if (!world.distinctive_features) world.distinctive_features = world.unique_elements || world.features || [];
      if (!world.background) world.background = world.world_background || world.description || '';
      if (typeof world.distinctive_features === 'string') {
        world.distinctive_features = (world.distinctive_features as string).split(/[,，、]/).map((s: string) => s.trim()).filter(Boolean);
      }

      if (!world?.name) {
        console.error('World parse failed. Raw content:', result.content.slice(0, 500));
        throw new Error('AI 返回格式不包含名称字段，请重试');
      }

      // === SIMILARITY ===
      let similarities: unknown[] = [];
      try {
        const db = await getDb();
        const r = db.exec('SELECT id, name, era, power_system_type, race_system, social_structure, core_conflict, distinctive_features FROM world_settings LIMIT 20');
        if (r.length && r[0].values.length) {
          const existingWorlds = r[0].values.map((row) => {
            const obj: Record<string, unknown> = {};
            r[0].columns.forEach((col, i) => { obj[col] = row[i]; });
            return obj;
          });
          const simMessages = buildSimilarityPrompt(
            JSON.stringify(world),
            JSON.stringify(existingWorlds)
          );
          const simResult = await callDeepSeek(simMessages);
          try { similarities = JSON.parse(simResult.content); } catch {
            const m2 = simResult.content.match(/```(?:json)?\s*([\s\S]*?)```/);
            if (m2) similarities = JSON.parse(m2[1]);
          }
        }
      } catch { /* ignore similarity errors */ }

      return NextResponse.json({
        success: true,
        world,
        similarities: Array.isArray(similarities) ? similarities : [],
        cacheStats: result.cacheStats,
      });
    }

    // === SIMILARITY (re-run for existing world) ===
    if (action === 'similarity') {
      const { world } = body;
      if (!world?.name) return NextResponse.json({ success: false, error: '缺少世界观数据' }, { status: 400 });

      const db = await getDb();
      const r = db.exec('SELECT id, name, era, power_system_type, race_system, social_structure, core_conflict, distinctive_features FROM world_settings WHERE id != ? LIMIT 20',
        [body.worldId || '']);
      let similarities: unknown[] = [];
      if (r.length && r[0].values.length) {
        const existingWorlds = r[0].values.map((row) => {
          const obj: Record<string, unknown> = {};
          r[0].columns.forEach((col, i) => { obj[col] = row[i]; });
          return obj;
        });
        const simMessages = buildSimilarityPrompt(JSON.stringify(world), JSON.stringify(existingWorlds));
        const simResult = await callDeepSeek(simMessages);
        try { similarities = JSON.parse(simResult.content); } catch {
          const m2 = simResult.content.match(/```(?:json)?\s*([\s\S]*?)```/);
          if (m2) similarities = JSON.parse(m2[1]);
        }
      }
      return NextResponse.json({ success: true, similarities: Array.isArray(similarities) ? similarities : [] });
    }

    // === UPDATE_SIMILARITY ===
    if (action === 'update_similarity') {
      const { worldId, similarities } = body;
      if (!worldId) return NextResponse.json({ success: false, error: '缺少世界观ID' }, { status: 400 });
      const db = await getDb();
      db.run('UPDATE world_settings SET similarity_vectors = ? WHERE id = ?',
        [JSON.stringify(similarities || []), worldId]);
      await saveDb();
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ success: false, error: '无效操作' }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ success: false, error: (error as Error).message }, { status: 500 });
  }
}
