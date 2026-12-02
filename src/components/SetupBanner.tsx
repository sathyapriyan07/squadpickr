import { Database } from 'lucide-react';

export function SetupBanner() {
  return (
    <div className="nb-card bg-[#FFE500] p-6 sm:p-8">
      <div className="flex flex-col sm:flex-row sm:items-start gap-4">
        <div className="w-12 h-12 bg-black text-[#FFE500] flex items-center justify-center shrink-0 border-[3px] border-black">
          <Database className="w-6 h-6" />
        </div>
        <div className="space-y-3">
          <h2 className="font-display text-xl sm:text-2xl uppercase tracking-tight text-black">
            Connect Your Supabase Project
          </h2>
          <p className="text-sm font-medium text-black leading-relaxed max-w-2xl">
            All leagues, teams, players, and squads load directly from Supabase Postgres.
            Set <code className="font-mono bg-white px-1.5 py-0.5 border-2 border-black">VITE_SUPABASE_URL</code>{' '}
            and{' '}
            <code className="font-mono bg-white px-1.5 py-0.5 border-2 border-black">VITE_SUPABASE_ANON_KEY</code>{' '}
            in your environment, then run the SQL migration and seed files.
          </p>
          <div className="bg-white border-[3px] border-black p-4 font-mono text-xs space-y-1.5">
            <div className="font-bold uppercase">Setup Checklist:</div>
            <div>1. Run supabase/migrations/001_initial_schema.sql in Supabase SQL Editor</div>
            <div>2. Run supabase/seed.sql to seed IPL, BBL, SA20, MLC, 18 teams &amp; 84 players</div>
            <div>3. Add VITE_SUPABASE_URL &amp; VITE_SUPABASE_ANON_KEY to .env and restart</div>
          </div>
        </div>
      </div>
    </div>
  );
}
