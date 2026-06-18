import initSqlJs, { Database } from 'sql.js';
import { promises as fs } from 'fs';
import path from 'path';

const DB_PATH = process.env.DATABASE_PATH || path.join(process.cwd(), 'data', 'app.db');

let db: Database | null = null;

export async function getDb(): Promise<Database> {
  if (db) {
    runMigrations(db);
    return db;
  }

  // Ensure data directory exists
  await fs.mkdir(path.dirname(DB_PATH), { recursive: true });

  // Find WASM at runtime (not bundled)
  const wasmPath = process.env.SQLJS_WASM_PATH
    || path.join(process.cwd(), 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm');

  const SQL = await initSqlJs({
    locateFile: () => wasmPath,
  });

  // Try to load existing database
  try {
    const buffer = await fs.readFile(DB_PATH);
    db = new SQL.Database(buffer);
  } catch {
    db = new SQL.Database();
  }

  // Enable WAL mode for better performance
  db.run('PRAGMA journal_mode=WAL');
  db.run('PRAGMA foreign_keys=ON');

  createTables(db);
  return db;
}

function createTables(db: Database): void {
  db.run(`
    CREATE TABLE IF NOT EXISTS abilities (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      sub_category TEXT DEFAULT '',
      mechanism TEXT DEFAULT '',
      limitation TEXT DEFAULT '',
      flavor TEXT DEFAULT '',
      source_role TEXT DEFAULT '',
      source_work TEXT DEFAULT '',
      source_chapter TEXT DEFAULT '',
      tags TEXT DEFAULT '[]',
      combo_hints TEXT DEFAULT '[]',
      prerequisite_abilities TEXT DEFAULT '[]',
      power_level INTEGER DEFAULT 5,
      rarity TEXT DEFAULT 'common',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS characters (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      alias TEXT DEFAULT '',
      source_type TEXT DEFAULT 'extracted',
      source_work TEXT DEFAULT '',
      appearance TEXT DEFAULT '',
      personality_tags TEXT DEFAULT '[]',
      core_appeal TEXT DEFAULT '',
      background_summary TEXT DEFAULT '',
      growth_turning_points TEXT DEFAULT '[]',
      abilities TEXT DEFAULT '[]',
      secrets TEXT DEFAULT '[]',
      humor_points TEXT DEFAULT '[]',
      memory_hooks TEXT DEFAULT '[]',
      archetype_tags TEXT DEFAULT '[]',
      voice_sample TEXT DEFAULT '',
      organizations TEXT DEFAULT '[]',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS quotes (
      id TEXT PRIMARY KEY,
      text TEXT NOT NULL,
      context TEXT DEFAULT '',
      source_work TEXT DEFAULT '',
      source_role TEXT DEFAULT '',
      scene_type TEXT DEFAULT '',
      emotion_tags TEXT DEFAULT '[]',
      technique_tags TEXT DEFAULT '[]',
      memorability INTEGER DEFAULT 3,
      created_at TEXT DEFAULT (datetime('now'))
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS organizations (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT DEFAULT '',
      scale TEXT DEFAULT '',
      source_work TEXT DEFAULT '',
      headquarters TEXT DEFAULT '',
      inheritance_trait TEXT DEFAULT '',
      structure TEXT DEFAULT '{}',
      factions TEXT DEFAULT '[]',
      signature_abilities TEXT DEFAULT '[]',
      entry_requirements TEXT DEFAULT '',
      promotion_rules TEXT DEFAULT '',
      typical_relations TEXT DEFAULT '[]',
      key_members TEXT DEFAULT '[]',
      background TEXT DEFAULT '',
      known_members TEXT DEFAULT '[]',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS world_settings (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      source_work TEXT DEFAULT '',
      era TEXT DEFAULT '',
      power_system_type TEXT DEFAULT '',
      power_system_detail TEXT DEFAULT '',
      background TEXT DEFAULT '',
      race_system TEXT DEFAULT '',
      social_structure TEXT DEFAULT '',
      core_conflict TEXT DEFAULT '',
      distinctive_features TEXT DEFAULT '[]',
      similarity_vectors TEXT DEFAULT '{}',
      created_at TEXT DEFAULT (datetime('now'))
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    )
  `);

  // Insert default settings if not exists
  const existing = db.exec("SELECT key FROM settings WHERE key = 'theme'");
  if (!existing.length || !existing[0].values.length) {
    db.run("INSERT INTO settings (key, value) VALUES ('theme', 'system')");
    db.run("INSERT INTO settings (key, value) VALUES ('temperature', '0.7')");
    db.run("INSERT INTO settings (key, value) VALUES ('max_tokens', '4000')");
    db.run("INSERT INTO settings (key, value) VALUES ('default_model', 'deepseek-chat')");
    db.run("INSERT INTO settings (key, value) VALUES ('merge_strategy', 'smart_merge')");
  }
}

function runMigrations(d: Database): void {
  try { d.run("ALTER TABLE organizations ADD COLUMN background TEXT DEFAULT ''"); } catch { /* ok */ }
  try { d.run("ALTER TABLE organizations ADD COLUMN known_members TEXT DEFAULT '[]'"); } catch { /* ok */ }
  try { d.run("ALTER TABLE characters ADD COLUMN organizations TEXT DEFAULT '[]'"); } catch { /* ok */ }
  try { d.run("ALTER TABLE world_settings ADD COLUMN power_system_detail TEXT DEFAULT ''"); } catch { /* ok */ }
  try { d.run("ALTER TABLE world_settings ADD COLUMN background TEXT DEFAULT ''"); } catch { /* ok */ }
  try { d.run("ALTER TABLE organizations ADD COLUMN source_work TEXT DEFAULT ''"); } catch { /* ok */ }
}

export async function saveDb(): Promise<void> {
  if (!db) return;
  const data = db.export();
  const buffer = Buffer.from(data);
  await fs.writeFile(DB_PATH, buffer);
}

// ===== Character CRUD =====

export async function insertCharacter(character: Record<string, unknown>): Promise<void> {
  const d = await getDb();
  const fields = Object.keys(character);
  const placeholders = fields.map(() => '?').join(', ');
  const values = fields.map((f) => {
    const v = character[f];
    return typeof v === 'object' ? JSON.stringify(v) : String(v ?? '');
  });

  d.run(
    `INSERT OR REPLACE INTO characters (${fields.join(', ')}) VALUES (${placeholders})`,
    values
  );
  await saveDb();
}

export async function getCharacter(id: string): Promise<Record<string, unknown> | null> {
  const d = await getDb();
  const result = d.exec('SELECT * FROM characters WHERE id = ?', [id]);
  if (!result.length || !result[0].values.length) return null;
  return rowToObject(result[0].columns, result[0].values[0]);
}

export async function findCharacterByName(name: string): Promise<Record<string, unknown> | null> {
  const d = await getDb();
  const result = d.exec('SELECT * FROM characters WHERE name = ? LIMIT 1', [name]);
  if (!result.length || !result[0].values.length) return null;
  return rowToObject(result[0].columns, result[0].values[0]);
}

export async function listCharacters(): Promise<Record<string, unknown>[]> {
  const d = await getDb();
  const result = d.exec(
    'SELECT id, name, alias, source_type, source_work, core_appeal, personality_tags, archetype_tags, appearance, background_summary, voice_sample, secrets, humor_points, memory_hooks, growth_turning_points, abilities as character_abilities, organizations, created_at FROM characters ORDER BY created_at DESC LIMIT 50'
  );
  if (!result.length) return [];
  return result[0].values.map((row) => rowToObject(result[0].columns, row));
}

export async function getCharacterAbilities(characterId: string): Promise<Record<string, unknown>[]> {
  const d = await getDb();
  const result = d.exec(
    'SELECT a.* FROM abilities a JOIN characters c ON a.source_work = c.source_work AND a.source_role = c.name WHERE c.id = ?',
    [characterId]
  );
  if (!result.length) return [];
  return result[0].values.map((row) => rowToObject(result[0].columns, row));
}

export async function deleteCharacter(id: string): Promise<void> {
  const d = await getDb();
  const char = await getCharacter(id);
  if (char) {
    d.run('DELETE FROM abilities WHERE source_role = ? AND source_work = ?', [
      char.name as string,
      char.source_work as string,
    ]);
    d.run('DELETE FROM quotes WHERE source_role = ? AND source_work = ?', [
      char.name as string,
      char.source_work as string,
    ]);
    d.run('DELETE FROM characters WHERE id = ?', [id]);
    await saveDb();
  }
}

export async function deleteAbility(id: string): Promise<void> {
  const d = await getDb();
  d.run('DELETE FROM abilities WHERE id = ?', [id]);
  await saveDb();
}

export async function listOrganizations(): Promise<Record<string, unknown>[]> {
  const d = await getDb();
  const result = d.exec(
    'SELECT * FROM organizations ORDER BY created_at DESC LIMIT 50'
  );
  if (!result.length) return [];
  return result[0].values.map((row) => rowToObject(result[0].columns, row));
}

export async function listWorldSettings(): Promise<Record<string, unknown>[]> {
  const d = await getDb();
  const result = d.exec('SELECT * FROM world_settings ORDER BY created_at DESC LIMIT 50');
  if (!result.length) return [];
  return result[0].values.map((row) => rowToObject(result[0].columns, row));
}

export async function deleteWorldSetting(id: string): Promise<void> {
  const d = await getDb();
  d.run('DELETE FROM world_settings WHERE id = ?', [id]);
  await saveDb();
}

export async function deleteOrganization(id: string): Promise<void> {
  const d = await getDb();
  d.run('DELETE FROM organizations WHERE id = ?', [id]);
  await saveDb();
}

export async function deleteQuote(id: string): Promise<void> {
  const d = await getDb();
  d.run('DELETE FROM quotes WHERE id = ?', [id]);
  await saveDb();
}

// ===== Ability CRUD =====

export async function insertAbility(ability: Record<string, unknown>): Promise<void> {
  const d = await getDb();
  const fields = Object.keys(ability);
  const placeholders = fields.map(() => '?').join(', ');
  const values = fields.map((f) => {
    const v = ability[f];
    return typeof v === 'object' ? JSON.stringify(v) : String(v ?? '');
  });

  d.run(
    `INSERT OR REPLACE INTO abilities (${fields.join(', ')}) VALUES (${placeholders})`,
    values
  );
  await saveDb();
}

export async function getAbilitiesBySource(work: string, role?: string): Promise<Record<string, unknown>[]> {
  const d = await getDb();
  let sql = 'SELECT * FROM abilities WHERE source_work = ?';
  const params: string[] = [work];
  if (role) {
    sql += ' AND source_role = ?';
    params.push(role);
  }
  const result = d.exec(sql, params);
  if (!result.length) return [];
  return result[0].values.map((row) => rowToObject(result[0].columns, row));
}

export async function listAbilities(): Promise<Record<string, unknown>[]> {
  const d = await getDb();
  const result = d.exec(
    'SELECT * FROM abilities ORDER BY created_at DESC LIMIT 100'
  );
  if (!result.length) return [];
  return result[0].values.map((row) => rowToObject(result[0].columns, row));
}

export async function searchAbilities(query: string): Promise<Record<string, unknown>[]> {
  const d = await getDb();
  const result = d.exec(
    'SELECT * FROM abilities WHERE name LIKE ? OR category LIKE ? OR source_role LIKE ? OR source_work LIKE ? OR tags LIKE ? ORDER BY created_at DESC LIMIT 50',
    [`%${query}%`, `%${query}%`, `%${query}%`, `%${query}%`, `%${query}%`]
  );
  if (!result.length) return [];
  return result[0].values.map((row) => rowToObject(result[0].columns, row));
}

// ===== Quote CRUD =====

export async function insertQuote(quote: Record<string, unknown>): Promise<void> {
  const d = await getDb();
  const fields = Object.keys(quote);
  const placeholders = fields.map(() => '?').join(', ');
  const values = fields.map((f) => {
    const v = quote[f];
    return typeof v === 'object' ? JSON.stringify(v) : String(v ?? '');
  });

  d.run(
    `INSERT OR REPLACE INTO quotes (${fields.join(', ')}) VALUES (${placeholders})`,
    values
  );
  await saveDb();
}

export async function listQuotes(): Promise<Record<string, unknown>[]> {
  const d = await getDb();
  const result = d.exec(
    'SELECT * FROM quotes ORDER BY created_at DESC LIMIT 100'
  );
  if (!result.length) return [];
  return result[0].values.map((row) => rowToObject(result[0].columns, row));
}

export async function searchQuotes(query: string): Promise<Record<string, unknown>[]> {
  const d = await getDb();
  const result = d.exec(
    'SELECT * FROM quotes WHERE text LIKE ? OR context LIKE ? OR source_role LIKE ? OR source_work LIKE ? OR scene_type LIKE ? ORDER BY created_at DESC LIMIT 50',
    [`%${query}%`, `%${query}%`, `%${query}%`, `%${query}%`, `%${query}%`]
  );
  if (!result.length) return [];
  return result[0].values.map((row) => rowToObject(result[0].columns, row));
}

// ===== Settings =====

export async function getSetting(key: string): Promise<string | null> {
  const d = await getDb();
  const result = d.exec('SELECT value FROM settings WHERE key = ?', [key]);
  if (!result.length || !result[0].values.length) return null;
  return result[0].values[0][0] as string;
}

export async function setSetting(key: string, value: string): Promise<void> {
  const d = await getDb();
  d.run('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [key, value]);
  await saveDb();
}

export async function getAllSettings(): Promise<Record<string, string>> {
  const d = await getDb();
  const result = d.exec('SELECT key, value FROM settings');
  if (!result.length) return {};
  const settings: Record<string, string> = {};
  for (const row of result[0].values) {
    settings[row[0] as string] = row[1] as string;
  }
  return settings;
}

// ===== Stats =====

export async function getStats(): Promise<{
  abilities: number;
  characters: number;
  quotes: number;
  organizations: number;
  worldSettings: number;
}> {
  const d = await getDb();
  const tables = ['abilities', 'characters', 'quotes', 'organizations', 'world_settings'];
  const stats: Record<string, number> = {};
  for (const table of tables) {
    const result = d.exec(`SELECT COUNT(*) FROM ${table}`);
    stats[table] = result[0]?.values[0]?.[0] as number ?? 0;
  }
  return {
    abilities: stats.abilities,
    characters: stats.characters,
    quotes: stats.quotes,
    organizations: stats.organizations,
    worldSettings: stats.world_settings,
  };
}

// ===== Helpers =====

function rowToObject(columns: string[], row: SqlValue[]): Record<string, unknown> {
  const obj: Record<string, unknown> = {};
  columns.forEach((col, i) => {
    const val = row[i];
    // Try to parse JSON fields
    if (typeof val === 'string' && (val.startsWith('[') || val.startsWith('{'))) {
      try {
        obj[col] = JSON.parse(val);
      } catch {
        obj[col] = val;
      }
    } else {
      obj[col] = val;
    }
  });
  return obj;
}

type SqlValue = number | string | Uint8Array | null;
