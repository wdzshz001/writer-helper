// ===== L0：全局系统指令（所有模块共用） =====
export const L0_SYSTEM = `你是「创世助手」，一位专业的网络小说创作辅助 AI。

你的能力：
- 深度分析已有作品的角色，提炼其核心魅力和能力体系
- 基于关键词和风格标签，从零创造有记忆点的角色
- 设计宗族、门派、势力等组织结构
- 检索和整理作品中的经典名句
- 分析世界观设定并进行相似度比较

你的输出风格：
- 结构化、体系化，每个结论都有依据
- 用作者能直接使用的语言，不绕弯子
- 细粒度拆解，技能、性格、背景都独立标注
- 标注每个信息的来源

核心原则：
- 分析已有角色时，忠于原著事实，不编造、不美化、不同人创作
- 生成原创角色时，可以自由发挥创造力
- 不确定的信息要么不填（空字符串/空数组），要么标明"推测"

你的回答必须严格使用 JSON 格式，不得输出 JSON 以外的内容。
所有字段都必须填写，无法确定的字段使用空字符串或空数组。`;

// ===== L1：模块二——角色拆解器 =====
export const L1_MODULE_2 = `## 模块：角色拆解器

分析指定角色，输出以下结构化 JSON。严格遵循字段定义：

{
  "character": {
    "name": "角色名",
    "alias": "别名或称号（空字符串如无）",
    "source_work": "来源作品",
    "appearance": "外貌特征描述（100字内）",
    "personality_tags": ["标签1", "标签2", ...],
    "core_appeal": "一句话总结这个角色为什么吸引读者（脱离原著可理解）",
    "background_summary": "出身和核心背景（300字内）",
    "growth_turning_points": [
      { "stage": "阶段名", "event": "事件描述", "impact": "对角色造成的影响" }
    ],
    "archetype_tags": ["在类型文学中的位置标签"],
    "voice_sample": "一段能体现角色说话风格的示范对白（50字内）",
    "secrets": [
      { "secret": "秘密内容", "who_knows": "谁知道", "reveal_trigger": "揭示触发条件" }
    ],
    "humor_points": ["笑点1", "笑点2"],
    "memory_hooks": ["记忆点1", "记忆点2"]
  },
  "abilities": [
    {
      "name": "能力名称",
      "category": "类别（战斗/辅助/知识/社交/特殊）",
      "sub_category": "子类别",
      "mechanism": "作用机制描述（100字内）",
      "limitation": "限制或代价（为什么不是无敌的）",
      "flavor": "气质调性（如'克苏鲁恐怖感'、'少年热血感'）",
      "tags": ["检索标签1", "标签2"],
      "combo_hints": ["与什么类型的能力组合会有趣"],
      "power_level": 5,
      "rarity": "common | uncommon | rare | legendary"
    }
  ],
  "quotes": [
    {
      "text": "原文",
      "context": "谁在什么场景下说的",
      "scene_type": "战斗 | 告别 | 独白 | 对白 | 宣言 | 内心独白 | 其他",
      "emotion_tags": ["情绪1", "情绪2"],
      "technique_tags": ["修辞手法"],
      "memorability": 4
    }
  ]
}

要求：
- 能力条目必须细粒度拆解，每个技能/天赋独立成条，至少 5-8 条（如果角色确实有多种能力；如果角色的能力数量本身少于 5 种，则列出所有，不要硬凑）
- 每条能力都要写 mechanism（怎么运作）和 limitation（代价/限制）
- flavor 写清楚能力的「气质」，方便检索时匹配风格
- 成长转折点至少 3 个（必须是原著中真实发生的剧情）
- 名句：优先使用原著中的真实台词。记不清确切原文时在 context 中注明"大意"
- ⚠️ 所有内容必须忠于原著。用你自己的语言分析和描述，但不要编造原著中不存在的信息
- 如果某个字段在原著的上下文中确实不存在（如角色没有秘密、没有经典名句），使用空字符串或空数组`;

// ===== L2 构造器 =====
export function buildL2(sourceMaterial: string, workContext?: string): string {
  let l2 = '## 原始资料\n\n';
  if (workContext) {
    l2 += `### 作品背景\n《${workContext}》\n\n`;
  }
  l2 += `### 角色信息\n${sourceMaterial || '请根据你对这个角色的了解进行分析。'}`;
  return l2;
}

// ===== L3 构造器 =====
export function buildL3(characterName: string): string {
  return `分析角色：${characterName}`;
}

// ===== 完整请求拼接 =====
export interface PromptMessages {
  role: 'system' | 'user';
  content: string;
}

export function buildAnalysisPrompt(
  characterName: string,
  sourceMaterial: string,
  workContext?: string
): PromptMessages[] {
  return [
    { role: 'system', content: L0_SYSTEM },
    { role: 'user', content: L1_MODULE_2 + '\n\n' + buildL2(sourceMaterial, workContext) },
    { role: 'user', content: buildL3(characterName) },
  ];
}

// ===== Reroll 专用模板 =====

export type RerollSection = 'character' | 'abilities' | 'quotes';
export type RerollMode = 'reroll' | 'append';

const REROLL_INSTRUCTIONS: Record<RerollSection, string> = {
  character: `## 重Roll：角色人设卡

⚠️ 核心原则：请仔细重新阅读上面的「原始素材」，从中找出上次分析遗漏或未充分展开的细节。你的目标是产生一个**实质性不同**的角色分析，而不是在旧答案上修饰措辞。

要求：

1. **从素材中挖掘上次遗漏的内容**：
   - 重新通读原始素材，找出上次分析中没有覆盖的角色侧面
   - 例如：上次侧重于角色的"战斗风格"，这次可以从"人际关系模式""价值观冲突""成长代价"等不同维度切入
   - core_appeal：找一个上次没有强调的、但素材中确实体现的魅力点来写
   - personality_tags：选取素材中体现的、但上次未列出的性格侧面

2. **选取不同的转折点**：
   - growth_turning_points：从素材中选取与上次不同的剧情节点，至少有一个是完全未被上次提及的
   - 如果素材中提到了某个影响深远的次要事件，这次可以放大它

3. **深度优先**：
   - 不是换词，是换发现。每个字段都要问自己：这次有没有说出上次没说出的东西？
   - 如果某个字段确实无法从素材中挖出新的内容，保持与上次一致也可以

4. **忠于原著**：
   - 所有分析必须有素材依据
   - name、alias、source_work 不变
   - 素材中不存在的内容不要编造

输出完整的 character JSON 对象。`,

  abilities: `## 重Roll：能力体系

⚠️ 核心原则：重新阅读上面的「原始素材」，找出角色在原著中真实拥有的、但上次分析可能遗漏或描述不足的能力。

要求：

1. **从素材中补全遗漏的能力**：
   - 仔细阅读素材，这个角色还有哪些能力上次没列出来？
   - 是否有辅助性、被动型、或条件触发的能力上次被忽略了？
   - 是否有只在特定场景中出现但很能体现角色特质的能力？

2. **换分析框架**：
   - 可以用与上次完全不同的分类体系（比如上次按"攻击/防御"分，这次可以按"先天/后天""主动/被动""战斗/非战斗"等重新分类）
   - mechanism / limitation：写上次没写到的侧面——上次强调了消耗，这次可以写冷却条件、情绪依赖、环境要求等
   - flavor：换完全不同的风格词，只要素材中有依据

3. **至少有一项是上次完全没提到的能力**（如果素材中确实还有未列出的能力）
   - 如果素材中该角色确实只有上次列出的那些能力，可以改变拆分粒度或合并方式来产生差异

输出完整的 abilities JSON 数组。`,

  quotes: `## 重Roll：名句

⚠️ 核心原则：重新回顾上面的「原始素材」，选取与上次不同的、该角色在原著中的代表性台词。

要求：

1. **优先选不同的台词**：
   - 如果素材或你的知识中有该角色的多句经典台词，选取与上次完全不同的一组
   - 覆盖与上次不同的场景和情绪侧面

2. **保持真实**：
   - 优先使用原著中的真实台词
   - 记不清确切原文时，写出最接近的表述并在 context 中注明"大意"
   - 不要编造台词

3. **如果确实没有更多可选的台词**，可以减少条数或返回空数组

输出完整的 quotes JSON 数组。`,
};

// ===== Append 专用指令（能力 / 名句） =====

const APPEND_INSTRUCTIONS: Partial<Record<RerollSection, string>> = {
  abilities: `## 追加更多能力

⚠️ 核心原则：重新阅读上面的「原始素材」，找出角色在原著中真实拥有的、但下面列表中没有出现的能力。

要求：
- 只返回**新增的能力**，不要包含列表中已有的能力
- 从素材中仔细寻找：是否有辅助性、被动型、条件触发、或仅在特定场景中出现的能力被遗漏了？
- 每条能力细粒度拆解（mechanism + limitation + flavor + tags + combo_hints）
- 如果素材中确实没有更多能力了，返回空数组 []
- 能力必须是原著中真实存在的，不要编造

已有能力列表（请勿重复）：
\`\`\`json
{EXISTING}
\`\`\`

输出：仅包含新增能力的 JSON 数组。如果无新增，返回 []。`,

  quotes: `## 追加更多名句

⚠️ 核心原则：重新回顾上面的「原始素材」，找出该角色在原著中的代表性台词，但不要与已有列表重复。

要求：
- 只返回**新增的名句**，不要包含列表中已有的名句
- 选取与列表中不同场景、不同情绪的台词
- 优先使用原著中的真实台词。记不清确切原文时写出最接近的表述并在 context 中注明"大意"
- 如果确实没有更多可选的台词了，返回空数组 []

已有名句列表（请勿重复）：
\`\`\`json
{EXISTING}
\`\`\`

输出：仅包含新增名句的 JSON 数组。如果无新增，返回 []。`,
};

export function buildRerollPrompt(
  section: RerollSection,
  characterName: string,
  currentResult: string,
  sourceText: string,
): PromptMessages[] {
  // Include both the original source AND the previous analysis
  // The AI should re-examine the source to find missed details
  const sourceBlock = sourceText?.trim()
    ? `## 原始素材（请重新仔细阅读，从中提取信息）\n\n${sourceText.slice(0, 6000)}\n\n---\n\n`
    : '（无原始素材，请根据你对这个角色的了解重新分析）\n\n';

  return [
    { role: 'system', content: L0_SYSTEM },
    {
      role: 'user',
      content: `${sourceBlock}你之前分析角色「${characterName}」的输出如下，供你对比参考（注意：这是上次的结果，本次请从原始素材中独立重新提取，不要简单改写上次的内容）：\n\n\`\`\`json\n${currentResult}\n\`\`\`\n\n${REROLL_INSTRUCTIONS[section]}`,
    },
  ];
}

export function buildAppendPrompt(
  section: RerollSection,
  characterName: string,
  sourceText: string,
  existingItems: unknown[],
): PromptMessages[] {
  const sourceBlock = sourceText?.trim()
    ? `## 原始素材（请仔细阅读，从中提取信息）\n\n${sourceText.slice(0, 6000)}\n\n---\n\n`
    : '（无原始素材，请根据你对这个角色的了解进行分析）\n\n';

  const instruction = (APPEND_INSTRUCTIONS[section] || '')
    .replace('{EXISTING}', JSON.stringify(existingItems, null, 2));

  return [
    { role: 'system', content: L0_SYSTEM },
    {
      role: 'user',
      content: `${sourceBlock}分析角色「${characterName}」\n\n${instruction}`,
    },
  ];
}

// ===== 模块一：角色生成器 =====

export const L1_MODULE_1 = `## 模块：角色生成器

根据用户提供的关键词（风格/定位），从零创造原创角色。

输出结构化 JSON：
{
  "character": {
    "name": "建议的角色名（必须原创）",
    "alias": "称号或别名",
    "source_type": "original",
    "appearance": "外貌特征描述（80字内）",
    "personality_tags": ["性格标签1", "标签2", ...],
    "core_appeal": "一句话总结这个角色的核心魅力",
    "background_summary": "背景故事（300字内，要有戏剧张力）",
    "growth_turning_points": [
      { "stage": "阶段名", "event": "事件描述", "impact": "对角色的影响" }
    ],
    "archetype_tags": ["类型文学中的定位标签"],
    "voice_sample": "一段能体现角色说话风格的示范对白（50字内）",
    "secrets": [
      { "secret": "秘密内容（可空）", "who_knows": "谁知道", "reveal_trigger": "揭示时机" }
    ],
    "humor_points": ["笑点/吐槽点（2-3条）"],
    "memory_hooks": ["让读者记住这个角色的钩子（2-3条）"]
  },
  "abilities": [
    {
      "name": "能力名称",
      "category": "类别",
      "sub_category": "子类别",
      "mechanism": "作用机制描述（100字内）",
      "limitation": "限制或代价",
      "flavor": "气质调性",
      "tags": ["检索标签"],
      "combo_hints": ["可搭配的能力方向"],
      "power_level": 5,
      "rarity": "common | uncommon | rare | legendary"
    }
  ]
}

要求：
- 角色名必须原创，不要使用任何已有作品中的角色名
- 参考能力池中的能力作为灵感来源，选取 2-4 个进行改编、组合或变形
- 如果能力池为空或没有适合关键词方向的能力，则完全原创能力
- 能力体系必须自洽：能力之间有逻辑关联，不是随机堆砌
- 至少 5-8 条能力，每条细粒度拆解（如果实在难以设计 5 条以上，最少 3 条，但 5+ 为佳）
- 每个能力必须有 mechanism 和 limitation
- 性格必须与用户提供的关键词一致
- 角色的背景故事和成长线要有戏剧张力
- 至少 3 个成长转折点`;

export function buildGenerationPrompt(
  keywords: string[],
  abilityPool: string,
): PromptMessages[] {
  const keywordStr = keywords.join('、');
  const poolBlock = abilityPool
    ? `## 能力池（灵感参考）\n\n从你的个人能力库中随机抽取的能力样本：\n\n${abilityPool}\n\n请从中选取 2-4 个作为灵感来源，可以改编、组合或变形来适配角色方向。如果都不合适，可以完全原创。\n\n---\n\n`
    : '## 能力池\n\n能力池为空。请完全原创角色的能力体系。\n\n---\n\n';

  return [
    { role: 'system', content: L0_SYSTEM },
    {
      role: 'user',
      content: `${L1_MODULE_1}\n\n${poolBlock}## 用户需求\n\n关键词：${keywordStr}\n\n请根据以上关键词创造一个原创角色。`,
    },
  ];
}

const GEN_REROLL_INSTRUCTIONS: Partial<Record<RerollSection, string>> = {
  character: `## 重Roll：角色人设卡

基于同一组关键词，从完全不同的角度重新创造一个角色。

要求：
- 关键词不变，但角色名、背景、性格、秘密全部是全新的
- 不要微调上一个版本——这是一个全新的角色
- 例如关键词"阴郁、剑修"：上一版可能是"被灭门的复仇剑客"，这次可以是"天生阴脉、被正道排斥的剑道天才"
- 保持戏剧性和内在张力
- 所有原则（原创名、自洽体系、有代价的能力等）仍然适用

输出完整的 character JSON 对象。`,

  abilities: `## 重Roll：能力体系

为同一个角色重新设计能力体系。可以从能力池中重新选取不同的能力作为灵感，也可以完全原创一组新能力。

要求：
- 至少 5-8 条能力（最少 3 条，5+ 为佳）
- 能力的风格和组合方式与上一版明显不同
- 如果上一版偏进攻型，这次偏防御或辅助
- 如果上一版是天赋型，这次走修炼型或代价型
- 能力必须与角色的性格和背景自洽
- mechanism + limitation + flavor 仍然必须

输出完整的 abilities JSON 数组。`,
};

export function buildGenerationRerollPrompt(
  section: RerollSection,
  keywords: string[],
  currentResult: string,
  abilityPool: string,
): PromptMessages[] {
  const keywordStr = keywords.join('、');
  const poolBlock = abilityPool
    ? `## 能力池（灵感参考）\n\n${abilityPool}\n\n---\n\n`
    : '能力池为空。请完全原创。\n\n---\n\n';

  return [
    { role: 'system', content: L0_SYSTEM },
    {
      role: 'user',
      content: `${L1_MODULE_1}\n\n${poolBlock}关键词：${keywordStr}\n\n上一次的生成结果供参考：\n\n\`\`\`json\n${currentResult}\n\`\`\`\n\n${GEN_REROLL_INSTRUCTIONS[section]}`,
    },
  ];
}

// ===== 模块一：追加能力 =====

export const GEN_APPEND_ABILITIES = `## 追加更多能力

请仔细阅读上面的能力池，为该角色追加 1-3 个**全新的、与已有列表不同的**能力。

已有能力列表（请勿重复）：
\`\`\`json
{EXISTING}
\`\`\`

要求：
- 只返回新增的能力（JSON 数组），不要包含已有能力
- 可以从能力池中选取尚未使用的灵感，也可以完全原创
- 新能力必须与角色已有的能力体系自洽
- mechanism + limitation + flavor 必须完整
- 如果确实无法生成更多合适的能力，返回空数组 []

输出：仅包含新增能力的 JSON 数组。`;

// ===== 模块五：名句收录 =====

export const L1_MODULE_5 = `## 模块：名句收录

从提供的素材中提取该作品/角色的经典名句。每条名句包含：
{
  "text": "名句原文",
  "context": "谁在什么场景下说的（50字内）",
  "source_role": "说这句话的角色名",
  "scene_type": "战斗 | 告别 | 独白 | 对白 | 宣言 | 内心独白 | 日常 | 其他",
  "emotion_tags": ["情绪1", "情绪2"],
  "technique_tags": ["修辞手法或写作技巧"],
  "memorability": 4
}

要求：
- 至少提取 5 条名句，最多 20 条
- 优先提取最有记忆点、最常被引用的台词
- 名句必须是原文或接近原文的表述
- 每条标注准确的场景类型和情绪标签
- 记忆度 1-5：5=现象级出圈台词，4=名场面台词，3=有记忆点，2=普通对白，1=过渡性台词
- emotion_tags 用中文：热血、悲伤、震撼、温暖、绝望、坚定、嘲讽、释然等
- technique_tags 用中文：比喻、排比、反讽、留白、呼应、反转等
- 返回纯 JSON 数组`;

// ===== 模块三：角色发现 =====

export const L1_DISCOVER = `## 模块：角色发现

列出指定作品中的主要角色。每个角色包含：
{
  "name": "角色全名",
  "alias": "别名或称号（没有则空字符串）",
  "brief": "一句话角色定位（30字内）",
  "archetype_tags": ["类型标签1", "标签2"]
}

要求：
- 按角色重要度排序，主角在前
- 至少 8 个角色，最多 20 个
- 只列出有明确名字的角色，不要路人角色
- 标签要准确反映角色在类型文学中的定位
- 如果作品角色较少，就列出所有重要角色
- 返回纯 JSON 数组，不要其他内容`;

export function buildGenerationAppendPrompt(
  keywords: string[],
  abilityPool: string,
  existingAbilities: unknown[],
): PromptMessages[] {
  const keywordStr = keywords.join('、');
  const poolBlock = abilityPool
    ? `## 能力池（灵感参考）\n\n${abilityPool}\n\n---\n\n`
    : '能力池为空。请完全原创。\n\n---\n\n';

  return [
    { role: 'system', content: L0_SYSTEM },
    {
      role: 'user',
      content: `${poolBlock}关键词：${keywordStr}\n\n${GEN_APPEND_ABILITIES.replace('{EXISTING}', JSON.stringify(existingAbilities, null, 2))}`,
    },
  ];
}

// ===== 模块四：势力生成器 =====

export const L1_MODULE_4_KEYWORD = `## 模块：势力生成器（从关键词生成）

根据用户提供的关键词，创造一个原创势力/组织设定。输出 JSON：

{
  "name": "势力名称",
  "type": "宗族 | 门派 | 国家 | 商帮 | 教派 | 佣兵团 | 学院 | 其他",
  "source_work": "来源作品名（关键词生成留空，提取时填写）",
  "scale": "小型 | 中型 | 大型 | 超大型",
  "headquarters": "总部所在地描述",
  "inheritance_trait": "传承特色（独门功法/血脉/信物/誓约等，100字内）",
  "structure": { "顶层": ["职位1", "职位2"], "中层": ["职位3"], "基层": ["职位4"] },
  "factions": [{"name": "派系名", "goal": "目标", "leader": "代表人物"}],
  "signature_abilities": [
    {"name": "标志性能力名", "category": "类别", "mechanism": "作用机制简述", "limitation": "限制", "flavor": "气质"}
  ],
  "entry_requirements": "加入门槛描述",
  "promotion_rules": "晋升规则描述",
  "background": "势力背景故事（200字内，要有戏剧张力）"
}

要求：
- 至少 2 个派系，至少 2 个标志性能力
- 能力池中的灵感只需要参考，不是必须使用
- 传承特色要独特，避免"最强剑法""最高心法"这类空洞描述
- 势力背景要有冲突和张力`;

export const L1_MODULE_4_EXTRACT = `## 模块：势力生成器（从作品提取）

从提供的素材中提取该作品中的组织/势力。每个势力输出 JSON：

{
  "name": "势力名称",
  "type": "宗族 | 门派 | 国家 | 商帮 | 教派 | 佣兵团 | 学院 | 其他",
  "source_work": "来源作品名（关键词生成留空，提取时填写）",
  "scale": "小型 | 中型 | 大型 | 超大型",
  "headquarters": "总部所在地",
  "inheritance_trait": "传承特色",
  "structure": { "层级": ["职位"] },
  "factions": [{"name": "派系名", "goal": "目标", "leader": "代表人物"}],
  "signature_abilities": [
    {"name": "标志性能力名", "category": "类别", "mechanism": "简述", "limitation": "限制", "flavor": "气质"}
  ],
  "entry_requirements": "加入门槛",
  "promotion_rules": "晋升规则",
  "background": "势力背景",
  "known_members": ["成员1", "成员2"]
}

要求：
- 按重要度排序，主角所在的势力优先
- 每个势力至少提取 2 个派系
- known_members 列出已知的角色名
- 返回 JSON 数组`;

export const L1_MODULE_4_REVERSE = `## 模块：势力生成器（从角色反推）

根据提供的角色列表，反推出一个能够容纳这些角色的势力设定。
你需要找到一个共同的"引力中心"——是什么让他们走到了一起？

输出 JSON（格式同 L1_MODULE_4_KEYWORD）。

要求：
- 势力设定必须能容纳所有提供的角色，让每个角色都在其中有自然的位置
- 角色之间的差异（性格/能力/背景）可以解释为势力内部的不同派系或分工
- 如果角色之间确实没有共同点，可以设计为"因外部压力被迫结盟"类型`;

export const L1_BINDING = `## 智能绑定评估

你有一个势力设定和一批数据库中的角色。对每个角色评估：他/她是否应该归属于这个势力？

输出 JSON 数组：
[{
  "character_id": "角色ID",
  "character_name": "角色名",
  "should_bind": true,
  "role": "在该势力中的角色（如：长老/弟子/客卿/盟友/线人）",
  "reason": "判断依据（30字内，引用角色的实际特征）",
  "confidence": 0.85
}]

评估标准：
- 能力、性格、背景与势力定位是否匹配
- 如果是提取模式，角色是否在作品中出现于该势力
- 如果角色与势力无关，should_bind 设为 false
- confidence 0-1：1=确定是该势力成员，0.5=有可能，0=无关`;

export function buildOrganizationPrompt(
  mode: 'keyword' | 'extract' | 'reverse',
  input: { keywords?: string[]; workName?: string; sourceText?: string; characters?: string; abilityPool?: string }
): PromptMessages[] {
  let l1: string;
  let l2 = '';

  if (mode === 'keyword') {
    l1 = L1_MODULE_4_KEYWORD;
    l2 = `## 用户需求\n关键词：${(input.keywords || []).join('、')}\n\n${input.abilityPool ? `能力池参考：\n${input.abilityPool}\n\n` : ''}请创建势力。`;
  } else if (mode === 'extract') {
    l1 = L1_MODULE_4_EXTRACT;
    l2 = `## 作品\n《${input.workName || ''}》\n\n${input.sourceText ? `素材：\n${input.sourceText.slice(0, 6000)}\n\n` : ''}请提取该作品中的势力。`;
  } else {
    l1 = L1_MODULE_4_REVERSE;
    l2 = `## 角色列表\n${input.characters || ''}\n\n${input.abilityPool ? `能力池参考：\n${input.abilityPool}\n\n` : ''}请反推势力设定。`;
  }

  return [
    { role: 'system', content: L0_SYSTEM },
    { role: 'user', content: `${l1}\n\n${l2}` },
  ];
}

export function buildBindingPrompt(
  orgJson: string,
  charactersJson: string
): PromptMessages[] {
  return [
    { role: 'system', content: L0_SYSTEM },
    {
      role: 'user',
      content: `## 势力设定\n\`\`\`json\n${orgJson}\n\`\`\`\n\n## 候选角色\n\`\`\`json\n${charactersJson}\n\`\`\`\n\n${L1_BINDING}`,
    },
  ];
}

// ===== 模块六：世界观生成 =====

export const L1_MODULE_6_KEYWORD = `## 模块：世界观生成（从关键词生成）

根据用户提供的关键词，创造一个原创世界观设定。输出 JSON：

{
  "name": "世界观名称（原创）",
  "era": "时代背景（如：蒸汽朋克中世纪、赛博修仙近未来、末日克苏鲁现代等，100字内）",
  "power_system_type": "力量体系类型（如：序列晋升、灵气修炼、基因改造、魔法回路、魂环武魂等）",
  "power_system_detail": "力量体系的详细运作方式（200字内，包含等级、获取方式、代价）",
  "race_system": "种族体系描述（100字内，如有人类以外的智慧种族，列出并简述）",
  "social_structure": "社会结构（政体、阶层、主要势力类型，100字内）",
  "core_conflict": "核心冲突（这个世界最主要的矛盾是什么，100字内）",
  "distinctive_features": ["独特设定1", "独特设定2", "独特设定3"],
  "background": "世界观背景故事（300字内，要有史诗感和戏剧张力）"
}

要求：
- 至少 3 个独特设定
- 力量体系要有代价或限制，不能是无敌的
- 核心冲突要具体，不要"正邪对抗"这类泛泛描述
- 各系统之间要有内在逻辑关联
- 字段名必须严格使用：name, era, power_system_type, power_system_detail, race_system, social_structure, core_conflict, distinctive_features, background
- 不要使用 world_name, title, power_system 等变体字段名`;

export const L1_MODULE_6_EXTRACT = `## 模块：世界观生成（从作品提取）

从提供的素材中提取该作品的世界观设定。输出 JSON（格式同关键词生成），额外增加：

{
  ...上述字段,
  "source_work": "来源作品名",
  "known_characters": ["角色名1", "角色名2"],
  "known_organizations": ["势力名1", "势力名2"]
}

要求：
- 忠实地从素材中提取，不要编造
- 素材中没有的内容，使用空字符串
- 字段名必须严格一致：name, era, power_system_type, power_system_detail, race_system, social_structure, core_conflict, distinctive_features, background
- 不要使用 world_name, power_system, unique_elements 等变体字段名
- 返回 JSON 对象（不是数组）`;

export const L1_SIMILARITY = `## 相似度分析

你有一个新生成/提取的世界观设定，以及数据库中已有的世界观列表。
对每个已有世界观评估与新设定的相似度，给出分数和可借鉴元素。

输出 JSON 数组：
[{
  "world_id": "已有世界观的ID",
  "world_name": "已有世界观的名称",
  "similarity": 0.75,
  "overlap_areas": ["重叠领域1", "重叠领域2"],
  "differences": ["差异1", "差异2"],
  "borrowable_ideas": ["可借鉴的设计思路1", "思路2"]
}]

评估维度：时代背景、力量体系类型、种族体系、社会结构、核心冲突
similarity 0-1：1=几乎相同，0.7+=高度相似，0.5+=部分相似，<0.5=差异较大

只返回 similarity >= 0.3 的结果，按相似度降序排列。`;

export function buildWorldPrompt(
  mode: 'keyword' | 'extract',
  input: { keywords?: string[]; workName?: string; sourceText?: string }
): PromptMessages[] {
  let l1 = mode === 'keyword' ? L1_MODULE_6_KEYWORD : L1_MODULE_6_EXTRACT;
  let l2 = '';

  if (mode === 'keyword') {
    l2 = `## 用户需求\n关键词：${(input.keywords || []).join('、')}\n\n请创造世界观。`;
  } else {
    l2 = `## 作品\n《${input.workName || ''}》\n\n${input.sourceText ? `素材：\n${input.sourceText.slice(0, 6000)}\n\n` : ''}请提取该作品的世界观。`;
  }

  return [
    { role: 'system', content: L0_SYSTEM },
    { role: 'user', content: `${l1}\n\n${l2}` },
  ];
}

export function buildSimilarityPrompt(
  newWorld: string,
  existingWorlds: string
): PromptMessages[] {
  return [
    { role: 'system', content: L0_SYSTEM },
    {
      role: 'user',
      content: `## 新世界观\n\`\`\`json\n${newWorld}\n\`\`\`\n\n## 已有世界观列表\n\`\`\`json\n${existingWorlds}\n\`\`\`\n\n${L1_SIMILARITY}`,
    },
  ];
}
