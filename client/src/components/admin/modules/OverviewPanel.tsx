import { useEffect, useState } from 'react';
import {
  FolderGit2,
  Award,
  Trophy,
  Briefcase,
  Mail,
  FileText,
  Activity,
  Loader2,
} from 'lucide-react';
import { apiRequest } from '../../../services/api';
import type { ActivityLog } from '../../../types/portfolio';

interface OverviewPayload {
  stats: {
    totalProjects: number;
    publishedProjects: number;
    publishedCertificates: number;
    totalCertificates: number;
    totalAchievements: number;
    totalInternships: number;
    totalMessages: number;
    unreadMessages: number;
  };
  currentResume: {
    id: number;
    title: string;
    version: string;
    originalFilename: string;
    uploadedAt: string;
  } | null;
  recentActivity: ActivityLog[];
}

export function OverviewPanel({ onNavigate }: { onNavigate: (tab: string) => void }) {
  const [overview, setOverview] = useState<OverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<OverviewPayload>('/api/admin/overview')
      .then(setOverview)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center gap-2 py-12 text-sm text-slate-400">
        <Loader2 className="h-4 w-4 animate-spin text-[#00E5FF]" />
        <span>Loading command center telemetry...</span>
      </div>
    );
  }

  if (!overview) return null;

  const cards = [
    {
      label: 'Total Projects',
      value: overview.stats.totalProjects,
      sub: `${overview.stats.publishedProjects} published`,
      icon: FolderGit2,
      color: 'text-[#00E5FF]',
      tab: 'projects',
    },
    {
      label: 'Published Certificates',
      value: overview.stats.publishedCertificates,
      sub: `${overview.stats.totalCertificates} total in vault`,
      icon: Award,
      color: 'text-[#22C55E]',
      tab: 'certificates',
    },
    {
      label: 'Achievements',
      value: overview.stats.totalAchievements,
      sub: 'Published milestones',
      icon: Trophy,
      color: 'text-[#8B5CF6]',
      tab: 'achievements',
    },
    {
      label: 'Internship Records',
      value: overview.stats.totalInternships,
      sub: 'Experience timeline',
      icon: Briefcase,
      color: 'text-[#2563EB]',
      tab: 'internships',
    },
    {
      label: 'Contact Messages',
      value: overview.stats.totalMessages,
      sub: `${overview.stats.unreadMessages} unread`,
      icon: Mail,
      color: 'text-amber-400',
      tab: 'messages',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-white">Dashboard Overview</h2>
        <p className="text-sm text-slate-400">
          Real-time portfolio statistics, published resume status, and audit trail.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <button
              key={c.label}
              type="button"
              onClick={() => onNavigate(c.tab)}
              className="glass-panel glass-panel-hover rounded-2xl p-5 text-left"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-slate-400">{c.label}</span>
                <Icon className={`h-4 w-4 ${c.color}`} />
              </div>
              <div className="mt-2 font-mono text-3xl font-bold text-white">{c.value}</div>
              <div className="mt-1 font-mono text-[11px] text-slate-400">{c.sub}</div>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Current Resume Card */}
        <div className="glass-panel rounded-2xl p-6 lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-white">Current Resume Version</h3>
            <FileText className="h-5 w-5 text-[#00E5FF]" />
          </div>
          {overview.currentResume ? (
            <div className="rounded-xl border border-slate-800 bg-[#050816]/80 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-white">{overview.currentResume.title}</span>
                <span className="rounded-full border border-[#22C55E]/40 bg-[#22C55E]/10 px-2.5 py-0.5 font-mono text-xs text-[#22C55E]">
                  {overview.currentResume.version}
                </span>
              </div>
              <div className="font-mono text-xs text-slate-400">
                {overview.currentResume.originalFilename}
              </div>
              <div className="font-mono text-[11px] text-slate-500">
                Updated {new Date(overview.currentResume.uploadedAt).toLocaleString()}
              </div>
            </div>
          ) : (
            <p className="text-sm text-amber-300">No active resume published.</p>
          )}
          <button
            type="button"
            onClick={() => onNavigate('resume')}
            className="rounded-xl border border-[#00E5FF]/40 bg-[#00E5FF]/10 px-4 py-2 font-mono text-xs text-[#00E5FF] hover:bg-[#00E5FF]/20"
          >
            Manage Resume PDF →
          </button>
        </div>

        {/* Recent Activity Logs */}
        <div className="glass-panel rounded-2xl p-6 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-white">
              Recent Administrative Activity
            </h3>
            <Activity className="h-4 w-4 text-[#8B5CF6]" />
          </div>

          {overview.recentActivity.length === 0 ? (
            <p className="text-sm text-slate-400">No administrative actions logged yet.</p>
          ) : (
            <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
              {overview.recentActivity.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-col justify-between gap-1 rounded-xl border border-slate-800/80 bg-[#050816]/65 px-4 py-2.5 sm:flex-row sm:items-center"
                >
                  <div>
                    <span className="mr-2 rounded bg-[#00E5FF]/10 px-1.5 py-0.5 font-mono text-[10px] text-[#00E5FF]">
                      {log.action}
                    </span>
                    <span className="text-xs text-slate-200">{log.description}</span>
                  </div>
                  <span className="shrink-0 font-mono text-[10px] text-slate-500">
                    {new Date(log.createdAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
