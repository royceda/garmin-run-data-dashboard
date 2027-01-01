import { createPortal } from 'react-dom';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useI18n } from '../i18n';

export function Toast() {
  const { toast, dismissToast } = useApp();
  const { t } = useI18n();
  if (!toast) return null;

  const Icon = toast.tone === 'success' ? CheckCircle2 : toast.tone === 'warning' ? AlertTriangle : Info;

  return createPortal(
    <div className="toast-region" aria-live="polite" aria-atomic="true">
      <div key={toast.id} className={`toast toast--${toast.tone}`} role="status">
        <Icon size={18} aria-hidden="true" className="toast__icon" />
        <span className="toast__message">{toast.message}</span>
        <button type="button" className="toast__close" onClick={dismissToast} aria-label={t('Masquer la notification')}>
          <X size={15} aria-hidden="true" />
        </button>
      </div>
    </div>,
    document.body,
  );
}
