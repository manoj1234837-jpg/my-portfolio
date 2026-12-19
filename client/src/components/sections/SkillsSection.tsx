import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  Code2,
  Database,
  Cpu,
  Brain,
  Wrench,
  Globe,
  Terminal,
} from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import type { Skill } from '../../types/portfolio';

function CategoryIcon({ category }: { category: string }) {
  const upper = category.toUpperCase();
  if (upper.includes('LANGUAGE')) return <Terminal className="h-4 w-4 text-[#00E5FF]" />;
  if (upper.includes('WEB')) return <Globe className="h-4 w-4 text-[#8B5CF6]" />;
  if (upper.includes('DATABASE')) return <Database className="h-4 w-4 text-[#22C55E]" />;
  if (upper.includes('TOOL')) return <Wrench className="h-4 w-4 text-[#2563EB]" />;
  if (upper.includes('MACHINE LEARNING') || upper.includes('AI'))
    return <Brain className="h-4 w-4 text-[#00E5FF]" />;
  return <Code2 className="h-4 w-4 text-[#8B5CF6]" />;
}

export function SkillsSection() {
  const { data } = usePortfolio();
  const [hoveredSkill, setHoveredSkill] = useState<Skill | null>(null);

  const grouped = useMemo(() => {
    const map = new Map<string, Skill[]>();
    for (const s of data?.skills || []) {
      const list = map.get(s.category) || [];
      list.push(s);
      map.set(s.category, list);
    }
    return Array.from(map.entries());
  }, [data?.skills]);

  return (
    <section id="skills" className="relative py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <div className="font-mono text-xs tracking-[0.22em] text-[#00E5FF]">
              02 // SYSTEM PERFORMANCE MATRIX
            </div>
            <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              TECHNICAL SKILLS &amp; CORE COMPETENCIES
            </h2>
          </div>

          <div className="glass-panel flex items-center gap-2.5 rounded-xl px-4 py-2.5 font-mono text-xs text-slate-300">
            <Activity className="h-4 w-4 text-[#22C55E]" />
            <span>
              {hoveredSkill
                ? `${hoveredSkill.skillName}: ${hoveredSkill.description}`
                : 'Hover or tap any skill module to inspect usage telemetry'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {grouped.map(([category, items], idx) => (
            <motion.div
              key={category}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ delay: idx * 0.05 }}
              className="glass-panel glass-panel-hover flex flex-col rounded-2xl p-6"
            >
              <div className="mb-4 flex items-center justify-between border-b border-slate-800/80 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700/80 bg-[#050816]">
                    <CategoryIcon category={category} />
                  </div>
                  <h3 className="font-mono text-xs font-semibold tracking-wider text-slate-100">
                    {category}
                  </h3>
                </div>
                <span className="font-mono text-[11px] text-[#00E5FF]">
                  {String(items.length).padStart(2, '0')} MODULES
                </span>
              </div>

              <div className="space-y-2.5">
                {items.map((skill) => {
                  const hasVerifiedLevel =
                    typeof skill.proficiencyLevel === 'number' &&
                    skill.proficiencyLevel >= 0 &&
                    skill.proficiencyLevel <= 100;

                  return (
                    <div
                      key={skill.id}
                      tabIndex={0}
                      onMouseEnter={() => setHoveredSkill(skill)}
                      onFocus={() => setHoveredSkill(skill)}
                      onMouseLeave={() => setHoveredSkill(null)}
                      className="group rounded-xl border border-slate-800/90 bg-[#050816]/65 p-3 transition-all hover:border-[#00E5FF]/50 hover:bg-[#00E5FF]/5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Cpu className="h-3.5 w-3.5 text-[#00E5FF]/80 group-hover:text-[#00E5FF]" />
                          <span className="text-sm font-medium text-slate-100">
                            {skill.skillName}
                          </span>
                        </div>
                        {hasVerifiedLevel && (
                          <span className="font-mono text-xs text-[#00E5FF]">
                            {skill.proficiencyLevel}%
                          </span>
                        )}
                      </div>

                      {skill.description && (
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-400 group-hover:text-slate-300">
                          {skill.description}
                        </p>
                      )}

                      {/* Render animated progress bar ONLY if verified proficiencyLevel was explicitly supplied */}
                      {hasVerifiedLevel && (
                        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                          <motion.div
                            initial={{ width: 0 }}
                            whileInView={{ width: `${skill.proficiencyLevel}%` }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.7 }}
                            className="h-full rounded-full"
                            style={{
                              background: 'linear-gradient(90deg, #00E5FF, #8B5CF6)',
                            }}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
