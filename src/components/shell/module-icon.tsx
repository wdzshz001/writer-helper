'use client';

import { iconMap } from '@/lib/modules';
import { cn } from '@/lib/utils';

interface ModuleIconProps {
  icon: string;
  className?: string;
  size?: number;
}

export function ModuleIcon({ icon, className, size = 20 }: ModuleIconProps) {
  const Icon = iconMap[icon];
  if (!Icon) return <span className={cn('inline-block w-5 h-5', className)} />;
  return <Icon size={size} className={cn(className)} />;
}
