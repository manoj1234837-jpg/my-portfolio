import { motion } from 'framer-motion';
import { Briefcase, Calendar, CheckCircle2, FileText, ExternalLink } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { apiUrl } from '../../services/api';

export function ExperienceSection() {
  const { data } = usePortfolio();
  const internships = data?.internships || [];

  return (
    <section id="experience" className="relative py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-12 space-y-2">
          <div className="font-mono text-xs tracking-[0.22em] text-[#00E5FF]">
            04 // EXPERIENCE &amp; INTERNSHIPS
          </div>
          <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            MY PROFESSIONAL JOURNEY
          </h2>
        </div>

        {internships.length === 0 ? (
          <div className="glass-panel rounded-2xl p-8 text-center text-sm text-slate-400">
            No internship records published yet.
          </div>
        ) : (
          <div className="relative space-y-6 pl-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-px before:bg-gradient-to-b before:from-[#00E5FF] before:to-[#8B5CF6]">
            {internships.map((item, idx) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, x: -16 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ delay: idx * 0.08 }}
                className="glass-panel glass-panel-hover relative rounded-2xl p-6 sm:p-8"
              >
                <span className="absolute -left-[22px] top-7 h-3.5 w-3.5 rounded-full border-2 border-[#050816] bg-[#8B5CF6] shadow-[0_0_12px_#8B5CF6]" />

                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#00E5FF]/35 bg-[#050816] text-[#00E5FF]">
                      <Briefcase className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-xl font-semibold text-white">
                        {item.designation}
                      </h3>
                      {item.organization && (
                        <p className="text-sm font-medium text-[#8B5CF6]">{item.organization}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                    {item.duration && (
                      <span className="rounded-full border border-[#00E5FF]/35 bg-[#00E5FF]/10 px-3 py-1 text-[#00E5FF]">
                        Duration: {item.duration}
                      </span>
                    )}
                    {(item.startDate || item.endDate) && (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-[#050816]/70 px-3 py-1 text-slate-300">
                        <Calendar className="h-3.5 w-3.5" />
                        {[item.startDate, item.endDate].filter(Boolean).join(' – ')}
                      </span>
                    )}
                  </div>
                </div>

                {item.description && (
                  <p className="mt-4 text-sm leading-relaxed text-slate-300 sm:text-base">
                    {item.description}
                  </p>
                )}

                {item.responsibilities.length > 0 && (
                  <div className="mt-5">
                    <h4 className="mb-2.5 font-mono text-xs uppercase tracking-wider text-slate-400">
                      Key Responsibilities &amp; Exposure
                    </h4>
                    <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {item.responsibilities.map((resp, i) => (
                        <li key={i} className="flex items-start gap-2.5 text-sm text-slate-300">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#22C55E]" />
                          <span>{resp}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {(item.certificateUrl || item.supportingDocUrl) && (
                  <div className="mt-5 flex flex-wrap gap-3 border-t border-slate-800/80 pt-4">
                    {item.certificateUrl && (
                      <a
                        href={apiUrl(item.certificateUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-xl border border-[#00E5FF]/40 bg-[#00E5FF]/10 px-3.5 py-2 font-mono text-xs text-[#00E5FF] hover:bg-[#00E5FF]/20"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        <span>View Internship Certificate</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {item.supportingDocUrl && (
                      <a
                        href={apiUrl(item.supportingDocUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#050816] px-3.5 py-2 font-mono text-xs text-slate-200 hover:border-[#8B5CF6]"
                      >
                        <FileText className="h-3.5 w-3.5 text-[#8B5CF6]" />
                        <span>Supporting Document</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
