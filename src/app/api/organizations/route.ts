import { NextResponse } from 'next/server';
import { buildOrganizationPrompt, buildBindingPrompt } from '@/lib/prompts';
import { callDeepSeek } from '@/lib/deepseek';
import { fetchSource } from '@/lib/fetch-source';
import { getDb, insertCharacter } from '@/lib/db';
import crypto from 'crypto';

function uid(): string { return crypto.randomUUID(); }

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action, mode } = body;

    // === SAVE ===
    if (action === 'save') {
      const { organization, bindings } = body;
      const db = await getDb();

      const orgId = uid();

      // Only insert columns that exist in the table
      const validColumns = [
        'name', 'type', 'source_work', 'scale', 'headquarters', 'inheritance_trait',
        'structure', 'factions', 'signature_abilities',
        'entry_requirements', 'promotion_rules',
        'typical_relations', 'key_members', 'background', 'known_members',
      ];
      const safeFields: string[] = [];
      const safeVals: (number | string | Uint8Array | null)[] = [];
      for (const f of validColumns) {
        if (f in organization) {
          safeFields.push(f);
          const v = organization[f];
          safeVals.push(typeof v === 'object' ? JSON.stringify(v) : String(v ?? ''));
        }
      }

      const ph = safeFields.map(() => '?').join(', ');
      db.run(
        `INSERT INTO organizations (id, ${safeFields.join(', ')}, created_at, updated_at) VALUES (?, ${ph}, datetime('now'), datetime('now'))`,
        [orgId, ...safeVals]
      );

      // Apply bindings: update characters with org membership
      if (bindings?.length) {
        for (const b of bindings) {
          if (b.should_bind && b.character_id) {
            const existing = db.exec('SELECT * FROM characters WHERE id = ?', [b.character_id]);
            if (existing.length && existing[0].values.length) {
              const char = existing[0].values[0];
              const colIdx = existing[0].columns.indexOf('organizations');
              // We'll add an organizations field to characters if not exists
              // For now, store as a simple JSON array
              try {
                const orgs = colIdx >= 0 && char[colIdx]
                  ? JSON.parse(char[colIdx] as string)
                  : [];
                if (!orgs.find((o: { id: string }) => o.id === orgId)) {
                  orgs.push({ id: orgId, name: organization.name, role: b.role });
                }
                db.run('UPDATE characters SET organizations = ? WHERE id = ?', [
                  JSON.stringify(orgs), b.character_id,
                ]);
              } catch { /* field might not exist yet */ }
            }
          }
        }
      }

      const { saveDb } = await import('@/lib/db');
      await saveDb();
      return NextResponse.json({ success: true, id: orgId });
    }

    // === BINDING ===
    if (action === 'binding') {
      const { organization } = body;
      const db = await getDb();

      // Get all characters
      const result = db.exec('SELECT id, name, personality_tags, archetype_tags, source_work, source_type, core_appeal, background_summary FROM characters LIMIT 50');
      if (!result.length) {
        return NextResponse.json({ success: true, bindings: [] });
      }

      const characters = result[0].values.map((row) => {
        const obj: Record<string, unknown> = {};
        result[0].columns.forEach((col, i) => { obj[col] = row[i]; });
        return obj;
      });

      const charsJson = JSON.stringify(characters.map((c) => ({
        id: c.id,
        name: c.name,
        personality_tags: c.personality_tags,
        archetype_tags: c.archetype_tags,
        source_work: c.source_work,
        core_appeal: c.core_appeal,
      })));

      const messages = buildBindingPrompt(
        JSON.stringify(organization),
        charsJson
      );

      const aiResult = await callDeepSeek(messages);

      let bindings;
      try { bindings = JSON.parse(aiResult.content); } catch {
        const m = aiResult.content.match(/```(?:json)?\s*([\s\S]*?)```/);
        if (m) bindings = JSON.parse(m[1]);
      }

      return NextResponse.json({
        success: true,
        bindings: Array.isArray(bindings) ? bindings : [],
        cacheStats: aiResult.cacheStats,
      });
    }

    // === GENERATE ===
    if (mode === 'keyword' || mode === 'extract' || mode === 'reverse') {
      // Fetch ability pool
      let abilityPoolText = '';
      let characterList = '';
      let sourceText = '';

      if (mode === 'keyword' || mode === 'reverse') {
        try {
          const db = await getDb();
          const r = db.exec('SELECT name, category, mechanism, limitation, flavor, source_role FROM abilities ORDER BY RANDOM() LIMIT 6');
          if (r.length && r[0].values.length) {
            abilityPoolText = r[0].values.map((row, i) =>
              `[${i + 1}] ${row[0]} (${row[1] || ''}): ${(row[2] as string || '').slice(0, 60)} — ${(row[4] as string || '')}`
            ).join('\n');
          }
        } catch { /* empty */ }
      }

      if (mode === 'reverse') {
        const { characterIds } = body;
        if (!characterIds?.length) {
          return NextResponse.json({ success: false, error: '请选择至少 1 个角色' }, { status: 400 });
        }
        try {
          const db = await getDb();
          const ids = characterIds.map((id: string) => `'${id}'`).join(',');
          const r = db.exec(`SELECT name, personality_tags, archetype_tags, core_appeal, background_summary, source_work FROM characters WHERE id IN (${ids})`);
          if (r.length && r[0].values.length) {
            characterList = r[0].values.map((row) => {
              const obj: Record<string, unknown> = {};
              r[0].columns.forEach((col, i) => { obj[col] = row[i]; });
              return `- ${obj.name}：${obj.core_appeal || ''} [${(obj.archetype_tags as string) || ''}]`;
            }).join('\n');
          }
        } catch { /* empty */ }
      }

      if (mode === 'extract') {
        const { workName, sourceUrl } = body;
        if (!workName?.trim()) {
          return NextResponse.json({ success: false, error: '请输入作品名' }, { status: 400 });
        }
        const source = await fetchSource(sourceUrl, undefined);
        sourceText = source.text;
      }

      const messages = buildOrganizationPrompt(
        mode,
        {
          keywords: body.keywords,
          workName: body.workName,
          sourceText,
          characters: characterList,
          abilityPool: abilityPoolText,
        }
      );

      const aiResult = await callDeepSeek(messages);

      let organizations;
      try { organizations = JSON.parse(aiResult.content); } catch {
        const m = aiResult.content.match(/```(?:json)?\s*([\s\S]*?)```/);
        if (m) organizations = JSON.parse(m[1]);
      }

      if (!organizations) throw new Error('AI 返回格式异常');

      // Normalize to array
      const orgList = Array.isArray(organizations) ? organizations : [organizations];
      if (!orgList.length || !orgList[0]?.name) throw new Error('未生成有效势力');

      return NextResponse.json({
        success: true,
        organizations: orgList,
        cacheStats: aiResult.cacheStats,
        abilityPoolUsed: !!abilityPoolText,
      });
    }

    return NextResponse.json({ success: false, error: '无效操作' }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: (error as Error).message },
      { status: 500 }
    );
  }
}
