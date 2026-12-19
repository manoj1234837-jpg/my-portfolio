import { motion } from 'framer-motion';
import { GraduationCap, Award, Building2 } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';

export function EducationSection() {
  const { data } = usePortfolio();
  const education = data?.education || [];

  return (
    <section id="education" className="relative py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-12 space-y-2">
          <div className="font-mono text-xs tracking-[0.22em] text-[#00E5FF]">
            06 // ACADEMIC TIMELINE
          </div>
          <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            EDUCATION &amp; ACADEMIC BACKGROUND
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {education.map((edu, idx) => (
            <motion.div
              key={edu.id}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ delay: idx * 0.08 }}
              className="glass-panel glass-panel-hover flex flex-col justify-between rounded-2xl p-6 sm:p-7"
            >
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#8B5CF6]/40 bg-[#050816] text-[#8B5CF6]">
                    <GraduationCap className="h-5 w-5" />
                  </div>

                  {edu.academicYear && (
                    <span className="rounded-full border border-[#00E5FF]/35 bg-[#00E5FF]/10 px-3 py-1 font-mono text-xs text-[#00E5FF]">
                      {edu.academicYear}
                    </span>
                  )}
                </div>

                <h3 className="mt-4 font-display text-xl font-semibold text-white">
                  {edu.degree}
                </h3>

                <div className="mt-1.5 flex items-center gap-2 text-sm text-slate-300">
                  <Building2 className="h-4 w-4 shrink-0 text-[#00E5FF]" />
                  <span>{edu.institution}</span>
                </div>

                {edu.department && (
                  <p className="mt-1 font-mono text-xs text-[#8B5CF6]">
                    Track / Group: {edu.department}
                  </p>
                )}

                {edu.description && (
                  <p className="mt-3 text-sm leading-relaxed text-slate-300">{edu.description}</p>
                )}
              </div>

              <div className="mt-5 flex flex-wrap gap-2.5 border-t border-slate-800/80 pt-4">
                {edu.cgpa && (
                  <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#22C55E]/35 bg-[#22C55E]/10 px-3 py-1.5 font-mono text-xs text-[#22C55E]">
                    <Award className="h-3.5 w-3.5" />
                    <span>CGPA: {edu.cgpa}</span>
                  </div>
                )}
                {edu.percentage && (
                  <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#00E5FF]/35 bg-[#00E5FF]/10 px-3 py-1.5 font-mono text-xs text-[#00E5FF]">
                    <span>Percentage: {edu.percentage}</span>
                  </div>
                )}
                {edu.score && (
                  <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#050816] px-3 py-1.5 font-mono text-xs text-slate-200">
                    <span>Score: {edu.score}</span>
                  </div>
                )}
                {(edu.startDate || edu.endDate) && (
                  <div className="inline-flex items-center rounded-xl border border-slate-700 bg-[#050816] px-3 py-1.5 font-mono text-xs text-slate-300">
                    {[edu.startDate, edu.endDate].filter(Boolean).join(' – ')}
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
