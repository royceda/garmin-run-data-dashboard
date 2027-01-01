import { useEffect } from 'react';
import { tr } from '../i18n/core';

/** Sets the document title for the current page and restores it on unmount. */
export function usePageTitle(title?: string): void {
  useEffect(() => {
    const baseTitle = tr('Stride — Tableau de bord running');
    document.title = title ? `${title} · Stride` : baseTitle;
    return () => {
      document.title = baseTitle;
    };
  }, [title]);
}
