'use client';

import { useState, useRef, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Pencil } from 'lucide-react';
import { cn } from '@/lib/utils';

interface EditableFieldProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  multiline?: boolean;
  className?: string;
  placeholder?: string;
}

export function EditableField({
  value,
  onChange,
  label,
  multiline = false,
  className,
  placeholder,
}: EditableFieldProps) {
  const [editing, setEditing] = useState(false);
  const [localValue, setLocalValue] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      textareaRef.current?.focus();
    }
  }, [editing]);

  const commit = () => {
    onChange(localValue);
    setEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey && !multiline) {
      e.preventDefault();
      commit();
    }
    if (e.key === 'Escape') {
      setLocalValue(value);
      setEditing(false);
    }
  };

  if (editing) {
    if (multiline) {
      return (
        <div className={cn('space-y-1', className)}>
          {label && <span className="text-[11px] font-medium text-muted-foreground">{label}</span>}
          <Textarea
            ref={textareaRef}
            value={localValue}
            onChange={(e) => setLocalValue(e.target.value)}
            onBlur={commit}
            onKeyDown={handleKeyDown}
            className="text-sm min-h-[80px]"
            placeholder={placeholder}
          />
        </div>
      );
    }

    return (
      <div className={cn('space-y-1', className)}>
        {label && <span className="text-[11px] font-medium text-muted-foreground">{label}</span>}
        <Input
          ref={inputRef}
          value={localValue}
          onChange={(e) => setLocalValue(e.target.value)}
          onBlur={commit}
          onKeyDown={handleKeyDown}
          className="text-sm h-8"
          placeholder={placeholder}
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        'group flex items-start gap-1.5 cursor-text rounded px-1 -mx-1 py-0.5 hover:bg-muted/50 transition-colors',
        className
      )}
      onClick={() => setEditing(true)}
    >
      <div className="flex-1 min-w-0">
        {label && <span className="text-[10px] font-medium text-muted-foreground block">{label}</span>}
        <span className={cn('text-sm', !value && 'text-muted-foreground italic')}>
          {value || placeholder || '点击编辑'}
        </span>
      </div>
      <Pencil size={12} className="shrink-0 mt-0.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
    </div>
  );
}
