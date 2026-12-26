import React from 'react';
import { Menu, Moon, Printer, Sun } from 'lucide-react';

const VIEW_META = {
  overview: {
    title: 'Advisor & Monthly Cost Estimator',
    subtitle: 'IaaS / PaaS / SaaS recommendation & 30-day ABES Cloud cost comparison',
  },
  elasticity: {
    title: '24-Hour Elasticity Simulator',
    subtitle: '70% target utilisation · min 1 instance · 1-hour scale-up delay & SLA breaches',
  },
  bonus: {
    title: 'Break-Even & Optimal Mixed Plan',
    subtitle: '48-month on-premise break-even curve & reserved + on-demand cost optimiser',
  },
  scenarios: {
    title: 'Saved Scenarios & Side-by-Side Compare',
    subtitle: 'Shareable /scenario/{id} URLs backed by stateless cloud database',
  },
  rules: {
    title: 'How We Decide & Deployment Models',
    subtitle: 'Every deterministic rule (S1–S4, D1–D4) plus Public, Private, Hybrid & Community',
  },
  pricing: {
    title: 'ABES Cloud Rate Card & Parameters',
    subtitle: 'Single-file configuration (backend/app/data/abes_cloud_pricing.json)',
  },
};

export function Header({ activeView, health, theme, onToggleTheme, onOpenMenu, onExportPdf }) {
  const meta = VIEW_META[activeView] || VIEW_META.overview;
  const isOnline = health?.status === 'ok';

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button className="menu-btn" onClick={onOpenMenu} aria-label="Open navigation">
          <Menu size={18} />
        </button>
        <div style={{ minWidth: 0 }}>
          <h1 className="topbar-title">{meta.title}</h1>
          <p className="topbar-subtitle">{meta.subtitle}</p>
        </div>
      </div>

      <div className="topbar-right">
        <div
          className={`health-pill ${isOnline ? 'online' : 'offline'}`}
          title={
            isOnline
              ? `GET /health OK • roll_no: ${health.roll_no} • problem: ${health.problem} • commit: ${health.commit} • db: ${health.database_backend}`
              : 'Backend /health unreachable'
          }
        >
          <span className="health-dot" />
          <span>{isOnline ? 'API Live' : 'API Offline'}</span>
          {isOnline && (
            <span className="health-text-extra mono">· #{health.commit}</span>
          )}
        </div>

        <button className="btn btn-sm" onClick={onExportPdf} title="Export scenario report as PDF">
          <Printer size={14} />
          <span className="health-text-extra">Export PDF</span>
        </button>

        <button
          className="icon-btn"
          onClick={onToggleTheme}
          aria-label="Toggle light/dark theme"
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
        >
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>
    </header>
  );
}

export default Header;
