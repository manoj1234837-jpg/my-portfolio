import { useState } from 'react';
import { Download, ExternalLink, Eye, FileText, Calendar, X } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { apiUrl } from '../../services/api';

function formatBytes(bytes: number): string {
  if (!bytes) return 'PDF';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function ResumeSection() {
  const { data } = usePortfolio();
  const resume = data?.latestResume;
  const [viewerOpen, setViewerOpen] = useState(false);

  return (
    <section id="resume" className="relative py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="glass-panel relative overflow-hidden rounded-3xl border border-[#00E5FF]/25 p-6 sm:p-10">
          <div
            className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-20 blur-3xl"
            style={{ background: 'radial-gradient(circle, #00E5FF 0%, transparent 70%)' }}
          />

          <div className="relative grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <div className="font-mono text-xs tracking-[0.22em] text-[#00E5FF]">
                08 // CURRICULUM VITAE
              </div>
              <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                MY PROFESSIONAL RESUME
              </h2>
              <p className="max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
                Explore my technical journey, academic background, projects, and professional
                experience.
              </p>

              {resume ? (
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <a
                    href={apiUrl(resume.viewUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-[#00E5FF]/50 bg-[#050816] px-5 py-3 text-sm font-semibold text-[#00E5FF] hover:bg-[#00E5FF]/10 transition-colors"
                  >
                    <ExternalLink className="h-4 w-4" />
                    <span>VIEW RESUME</span>
                  </a>

                  <a
                    href={apiUrl(resume.downloadUrl)}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#00E5FF] to-[#2563EB] px-5 py-3 text-sm font-semibold text-[#050816] shadow-glow-cyan hover:brightness-110 transition-all"
                  >
                    <Download className="h-4 w-4" />
                    <span>DOWNLOAD RESUME</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => setViewerOpen(true)}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-3 font-mono text-xs text-slate-300 hover:border-[#8B5CF6] hover:text-white transition-colors"
                  >
                    <Eye className="h-4 w-4 text-[#8B5CF6]" />
                    <span>QUICK PREVIEW</span>
                  </button>
                </div>
              ) : (
                <p className="font-mono text-xs text-amber-300">
                  No published resume PDF is available yet. Upload and publish a resume in Admin.
                </p>
              )}
            </div>

            {/* Resume Preview Card */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-slate-700/80 bg-[#050816]/90 p-5 shadow-glass">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#00E5FF]/40 bg-[#00E5FF]/10 text-[#00E5FF]">
                      <FileText className="h-6 w-6" />
                    </div>
                    <div>
                      <div className="font-display text-base font-semibold text-white">
                        {resume?.title || 'Resume Pending'}
                      </div>
                      <div className="font-mono text-xs text-slate-400">
                        {resume ? resume.originalFilename : 'Awaiting upload'}
                      </div>
                    </div>
                  </div>
                  {resume && (
                    <span className="rounded-full border border-[#22C55E]/40 bg-[#22C55E]/10 px-2.5 py-0.5 font-mono text-[11px] text-[#22C55E]">
                      {resume.version}
                    </span>
                  )}
                </div>

                {resume && (
                  <div className="mt-4 space-y-2 border-t border-slate-800 pt-4 font-mono text-xs text-slate-400">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-[#00E5FF]" />
                        Last Updated
                      </span>
                      <span className="text-slate-200">
                        {new Date(resume.uploadedAt).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Format &amp; Size</span>
                      <span className="text-slate-200">
                        PDF • {formatBytes(resume.fileSize)}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Inline PDF Viewer Modal */}
      {viewerOpen && resume && (
        <div
          className="fixed inset-0 z-[85] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="Resume Preview"
          onClick={() => setViewerOpen(false)}
        >
          <div
            className="glass-panel flex h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-[#00E5FF]/40"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
              <div>
                <h3 className="font-display text-lg font-semibold text-white">{resume.title}</h3>
                <p className="font-mono text-xs text-slate-400">
                  {resume.version} • {resume.originalFilename}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={apiUrl(resume.downloadUrl)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#00E5FF] px-3.5 py-2 font-mono text-xs font-semibold text-[#050816]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download PDF</span>
                </a>
                <button
                  type="button"
                  onClick={() => setViewerOpen(false)}
                  aria-label="Close resume viewer"
                  className="rounded-xl border border-slate-800 p-2 text-slate-400 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 bg-[#050816] p-4">
              <iframe
                src={`${apiUrl(resume.viewUrl)}#toolbar=1`}
                title="Manojkumar G M Resume PDF"
                className="h-full w-full rounded-xl border border-slate-800 bg-white"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
