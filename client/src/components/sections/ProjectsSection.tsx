import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ExternalLink,
  Github,
  Layers,
  X,
  CheckCircle2,
  Calendar,
  Maximize2,
} from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import type { Project } from '../../types/portfolio';
import { apiUrl } from '../../services/api';

const BASE_CATEGORIES = [
  'All',
  'Machine Learning',
  'Artificial Intelligence',
  'Web Development',
  'Software Development',
  'Database Applications',
];

export function ProjectDetailModal({
  project,
  onClose,
}: {
  project: Project | null;
  onClose: () => void;
}) {
  if (!project) return null;

  return (
    <div
      className="fixed inset-0 z-[85] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      onClick={onClose}
    >
      <div
        className="glass-panel max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-[#00E5FF]/35 p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
              <span className="rounded-full border border-[#00E5FF]/40 bg-[#00E5FF]/10 px-2.5 py-0.5 text-[#00E5FF]">
                {project.category}
              </span>
              <span className="rounded-full border border-[#22C55E]/40 bg-[#22C55E]/10 px-2.5 py-0.5 text-[#22C55E]">
                {project.status}
              </span>
              {project.completionDate && (
                <span className="inline-flex items-center gap-1 text-slate-400">
                  <Calendar className="h-3 w-3" />
                  {project.completionDate}
                </span>
              )}
            </div>
            <h3 id="project-modal-title" className="mt-2 font-display text-2xl font-bold text-white">
              {project.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close project details"
            className="rounded-xl border border-slate-800 p-2 text-slate-400 hover:bg-white/5 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {project.imageUrl && (
          <div className="mt-5 overflow-hidden rounded-2xl border border-slate-800">
            <img
              src={apiUrl(project.imageUrl)}
              alt={project.title}
              className="max-h-72 w-full object-cover"
            />
          </div>
        )}

        <div className="mt-5 space-y-5 text-sm leading-relaxed text-slate-300">
          <div>
            <h4 className="font-mono text-xs uppercase tracking-wider text-[#00E5FF]">Overview</h4>
            <p className="mt-1.5">{project.description}</p>
          </div>

          {project.problemStatement && (
            <div className="rounded-2xl border border-slate-800 bg-[#050816]/70 p-4">
              <h4 className="font-mono text-xs uppercase tracking-wider text-[#8B5CF6]">
                Problem Statement
              </h4>
              <p className="mt-1.5">{project.problemStatement}</p>
            </div>
          )}

          {project.solution && (
            <div className="rounded-2xl border border-slate-800 bg-[#050816]/70 p-4">
              <h4 className="font-mono text-xs uppercase tracking-wider text-[#22C55E]">
                Engineered Solution
              </h4>
              <p className="mt-1.5">{project.solution}</p>
            </div>
          )}

          {project.features.length > 0 && (
            <div>
              <h4 className="mb-2 font-mono text-xs uppercase tracking-wider text-[#00E5FF]">
                Key Features &amp; Contributions
              </h4>
              <ul className="space-y-2">
                {project.features.map((feat, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#22C55E]" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <h4 className="mb-2 font-mono text-xs uppercase tracking-wider text-slate-400">
              Technologies Used
            </h4>
            <div className="flex flex-wrap gap-2">
              {project.technologies.map((tech) => (
                <span
                  key={tech}
                  className="rounded-lg border border-slate-700/80 bg-[#0B1220] px-2.5 py-1 font-mono text-xs text-slate-200"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>

          {project.screenshots.length > 0 && (
            <div>
              <h4 className="mb-2 font-mono text-xs uppercase tracking-wider text-slate-400">
                Additional Screenshots
              </h4>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {project.screenshots.map((shot, i) => (
                  <img
                    key={i}
                    src={apiUrl(shot)}
                    alt={`${project.title} screenshot ${i + 1}`}
                    className="rounded-xl border border-slate-800 object-cover"
                    loading="lazy"
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {(project.githubUrl || project.liveUrl) && (
          <div className="mt-6 flex flex-wrap gap-3 border-t border-slate-800 pt-5">
            {project.githubUrl && (
              <a
                href={project.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#050816] px-4 py-2.5 text-xs font-semibold text-white hover:border-[#00E5FF]"
              >
                <Github className="h-4 w-4 text-[#00E5FF]" />
                <span>View Repository</span>
              </a>
            )}
            {project.liveUrl && (
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#00E5FF] to-[#2563EB] px-4 py-2.5 text-xs font-semibold text-[#050816]"
              >
                <ExternalLink className="h-4 w-4" />
                <span>Live Demonstration</span>
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function ProjectsSection({
  selectedProject,
  onSelectProject,
}: {
  selectedProject: Project | null;
  onSelectProject: (p: Project | null) => void;
}) {
  const { data } = usePortfolio();
  const [activeCategory, setActiveCategory] = useState('All');

  const projects = data?.projects || [];

  const categories = useMemo(() => {
    const dynamicCats = projects.map((p) => p.category);
    return Array.from(new Set([...BASE_CATEGORIES, ...dynamicCats]));
  }, [projects]);

  const filtered = useMemo(() => {
    if (activeCategory === 'All') return projects;
    return projects.filter((p) => p.category === activeCategory);
  }, [projects, activeCategory]);

  return (
    <section id="projects" className="relative py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-8 space-y-2">
          <div className="font-mono text-xs tracking-[0.22em] text-[#00E5FF]">
            03 // DIGITAL PROJECT LABORATORY
          </div>
          <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            FEATURED ENGINEERING PROJECTS
          </h2>
          <p className="max-w-2xl text-sm text-slate-400">
            Click any laboratory module to inspect problem statements, architecture, features, and
            implementation details.
          </p>
        </div>

        {/* Category Filters */}
        <div className="mb-8 flex flex-wrap gap-2">
          {categories.map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`rounded-xl border px-3.5 py-2 font-mono text-xs transition-all ${
                  active
                    ? 'border-[#00E5FF] bg-[#00E5FF]/15 text-[#00E5FF] shadow-glow-cyan'
                    : 'border-slate-800 bg-[#0B1220]/70 text-slate-300 hover:border-slate-600'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {filtered.length === 0 ? (
          <div className="glass-panel rounded-2xl p-10 text-center text-sm text-slate-400">
            No published projects in the &ldquo;{activeCategory}&rdquo; category yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((project, idx) => (
              <motion.article
                key={project.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                whileHover={{ y: -6 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ delay: idx * 0.05 }}
                onClick={() => onSelectProject(project)}
                className="glass-panel glass-panel-hover group flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl p-6"
              >
                <div>
                  {/* Cover image or stylized circuit blueprint */}
                  {project.imageUrl ? (
                    <div className="mb-4 overflow-hidden rounded-xl border border-slate-800">
                      <img
                        src={apiUrl(project.imageUrl)}
                        alt={project.title}
                        className="h-40 w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        loading="lazy"
                      />
                    </div>
                  ) : (
                    <div className="mb-4 flex h-28 items-center justify-between rounded-xl border border-slate-800/90 bg-[#050816]/85 px-4">
                      <div>
                        <div className="font-mono text-[10px] tracking-widest text-[#00E5FF]">
                          PROJECT {String(idx + 1).padStart(2, '0')}
                        </div>
                        <div className="mt-1 font-mono text-xs text-slate-400">
                          {project.category}
                        </div>
                      </div>
                      <Layers className="h-8 w-8 text-[#8B5CF6]/70 group-hover:text-[#00E5FF] transition-colors" />
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full border border-[#8B5CF6]/35 bg-[#8B5CF6]/10 px-2.5 py-0.5 font-mono text-[10px] text-[#8B5CF6]">
                      {project.category}
                    </span>
                    <span className="font-mono text-[10px] text-[#22C55E]">{project.status}</span>
                  </div>

                  <h3 className="mt-3 font-display text-xl font-semibold text-white group-hover:text-[#00E5FF] transition-colors">
                    {project.title}
                  </h3>

                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-300">
                    {project.description}
                  </p>
                </div>

                <div className="mt-5 space-y-4">
                  <div className="flex flex-wrap gap-1.5">
                    {project.technologies.slice(0, 4).map((tech) => (
                      <span
                        key={tech}
                        className="rounded-md border border-slate-800 bg-[#050816] px-2 py-0.5 font-mono text-[11px] text-slate-300"
                      >
                        {tech}
                      </span>
                    ))}
                    {project.technologies.length > 4 && (
                      <span className="rounded-md border border-slate-800 bg-[#050816] px-2 py-0.5 font-mono text-[11px] text-slate-400">
                        +{project.technologies.length - 4}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-800/80 pt-3">
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#00E5FF]">
                      <Maximize2 className="h-3.5 w-3.5" />
                      <span>INSPECT BLUEPRINT</span>
                    </span>
                    <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                      {project.githubUrl && (
                        <a
                          href={project.githubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${project.title} GitHub`}
                          className="rounded-lg border border-slate-800 p-1.5 text-slate-300 hover:border-[#00E5FF] hover:text-[#00E5FF]"
                        >
                          <Github className="h-3.5 w-3.5" />
                        </a>
                      )}
                      {project.liveUrl && (
                        <a
                          href={project.liveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${project.title} Live Demo`}
                          className="rounded-lg border border-slate-800 p-1.5 text-slate-300 hover:border-[#00E5FF] hover:text-[#00E5FF]"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </div>

      <ProjectDetailModal project={selectedProject} onClose={() => onSelectProject(null)} />
    </section>
  );
}
