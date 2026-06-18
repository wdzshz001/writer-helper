// ===== 能力池 =====
export interface Ability {
  id: string;
  name: string;
  category: string;
  sub_category: string;
  mechanism: string;
  limitation: string;
  flavor: string;
  source_role: string;
  source_work: string;
  source_chapter: string;
  tags: string[];
  combo_hints: string[];
  prerequisite_abilities: string[];
  power_level: number;
  rarity: 'common' | 'uncommon' | 'rare' | 'legendary';
  created_at: string;
  updated_at: string;
}

// ===== 人设库 =====
export interface GrowthTurningPoint {
  stage: string;
  event: string;
  impact: string;
}

export interface CharacterAbility {
  ability_id: string;
  mastery_level: string;
  notes: string;
}

export interface CharacterSecret {
  secret: string;
  who_knows: string;
  reveal_trigger: string;
}

export interface Character {
  id: string;
  name: string;
  alias: string;
  source_type: 'original' | 'extracted';
  source_work: string;
  appearance: string;
  personality_tags: string[];
  core_appeal: string;
  background_summary: string;
  growth_turning_points: GrowthTurningPoint[];
  abilities: CharacterAbility[];
  secrets: CharacterSecret[];
  humor_points: string[];
  memory_hooks: string[];
  archetype_tags: string[];
  voice_sample: string;
  created_at: string;
  updated_at: string;
}

// ===== 名句库 =====
export interface Quote {
  id: string;
  text: string;
  context: string;
  source_work: string;
  source_role: string;
  scene_type: string;
  emotion_tags: string[];
  technique_tags: string[];
  memorability: number;
  created_at: string;
}

// ===== 势力库 =====
export interface OrgRelation {
  org_id: string;
  relation_type: string;
}

export interface OrgMember {
  character_id: string;
  role: string;
}

export interface Organization {
  id: string;
  name: string;
  type: string;
  scale: string;
  headquarters: string;
  inheritance_trait: string;
  structure: Record<string, unknown>;
  factions: Record<string, unknown>[];
  signature_abilities: { ability_id: string; notes: string }[];
  entry_requirements: string;
  promotion_rules: string;
  typical_relations: OrgRelation[];
  key_members: OrgMember[];
  created_at: string;
  updated_at: string;
}

// ===== 世界观库 =====
export interface WorldSetting {
  id: string;
  name: string;
  source_work: string;
  era: string;
  power_system_type: string;
  race_system: string;
  social_structure: string;
  core_conflict: string;
  distinctive_features: string[];
  similarity_vectors: Record<string, number>;
  created_at: string;
}

// ===== 配置 =====
export interface AppSettings {
  theme: 'light' | 'dark' | 'system';
  temperature: number;
  max_tokens: number;
  default_model: string;
}

// ===== 模块二：分析结果 =====
export interface AnalysisResult {
  character: Omit<Character, 'id' | 'created_at' | 'updated_at' | 'source_type'> & {
    source_type: 'extracted';
  };
  abilities: Omit<Ability, 'id' | 'created_at' | 'updated_at'>[];
  quotes: Omit<Quote, 'id' | 'created_at'>[];
}

export interface GenerationResult {
  character: Omit<Character, 'id' | 'created_at' | 'updated_at' | 'source_type'> & {
    source_type: 'original';
  };
  abilities: Omit<Ability, 'id' | 'created_at' | 'updated_at'>[];
}

// ===== 缓存统计 =====
export interface CacheStats {
  hitTokens: number;
  missTokens: number;
  hitRate: number;
  estimatedCost: number;
}

// ===== API 响应 =====
export interface AnalyzeResponse {
  success: boolean;
  data?: AnalysisResult;
  cacheStats?: CacheStats;
  error?: string;
}

export interface DbResponse {
  success: boolean;
  ids?: { character: string; abilities: string[]; quotes: string[] };
  data?: unknown;
  error?: string;
}
