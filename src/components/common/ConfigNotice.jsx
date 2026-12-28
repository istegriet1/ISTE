import { Database } from 'lucide-react';
import { isSupabaseConfigured } from '../../lib/supabase.js';

export default function ConfigNotice({ theme = 'dark' }) {
  if (isSupabaseConfigured) return null;

  const isDark = theme === 'dark';
  return (
    <div
      className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${
        isDark
          ? 'border-cyan-glow/30 bg-navy-800/80 text-slate-200'
          : 'border-amber-200 bg-amber-50 text-amber-900'
      }`}
    >
      <Database
        className={`mt-0.5 h-4 w-4 shrink-0 ${isDark ? 'text-cyan-glow' : 'text-amber-600'}`}
      />
      <div>
        <p className="font-semibold">Supabase connection pending</p>
        <p className={`mt-1 ${isDark ? 'text-slate-300' : 'text-amber-800'}`}>
          Copy <code className="rounded bg-black/20 px-1 py-0.5 font-mono text-xs">.env.example</code>{' '}
          to <code className="rounded bg-black/20 px-1 py-0.5 font-mono text-xs">.env.local</code>{' '}
          and add your project URL and publishable key to connect live database modules in the next phases.
        </p>
      </div>
    </div>
  );
}
