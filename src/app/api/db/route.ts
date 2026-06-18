import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import {
  insertCharacter,
  insertAbility,
  insertQuote,
  getCharacter,
  findCharacterByName,
  getSetting,
  getDb,
  listCharacters,
  listAbilities,
  listQuotes,
  searchAbilities,
  searchQuotes,
  getStats,
  deleteCharacter,
  deleteAbility,
  deleteQuote,
  deleteOrganization,
  deleteWorldSetting,
  listOrganizations,
  listWorldSettings,
  saveDb,
} from '@/lib/db';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

function uid(): string {
  return crypto.randomUUID();
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');
    const table = searchParams.get('table');

    if (action === 'export') {
      const dbPath = process.env.DATABASE_PATH || path.join(process.cwd(), 'data', 'app.db');
      await saveDb();
      const buffer = fs.readFileSync(dbPath);
      return new NextResponse(buffer, {
        headers: {
          'Content-Type': 'application/octet-stream',
          'Content-Disposition': `attachment; filename="creator-helper-backup-${Date.now()}.db"`,
        },
      });
    }

    if (table === 'characters' && action === 'list') {
      const q = searchParams.get('q');
      const characters = await listCharacters();
      // Filter by search query if provided
      if (q) {
        const lower = q.toLowerCase();
        return NextResponse.json({
          characters: characters.filter((c) => {
            const name = (c.name as string || '').toLowerCase();
            const work = (c.source_work as string || '').toLowerCase();
            const appeal = (c.core_appeal as string || '').toLowerCase();
            const tags = JSON.stringify(c.archetype_tags || '').toLowerCase();
            return name.includes(lower) || work.includes(lower) || appeal.includes(lower) || tags.includes(lower);
          }),
        });
      }
      return NextResponse.json({ characters });
    }

    if (table === 'abilities' && action === 'list') {
      const q = searchParams.get('q');
      const abilities = q ? await searchAbilities(q) : await listAbilities();
      return NextResponse.json({ abilities });
    }

    if (table === 'quotes' && action === 'list') {
      const q = searchParams.get('q');
      const quotes = q ? await searchQuotes(q) : await listQuotes();
      return NextResponse.json({ quotes });
    }

    if (table === 'organizations' && action === 'list') {
      const orgs = await listOrganizations();
      return NextResponse.json({ organizations: orgs });
    }

    if (table === 'worlds' && action === 'list') {
      const worlds = await listWorldSettings();
      return NextResponse.json({ worlds });
    }

    if (action === 'stats') {
      const stats = await getStats();
      return NextResponse.json(stats);
    }

    return NextResponse.json({ error: '无效查询' }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: String(error) },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action, data } = body;

    if (action === 'save_all' && data) {
      const strategy = body.merge_strategy || await getSetting('merge_strategy') || 'smart_merge';
      const charName = data.character?.name as string;
      const existing = charName ? await findCharacterByName(charName) : null;

      let charId: string;
      let mergedAbilities = 0;
      let mergedQuotes = 0;
      let action_taken = 'created';

      if (existing && strategy !== 'create_new') {
        // === MERGE or REPLACE ===
        charId = existing.id as string;

        if (strategy === 'replace') {
          await insertCharacter({
            id: charId,
            ...data.character,
            created_at: existing.created_at,
            updated_at: new Date().toISOString(),
          });
          const db = await getDb();
          db.run('DELETE FROM abilities WHERE source_role = ?', [charName]);
          db.run('DELETE FROM quotes WHERE source_role = ?', [charName]);
          action_taken = 'replaced';
        } else {
          // smart_merge
          await insertCharacter({
            id: charId,
            ...data.character,
            created_at: existing.created_at,
            updated_at: new Date().toISOString(),
          });

          const db = await getDb();
          // Merge abilities: dedup by name
          if (data.abilities?.length) {
            const existingAbilities = db.exec(
              'SELECT name FROM abilities WHERE source_role = ?', [charName]
            );
            const existingNames = new Set(
              existingAbilities.length ? existingAbilities[0].values.map((r) => r[0] as string) : []
            );

            for (const ability of data.abilities) {
              if (!existingNames.has(ability.name)) {
                const id = uid();
                await insertAbility({
                  id,
                  ...ability,
                  source_role: charName,
                  source_work: data.character.source_work,
                  created_at: new Date().toISOString(),
                  updated_at: new Date().toISOString(),
                });
                mergedAbilities++;
              }
            }
          }

          // Merge quotes: dedup by text (first 60 chars)
          if (data.quotes?.length) {
            const existingQuotes = db.exec(
              'SELECT text FROM quotes WHERE source_role = ?', [charName]
            );
            const existingTexts = new Set(
              existingQuotes.length
                ? existingQuotes[0].values.map((r) => (r[0] as string).slice(0, 60))
                : []
            );

            for (const quote of data.quotes) {
              const key = (quote.text as string).slice(0, 60);
              if (!existingTexts.has(key)) {
                const id = uid();
                await insertQuote({
                  id,
                  ...quote,
                  source_role: charName,
                  source_work: data.character.source_work,
                  created_at: new Date().toISOString(),
                });
                mergedQuotes++;
              }
            }
          }
          action_taken = 'merged';
        }
        await saveDb();
      } else {
        // === CREATE NEW ===
        charId = uid();
        await insertCharacter({
          id: charId,
          ...data.character,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
      }

      // Insert abilities (for new characters, or replaced ones)
      const abilityIds: string[] = [];
      if ((action_taken === 'created' || action_taken === 'replaced') && data.abilities?.length) {
        for (const ability of data.abilities) {
          const id = uid();
          await insertAbility({
            id,
            ...ability,
            source_role: data.character.name,
            source_work: data.character.source_work,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          });
          abilityIds.push(id);
        }
      }

      // Insert quotes (for new characters, or replaced ones)
      const quoteIds: string[] = [];
      if ((action_taken === 'created' || action_taken === 'replaced') && data.quotes?.length) {
        for (const quote of data.quotes) {
          const id = uid();
          await insertQuote({
            id,
            ...quote,
            source_role: data.character.name,
            source_work: data.character.source_work,
            created_at: new Date().toISOString(),
          });
          quoteIds.push(id);
        }
      }

      await saveDb();
      revalidatePath('/');
      return NextResponse.json({
        success: true,
        action_taken,
        merged_abilities: mergedAbilities,
        merged_quotes: mergedQuotes,
        ids: { character: charId, abilities: abilityIds, quotes: quoteIds },
      });
    }

    if (action === 'get_character' && data?.id) {
      const character = await getCharacter(data.id as string);
      if (!character) {
        return NextResponse.json(
          { success: false, error: '角色不存在' },
          { status: 404 }
        );
      }
      return NextResponse.json({ success: true, data: character });
    }

    if (action === 'delete_character' && data?.id) {
      await deleteCharacter(data.id as string);
      revalidatePath('/');
      return NextResponse.json({ success: true });
    }

    if (action === 'save_ability' && data) {
      const id = uid();
      await insertAbility({
        id,
        ...data,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      return NextResponse.json({ success: true, id });
    }

    if (action === 'delete_ability' && data?.id) {
      await deleteAbility(data.id as string);
      revalidatePath('/');
      return NextResponse.json({ success: true });
    }

    if (action === 'delete_quote' && data?.id) {
      await deleteQuote(data.id as string);
      revalidatePath('/');
      return NextResponse.json({ success: true });
    }

    if (action === 'delete_organization' && data?.id) {
      await deleteOrganization(data.id as string);
      revalidatePath('/');
      return NextResponse.json({ success: true });
    }

    if (action === 'delete_world' && data?.id) {
      await deleteWorldSetting(data.id as string);
      revalidatePath('/');
      return NextResponse.json({ success: true });
    }

    if (action === 'bind_character_org' && data?.character_id && data?.org_id) {
      const db = await getDb();
      // Update character's organizations field
      const char = db.exec('SELECT id, name, organizations FROM characters WHERE id = ?', [data.character_id]);
      if (char.length && char[0].values.length) {
        const row = char[0].values[0];
        const orgs = (() => {
          try {
            const raw = row[2] as string;
            return raw ? JSON.parse(raw) : [];
          } catch { return []; }
        })();
        if (!orgs.find((o: { id: string }) => o.id === data.org_id)) {
          orgs.push({ id: data.org_id, name: data.org_name || '', role: data.role || '成员' });
          db.run('UPDATE characters SET organizations = ? WHERE id = ?', [JSON.stringify(orgs), data.character_id]);
        }
      }
      // Update org's known_members
      const org = db.exec('SELECT id, known_members FROM organizations WHERE id = ?', [data.org_id]);
      if (org.length && org[0].values.length) {
        const members = (() => {
          try { const raw = org[0].values[0][1] as string; return raw ? JSON.parse(raw) : []; }
          catch { return []; }
        })();
        const name = (data.character_name as string) || char?.[0]?.values?.[0]?.[1] || '';
        if (!members.includes(name)) {
          members.push(name);
          db.run('UPDATE organizations SET known_members = ? WHERE id = ?', [JSON.stringify(members), data.org_id]);
        }
      }
      await saveDb();
      return NextResponse.json({ success: true });
    }

    if (action === 'unbind_character_org' && data?.org_id && (data?.character_id || data?.character_name)) {
      const db = await getDb();
      // Resolve character_id if only name provided
      let charId = data.character_id as string;
      if (!charId && data.character_name) {
        const nameResult = db.exec('SELECT id FROM characters WHERE name = ? LIMIT 1', [data.character_name]);
        if (nameResult.length && nameResult[0].values.length) {
          charId = nameResult[0].values[0][0] as string;
        }
      }
      if (!charId) {
        return NextResponse.json({ success: false, error: '未找到角色' }, { status: 404 });
      }
      // Remove from character
      const char = db.exec('SELECT id, organizations FROM characters WHERE id = ?', [charId]);
      if (char.length && char[0].values.length) {
        const orgs = (() => {
          try { const raw = char[0].values[0][1] as string; return raw ? JSON.parse(raw) : []; }
          catch { return []; }
        })();
        const filtered = orgs.filter((o: { id: string }) => o.id !== data.org_id);
        db.run('UPDATE characters SET organizations = ? WHERE id = ?', [JSON.stringify(filtered), charId]);
      }
      // Remove from org
      const org = db.exec('SELECT id, known_members FROM organizations WHERE id = ?', [data.org_id]);
      if (org.length && org[0].values.length) {
        const members = (() => {
          try { const raw = org[0].values[0][1] as string; return raw ? JSON.parse(raw) : []; }
          catch { return []; }
        })();
        const name = data.character_name as string;
        const filtered = members.filter((m: string) => m !== name);
        db.run('UPDATE organizations SET known_members = ? WHERE id = ?', [JSON.stringify(filtered), data.org_id]);
      }
      await saveDb();
      return NextResponse.json({ success: true });
    }

    return NextResponse.json(
      { success: false, error: '无效操作' },
      { status: 400 }
    );
  } catch (error) {
    return NextResponse.json(
      { success: false, error: String(error) },
      { status: 500 }
    );
  }
}
