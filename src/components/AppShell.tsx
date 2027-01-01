import { useCallback, useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { AppLoader } from './AppLoader';
import { GoalModal } from './GoalModal';
import { HelpModal } from './HelpModal';
import { Sidebar } from './Sidebar';
import { Toast } from './Toast';
import { Topbar } from './Topbar';

export function AppShell() {
  const { loading, activities, helpOpen } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const [goalOpen, setGoalOpen] = useState(false);
  const location = useLocation();

  const closeMenu = useCallback(() => setMenuOpen(false), []);

  useEffect(() => {
    setMenuOpen(false);
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [location.pathname]);

  if (loading && activities.length === 0) {
    return <AppLoader />;
  }

  return (
    <div className="app-shell">
      <div className="ambient" aria-hidden="true">
        <span className="ambient__glow ambient__glow--lime" />
        <span className="ambient__glow ambient__glow--coral" />
        <span className="ambient__grid" />
      </div>

      <Sidebar open={menuOpen} onClose={closeMenu} />

      <div className="app-main">
        <Topbar onOpenMenu={() => setMenuOpen(true)} />
        <main className="app-content" id="contenu">
          <div key={location.pathname} className="page-enter">
            <Outlet context={{ openGoalModal: () => setGoalOpen(true) }} />
          </div>
        </main>
      </div>

      <GoalModal open={goalOpen} onClose={() => setGoalOpen(false)} />
      {helpOpen && <HelpModal />}
      <Toast />
    </div>
  );
}
