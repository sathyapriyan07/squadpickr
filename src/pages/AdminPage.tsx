import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, Lock, RefreshCw, Shield, Trophy, Users } from 'lucide-react';
import { AdminDashboard } from '../components/admin/AdminDashboard';
import { LeaguesManager } from '../components/admin/LeaguesManager';
import { PlayersManager } from '../components/admin/PlayersManager';
import { TeamsManager } from '../components/admin/TeamsManager';
import { SetupBanner } from '../components/SetupBanner';
import { useAuth } from '../context/AuthContext';
import { isSupabaseConfigured } from '../lib/supabase';

type AdminTab = 'dashboard' | 'leagues' | 'teams' | 'players';

export function AdminPage() {
  const { user, profile, profileError, isAdmin, loading, refreshProfile } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [checkingRole, setCheckingRole] = useState(false);

  // Re-fetch profile whenever an authenticated user opens /admin so role updates take effect immediately
  useEffect(() => {
    if (!user) return;
    let active = true;
    setCheckingRole(true);
    refreshProfile().finally(() => {
      if (active) setCheckingRole(false);
    });
    return () => {
      active = false;
    };
  }, [user?.id, refreshProfile]);

  if (!isSupabaseConfigured) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <SetupBanner />
      </main>
    );
  }

  if (loading || (user && checkingRole && !isAdmin)) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="nb-card bg-white h-56 animate-pulse" />
      </main>
    );
  }

  if (!user) {
    return (
      <main className="max-w-xl mx-auto px-4 sm:px-6 py-12">
        <div className="nb-card bg-[#FFE500] p-8 space-y-4">
          <div className="flex items-center gap-3">
            <Lock className="w-7 h-7" strokeWidth={2.5} />
            <h1 className="font-display text-2xl uppercase">Admin Sign In Required</h1>
          </div>
          <p className="text-sm font-bold">
            Sign in with an account that has <code className="font-mono bg-white px-1">profiles.role = &apos;admin&apos;</code>.
          </p>
          <Link
            to="/auth?redirect=/admin"
            className="inline-block nb-btn bg-black text-white px-6 py-3 text-xs"
          >
            Go to Sign In
          </Link>
        </div>
      </main>
    );
  }

  if (!isAdmin) {
    return (
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
        <div className="nb-card bg-[#FF3EA5] p-8 space-y-4 text-black">
          <h1 className="font-display text-2xl sm:text-3xl uppercase">
            403 — Admin Access Required
          </h1>
          <p className="text-sm font-bold">
            Your account (<span className="font-mono">{user.email}</span>) currently returned role{' '}
            <code className="font-mono bg-white px-1.5 py-0.5 border-2 border-black">
              {profile?.role ?? 'none (profile row unreadable or missing)'}
            </code>
            .
          </p>
          {profileError && (
            <div className="border-[3px] border-black bg-[#FFE500] p-3 font-mono text-xs font-bold">
              Supabase Error: {profileError}
            </div>
          )}
          <div className="font-mono text-xs bg-white border-[3px] border-black p-3 space-y-1">
            <div>Auth User ID: {user.id}</div>
            <div>Profile ID Matched: {profile?.id ?? 'null'}</div>
          </div>
          <p className="text-xs font-bold">
            Ensure your <code className="font-mono bg-white px-1">public.profiles</code> row has{' '}
            <code className="font-mono bg-white px-1">id = {user.id}</code> and{' '}
            <code className="font-mono bg-white px-1">role = &apos;admin&apos;</code>, and that RLS allows reading your own row:
          </p>
          <pre className="bg-white border-[3px] border-black p-4 font-mono text-xs overflow-x-auto">
{`update public.profiles
set role = 'admin'
where id = '${user.id}';`}
          </pre>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={async () => {
                setCheckingRole(true);
                await refreshProfile();
                setCheckingRole(false);
              }}
              className="nb-btn bg-[#FFE500] text-black px-5 py-2.5 text-xs inline-flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Re-check Admin Status</span>
            </button>
            <Link
              to="/"
              className="inline-block nb-btn bg-white text-black px-5 py-2.5 text-xs"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const navItems: Array<{ id: AdminTab; label: string; icon: typeof Trophy }> = [
    { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
    { id: 'leagues', label: 'Leagues', icon: Trophy },
    { id: 'teams', label: 'Teams', icon: Shield },
    { id: 'players', label: 'Players', icon: Users },
  ];

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar */}
        <aside className="lg:col-span-3 nb-card bg-white p-4 space-y-2">
          <div className="border-b-[3px] border-black pb-3 mb-3">
            <div className="font-mono text-[11px] font-bold uppercase text-black/70">
              ADMIN CONSOLE
            </div>
            <h1 className="font-display text-xl uppercase">League Control</h1>
          </div>

          <nav className="grid grid-cols-2 lg:grid-cols-1 gap-2" aria-label="Admin sections">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`nb-btn-sm px-4 py-3 text-xs flex items-center gap-2.5 text-left ${
                    active ? 'bg-[#FFE500] text-black' : 'bg-[#F4F0E6] text-black'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Content */}
        <section className="lg:col-span-9 min-w-0">
          {activeTab === 'dashboard' && <AdminDashboard />}
          {activeTab === 'leagues' && <LeaguesManager />}
          {activeTab === 'teams' && <TeamsManager />}
          {activeTab === 'players' && <PlayersManager />}
        </section>
      </div>
    </main>
  );
}
