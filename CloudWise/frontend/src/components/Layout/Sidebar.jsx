import React from 'react';
import {
  Activity,
  BookOpen,
  Cloud,
  GitCompare,
  IndianRupee,
  LayoutDashboard,
  TrendingUp,
  X,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'overview', label: 'Advisor & Cost Estimator', icon: LayoutDashboard, group: 'Core' },
  { id: 'elasticity', label: 'Elasticity Simulator', icon: Activity, group: 'Core' },
  { id: 'bonus', label: 'Break-Even & Mixed Plan', icon: TrendingUp, badge: 'BONUS', group: 'Core' },
  { id: 'scenarios', label: 'Saved Scenarios & Compare', icon: GitCompare, group: 'Workspace' },
  { id: 'rules', label: 'How We Decide & Models', icon: BookOpen, group: 'Docs' },
  { id: 'pricing', label: 'ABES Cloud Rate Card', icon: IndianRupee, group: 'Docs' },
];

export function Sidebar({ activeView, onSelect, open, onClose, scenarioCount }) {
  const groups = ['Core', 'Workspace', 'Docs'];

  return (
    <>
      <div className={`sidebar-overlay ${open ? 'open' : ''}`} onClick={onClose} />
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-icon">
            <Cloud size={20} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="brand-title">CloudWise</div>
            <div className="brand-sub">ABES Cloud · Problem 2</div>
          </div>
          <button
            className="menu-btn"
            style={{ padding: 4 }}
            onClick={onClose}
            aria-label="Close navigation"
          >
            <X size={16} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {groups.map((group) => (
            <React.Fragment key={group}>
              <div className="nav-section-label">{group}</div>
              {NAV_ITEMS.filter((item) => item.group === group).map((item) => {
                const Icon = item.icon;
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    className={`nav-item ${active ? 'active' : ''}`}
                    onClick={() => {
                      onSelect(item.id);
                      onClose();
                    }}
                  >
                    <Icon size={17} />
                    <span>{item.label}</span>
                    {item.badge && <span className="nav-badge">{item.badge}</span>}
                    {item.id === 'scenarios' && scenarioCount > 0 && (
                      <span className="nav-badge">{scenarioCount}</span>
                    )}
                  </button>
                );
              })}
            </React.Fragment>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div style={{ fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 2 }}>
            Cloud Hackathon 2026
          </div>
          <div>All prices simulated in ₹ (INR). Zero card / zero cost.</div>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
