type Tab = { path: string; label: string; icon: string };

const TABS: Tab[] = [
  { path: '/now', label: 'Now', icon: '●' },
  { path: '/timeline', label: 'Timeline', icon: '│' },
  { path: '/chains', label: 'Chains', icon: '⛓' },
  { path: '/wallet', label: 'Wallet', icon: '▤' },
  { path: '/ready', label: 'Ready', icon: '✓' },
];

export function TabBar({ route, navigate }: { route: string; navigate: (path: string) => void }) {
  const active = '/' + route.split('/')[1];
  return (
    <nav className="tab-bar" aria-label="Main">
      {TABS.map((tab) => (
        <button
          key={tab.path}
          type="button"
          aria-current={active === tab.path ? 'page' : undefined}
          onClick={() => navigate(tab.path)}
        >
          <span className="tab-icon" aria-hidden="true">
            {tab.icon}
          </span>
          <span>{tab.label}</span>
        </button>
      ))}
    </nav>
  );
}
