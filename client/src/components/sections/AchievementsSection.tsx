import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Award,
  Calendar,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Image as ImageIcon,
  Search,
  ShieldCheck,
  Trophy,
  X,
} from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import type { Achievement } from '../../types/portfolio';
import { apiUrl } from '../../services/api';

function AchievementDetails({
  achievement,
  onClose,
}: {
  achievement: Achievement | null;
  onClose: () => void;
}) {
  if (!achievement) return null;

  const previewUrl = achievement.documentUrl || achievement.imageUrl;
  const previewSrc = previewUrl ? apiUrl(previewUrl) : null;
  const isPdf = previewUrl?.toLowerCase().split('?')[0].endsWith('.pdf') ?? false;
  const downloadUrl =
    achievement.documentDownloadUrl ||
    achievement.documentUrl ||
    achievement.imageDownloadUrl ||
    achievement.imageUrl;

  return (
    <div
      className="fixed inset-0 z-[85] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="achievement-detail-title"
      onClick={onClose}
    >
      <div
        className="glass-panel flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-[#8B5CF6]/40"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-[#8B5CF6]/35 bg-[#8B5CF6]/10 px-2.5 py-0.5 font-mono text-[10px] text-[#C4B5FD]">
                {achievement.category}
              </span>
              {achievement.date && (
                <span className="font-mono text-[11px] text-slate-400">{achievement.date}</span>
              )}
            </div>
            <h3
              id="achievement-detail-title"
              className="truncate font-display text-lg font-semibold text-white"
            >
              {achievement.title}
            </h3>
            {achievement.organization && (
              <p className="truncate text-sm text-[#C4B5FD]">{achievement.organization}</p>
            )}
          </div>

          <div className="flex items-center gap-2">
            {downloadUrl && (
              <a
                href={apiUrl(downloadUrl)}
                download
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#8B5CF6] px-3 py-1.5 font-mono text-xs font-semibold text-white hover:bg-[#7C3AED]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download evidence</span>
              </a>
            )}
            {achievement.verificationUrl && (
              <a
                href={achievement.verificationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#22C55E]/40 bg-[#22C55E]/10 px-3 py-1.5 font-mono text-xs text-[#22C55E] hover:bg-[#22C55E]/20"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Verify</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close achievement details"
              className="rounded-xl border border-slate-800 p-2 text-slate-400 hover:bg-white/5 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="grid flex-1 gap-5 overflow-auto bg-[#050816] p-5 sm:p-6 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <div>
            <div className="mb-3 flex items-center gap-2 font-mono text-[10px] tracking-[0.18em] text-[#C4B5FD]">
              <Award className="h-3.5 w-3.5" />
              RECOGNITION DETAILS
            </div>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-300">
              {achievement.description || 'Recognition details have not been added.'}
            </p>
          </div>

          <div className="min-h-64 overflow-hidden rounded-2xl border border-slate-800 bg-[#0B1220]">
            {previewSrc ? (
              isPdf ? (
                <iframe
                  src={`${previewSrc}#toolbar=1&navpanes=0`}
                  title={`${achievement.title} supporting document`}
                  className="h-[55vh] min-h-64 w-full bg-white"
                />
              ) : (
                <img
                  src={previewSrc}
                  alt={`${achievement.title} supporting evidence`}
                  className="max-h-[55vh] min-h-64 w-full object-contain"
                />
              )
            ) : (
              <div className="flex h-full min-h-64 flex-col items-center justify-center gap-2 p-6 text-center">
                <FileText className="h-8 w-8 text-slate-500" />
                <p className="font-mono text-xs text-slate-400">No supporting file attached</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function AchievementsSection() {
  const { data } = usePortfolio();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [selectedAchievement, setSelectedAchievement] = useState<Achievement | null>(null);
  const achievements = data?.achievements || [];

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(achievements.map((achievement) => achievement.category)))],
    [achievements]
  );

  const filteredAchievements = useMemo(() => {
    const query = search.trim().toLowerCase();
    return achievements.filter((achievement) => {
      if (category !== 'All' && achievement.category !== category) return false;
      if (!query) return true;
      return `${achievement.title} ${achievement.organization} ${achievement.description} ${achievement.category}`
        .toLowerCase()
        .includes(query);
    });
  }, [achievements, category, search]);

  return (
    <section id="achievements" className="relative py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <div className="font-mono text-xs tracking-[0.22em] text-[#00E5FF]">
              07 // HONORS &amp; MILESTONES
            </div>
            <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              ACHIEVEMENTS &amp; RECOGNITION
            </h2>
            <p className="max-w-2xl text-sm text-slate-400">
              A curated record of milestones, awards, and the evidence behind each one.
            </p>
          </div>
          {achievements.length > 0 && (
            <label className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search recognitions..."
                aria-label="Search achievements"
                className="w-full rounded-xl border border-slate-700/80 bg-[#0B1220]/85 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-400 focus:border-[#8B5CF6] focus:outline-none"
              />
            </label>
          )}
        </div>

        {categories.length > 1 && (
          <div className="mb-7 flex flex-wrap gap-2">
            {categories.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setCategory(item)}
                className={`rounded-xl border px-3.5 py-1.5 font-mono text-xs transition-all ${
                  category === item
                    ? 'border-[#8B5CF6] bg-[#8B5CF6]/15 text-[#C4B5FD]'
                    : 'border-slate-800 bg-[#0B1220]/70 text-slate-300 hover:border-slate-600'
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        )}

        {achievements.length === 0 ? (
          <div className="glass-panel rounded-3xl border border-dashed border-slate-700/80 p-10 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#8B5CF6]/30 bg-[#8B5CF6]/10 text-[#8B5CF6]">
              <Trophy className="h-6 w-6" />
            </div>
            <h3 className="font-display text-lg font-semibold text-white">
              Achievements Registry Ready
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
              Published awards, workshops, competitions, and recognitions will appear here.
            </p>
          </div>
        ) : filteredAchievements.length === 0 ? (
          <div className="glass-panel rounded-2xl p-8 text-center text-sm text-slate-400">
            No published achievements match your search.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredAchievements.map((achievement, index) => {
              const hasEvidence = Boolean(achievement.documentUrl || achievement.imageUrl);
              return (
                <motion.article
                  key={achievement.id}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ delay: index * 0.04 }}
                  className="glass-panel glass-panel-hover group relative flex flex-col overflow-hidden rounded-2xl"
                >
                  <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#8B5CF6] to-transparent opacity-70" />
                  {achievement.imageUrl && (
                    <button
                      type="button"
                      onClick={() => setSelectedAchievement(achievement)}
                      aria-label={`View ${achievement.title} evidence`}
                      className="relative h-40 overflow-hidden border-b border-slate-800 bg-[#050816]"
                    >
                      <img
                        src={apiUrl(achievement.imageUrl)}
                        alt={`${achievement.title} evidence`}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        loading="lazy"
                      />
                      <span className="absolute right-3 top-3 rounded-lg border border-white/15 bg-black/60 px-2 py-1 font-mono text-[10px] text-white">
                        EVIDENCE
                      </span>
                    </button>
                  )}

                  <div className="flex flex-1 flex-col p-5">
                    <div className="mb-4 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#8B5CF6]/35 bg-[#8B5CF6]/10 px-2.5 py-1 font-mono text-[10px] text-[#C4B5FD]">
                        <Award className="h-3 w-3" />
                        {achievement.category}
                      </span>
                      <div className="flex items-center gap-2">
                        {(achievement.documentUrl || achievement.imageUrl) && (
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-400">
                            {achievement.documentUrl ? (
                              <>
                                <FileText className="h-3 w-3" />
                                {isPdfUrl(achievement.documentUrl) ? 'PDF' : 'EVIDENCE'}
                              </>
                            ) : (
                              <>
                                <ImageIcon className="h-3 w-3" />
                                IMAGE
                              </>
                            )}
                          </span>
                        )}
                        {achievement.date && (
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-400">
                            <Calendar className="h-3 w-3" />
                            {achievement.date}
                          </span>
                        )}
                      </div>
                    </div>

                    <h3 className="font-display text-lg font-semibold leading-snug text-white">
                      {achievement.title}
                    </h3>
                    {achievement.organization && (
                      <p className="mt-1 text-sm font-medium text-[#C4B5FD]">
                        {achievement.organization}
                      </p>
                    )}
                    {achievement.description && (
                      <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-slate-300">
                        {achievement.description}
                      </p>
                    )}

                    <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-slate-800/80 pt-4">
                      <button
                        type="button"
                        onClick={() => setSelectedAchievement(achievement)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 font-mono text-xs text-slate-200 hover:border-[#8B5CF6] hover:text-[#C4B5FD]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View details
                      </button>
                      {(achievement.documentUrl || achievement.imageUrl) && (
                        <a
                          href={apiUrl(
                            achievement.documentDownloadUrl ||
                              achievement.documentUrl ||
                              achievement.imageDownloadUrl ||
                              achievement.imageUrl ||
                              ''
                          )}
                          download
                          aria-label={`Download evidence for ${achievement.title}`}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#8B5CF6]/40 bg-[#8B5CF6]/10 px-3 py-2 font-mono text-xs text-[#C4B5FD] hover:bg-[#8B5CF6]/20"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Download
                        </a>
                      )}
                      {!hasEvidence && achievement.verificationUrl && (
                        <a
                          href={achievement.verificationUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Verify ${achievement.title}`}
                          className="inline-flex items-center justify-center rounded-xl border border-[#22C55E]/40 bg-[#22C55E]/10 p-2 text-[#22C55E] hover:bg-[#22C55E]/20"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </div>

      <AchievementDetails
        achievement={selectedAchievement}
        onClose={() => setSelectedAchievement(null)}
      />
    </section>
  );
}

function isPdfUrl(url: string): boolean {
  return url.toLowerCase().split('?')[0].endsWith('.pdf');
}
