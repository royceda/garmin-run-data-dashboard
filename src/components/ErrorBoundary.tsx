import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';
import { tr } from '../i18n/core';
import { Brand } from './Brand';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[stride] Erreur de rendu :', error, info);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="fatal-error">
        <Brand markSize={44} />
        <p className="eyebrow">{tr('Oups')}</p>
        <h1>{tr('Un virage a été manqué.')}</h1>
        <p>
          {tr('Une erreur inattendue a interrompu l’affichage du tableau de bord. Vos données locales ne sont pas affectées.')}
        </p>
        <button type="button" className="btn btn--primary" onClick={() => window.location.reload()}>
          <RefreshCw size={16} aria-hidden="true" />
          {tr('Recharger Stride')}
        </button>
      </div>
    );
  }
}
