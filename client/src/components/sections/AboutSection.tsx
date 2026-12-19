import { motion } from 'framer-motion';
import { Compass, Cpu, Sparkles, Globe2, Layers, Milestone } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { apiUrl } from '../../services/api';

function CardIcon({ name }: { name?: string }) {
  if (name === 'compass') return <Compass className="h-5 w-5 text-[#00E5FF]" />;
  if (name === 'cpu') return <Cpu className="h-5 w-5 text-[#8B5CF6]" />;
  return <Sparkles className="h-5 w-5 text-[#22C55E]" />;
}

export function AboutSection() {
  const { data } = usePortfolio();
  const profile = data?.profile;
  const journey = data?.journey || [];

  const bioParagraphs = (profile?.biography || '').split(/\n\n+/).filter(Boolean);

  return (
    <section id="about" className="relative py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-12 space-y-2">
          <div className="font-mono text-xs tracking-[0.22em] text-[#00E5FF]">
            01 // PERSONAL IDENTITY &amp; STORY
          </div>
          <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            BEYOND THE CODE – DISCOVER MY JOURNEY
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Biography + Resume Metadata */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            className="glass-panel rounded-3xl p-6 sm:p-8 lg:col-span-7 space-y-6"
          >
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              {profile?.profileImage ? (
                <img
                  src={apiUrl(profile.profileImage)}
                  alt={profile.name}
                  className="h-20 w-20 rounded-2xl border border-[#00E5FF]/40 object-cover shadow-glow-cyan"
                  loading="lazy"
                />
              ) : (
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-[#00E5FF]/40 bg-[#050816] font-display text-2xl font-bold text-[#00E5FF]">
                  GM
                </div>
              )}
              <div>
                <h3 className="font-display text-xl font-semibold text-white">
                  {profile?.name || 'MANOJKUMAR G M'}
                </h3>
                <p className="text-sm text-[#00E5FF] font-mono">
                  {profile?.identityLine ||
                    'Information Technology Student | Python Developer | Machine Learning Enthusiast'}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  {profile?.location || 'Erode, Tamil Nadu, India'}
                </p>
              </div>
            </div>

            <div className="space-y-4 text-sm leading-relaxed text-slate-300 sm:text-base">
              {bioParagraphs.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>

            {/* Areas of Interest & Languages */}
            <div className="grid grid-cols-1 gap-5 border-t border-slate-800/80 pt-5 sm:grid-cols-2">
              {profile?.areasOfInterest && profile.areasOfInterest.length > 0 && (
                <div>
                  <div className="mb-2.5 flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[#00E5FF]">
                    <Layers className="h-3.5 w-3.5" />
                    <span>Areas of Interest</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {profile.areasOfInterest.map((area) => (
                      <span
                        key={area}
                        className="rounded-lg border border-slate-700/70 bg-[#050816]/75 px-2.5 py-1 text-xs text-slate-300"
                      >
                        {area}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {profile?.languages && profile.languages.length > 0 && (
                <div>
                  <div className="mb-2.5 flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[#8B5CF6]">
                    <Globe2 className="h-3.5 w-3.5" />
                    <span>Languages</span>
                  </div>
                  <div className="space-y-1.5">
                    {profile.languages.map((lang) => (
                      <div
                        key={lang.name}
                        className="flex items-center justify-between rounded-lg border border-slate-800/80 bg-[#050816]/60 px-3 py-1.5 text-xs"
                      >
                        <span className="font-medium text-slate-200">{lang.name}</span>
                        <span className="font-mono text-slate-400">{lang.proficiency}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>

          {/* 3 Core Identity Cards */}
          <div className="space-y-4 lg:col-span-5">
            {(profile?.aboutCards || []).map((card, idx) => (
              <motion.div
                key={card.code}
                initial={{ opacity: 0, x: 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ delay: idx * 0.1 }}
                className="glass-panel glass-panel-hover rounded-2xl p-6"
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold tracking-widest text-[#00E5FF]">
                    {card.code} – {card.title}
                  </span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-800 bg-[#050816]">
                    <CardIcon name={card.icon} />
                  </div>
                </div>
                <p className="text-sm leading-relaxed text-slate-300">{card.description}</p>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Animated Technology Journey Timeline */}
        {journey.length > 0 && (
          <div className="mt-14">
            <div className="mb-6 flex items-center gap-2.5 font-mono text-xs uppercase tracking-[0.2em] text-[#8B5CF6]">
              <Milestone className="h-4 w-4" />
              <span>PERSONAL TECHNOLOGY JOURNEY TIMELINE</span>
            </div>

            <div className="relative space-y-5 pl-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-px before:bg-gradient-to-b before:from-[#00E5FF] before:via-[#8B5CF6] before:to-[#22C55E]">
              {journey.map((item, idx) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ delay: idx * 0.06 }}
                  className="glass-panel relative rounded-2xl p-5"
                >
                  <span className="absolute -left-[21px] top-6 h-3 w-3 rounded-full border-2 border-[#050816] bg-[#00E5FF] shadow-[0_0_10px_#00E5FF]" />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-base font-semibold text-white">
                      {item.title}
                    </h3>
                    {item.period && (
                      <span className="rounded-full border border-[#00E5FF]/30 bg-[#00E5FF]/10 px-2.5 py-0.5 font-mono text-[11px] text-[#00E5FF]">
                        {item.period}
                      </span>
                    )}
                  </div>
                  {item.subtitle && (
                    <div className="mt-0.5 font-mono text-xs text-[#8B5CF6]">{item.subtitle}</div>
                  )}
                  <p className="mt-2 text-sm text-slate-300">{item.description}</p>
                </motion.div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
