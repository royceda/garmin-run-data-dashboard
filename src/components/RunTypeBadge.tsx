import type { CSSProperties } from 'react';
import type { RunType } from '../types';
import { RUN_TYPES } from '../lib/runMeta';
import { useI18n } from '../i18n';

interface RunTypeBadgeProps {
  type: RunType;
  size?: 'sm' | 'md';
  iconOnly?: boolean;
}

export function RunTypeBadge({ type, size = 'md', iconOnly = false }: RunTypeBadgeProps) {
  const { t } = useI18n();
  const meta = RUN_TYPES[type];
  const Icon = meta.icon;
  const style = {
    '--type-color': meta.color,
    '--type-soft': meta.soft,
  } as CSSProperties;

  if (iconOnly) {
    return (
      <span className={`type-icon type-icon--${size}`} style={style} aria-hidden="true">
        <Icon size={size === 'sm' ? 15 : 18} />
      </span>
    );
  }

  return (
    <span className={`type-badge type-badge--${size}`} style={style}>
      <Icon size={size === 'sm' ? 12 : 14} aria-hidden="true" />
      <span>{t(meta.label)}</span>
    </span>
  );
}
