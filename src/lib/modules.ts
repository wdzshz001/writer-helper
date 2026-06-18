import {
  Sparkles, Search, Flame, Building2,
  Quote, Globe, GitGraph, PenLine,
  type LucideIcon,
} from 'lucide-react';

export interface ModuleInfo {
  id: number;
  name: string;
  icon: string;
  path: string;
  desc: string;
  available: boolean;
}

export const MODULES: ModuleInfo[] = [
  { id: 1, name: '角色生成器',  icon: 'Sparkles',   path: '/module-1', desc: '输入关键词生成角色人设',          available: true  },
  { id: 2, name: '角色拆解器',  icon: 'Search',     path: '/module-2', desc: '解析已有角色，提取能力体系',        available: true  },
  { id: 3, name: '热门发现',    icon: 'Flame',      path: '/module-3', desc: '检索热门角色，批量收割',            available: true  },
  { id: 4, name: '势力生成器',  icon: 'Building2',  path: '/module-4', desc: '生成宗门/家族/组织设定 + 智能绑定',    available: true  },
  { id: 5, name: '名句收录',    icon: 'Quote',      path: '/module-5', desc: '检索经典语录，筛选入库',            available: true  },
  { id: 6, name: '世界观分析',  icon: 'Globe',      path: '/module-6', desc: '生成/提取世界观 + 相似度匹配',        available: true  },
  { id: 7, name: '人物关系图谱', icon: 'GitGraph',   path: '/module-7', desc: '生成角色关系网络',                 available: false },
  { id: 8, name: '写作片段试写', icon: 'PenLine',    path: '/module-8', desc: '为角色试写场景片段',               available: false },
];

export const iconMap: Record<string, LucideIcon> = {
  Sparkles, Search, Flame, Building2,
  Quote, Globe, GitGraph, PenLine,
};

export function getModuleById(id: number): ModuleInfo | undefined {
  return MODULES.find((m) => m.id === id);
}
