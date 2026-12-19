import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ArrowUp, Github, Linkedin, Mail } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { GMLogo } from '../common/GMLogo';

const FOOTER_LINKS = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'projects', label: 'Projects' },
  { id: 'skills', label: 'Skills' },
  { id: 'certifications', label: 'Certifications' },
  { id: 'contact', label: 'Contact' },
];

export function Footer() {
  const { data } = usePortfolio();
  const pulseRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !pulseRef.current) return;
    const tween = gsap.fromTo(
      pulseRef.current,
      { xPercent: -100 },
      { xPercent: 450, duration: 4.5, repeat: -1, ease: 'power1.inOut' }
    );
    return () => {
      tween.kill();
    };
  }, []);

  const profile = data?.profile;
  const email = profile?.email || 'manocr39@gmail.com';
  const linkedin =
    data?.socialLinks.find((l) => l.platform.toLowerCase().includes('linkedin'))?.url ||
    'https://www.linkedin.com/in/manojkumar-g-m-91648b353/';
  const github =
    data?.socialLinks.find((l) => l.platform.toLowerCase().includes('github'))?.url ||
    'https://github.com/manoj1234837-jpg';

  return (
    <footer className="relative overflow-hidden border-t border-slate-800/80 bg-[#050816]/95 pt-12 pb-8">
      {/* Subtle animated circuit accent line */}
      <div
        className="absolute inset-x-0 top-0 h-px opacity-75"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, #00E5FF 30%, #8B5CF6 70%, transparent 100%)',
        }}
      />
      <div
        ref={pulseRef}
        className="pointer-events-none absolute top-0 left-0 h-[2px] w-1/4 bg-gradient-to-r from-transparent via-[#00E5FF] to-transparent shadow-[0_0_12px_#00E5FF]"
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-center">
          <div className="flex items-start gap-3.5">
            <GMLogo size={42} />
            <div>
              <div className="font-display text-lg font-bold tracking-wide text-white">
                {profile?.name || 'MANOJKUMAR G M'}
              </div>
              <p className="text-sm text-slate-400">
                “{profile?.mainTagline || 'Transforming Ideas into Intelligent Digital Experiences.'}”
              </p>
              <p className="mt-1 font-mono text-[11px] text-[#00E5FF]/80">
                NEURAL NEXUS – WHERE CODE MEETS INTELLIGENCE.
              </p>
            </div>
          </div>

          <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {FOOTER_LINKS.map((link) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById(link.id)?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="text-slate-400 hover:text-[#00E5FF] transition-colors"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <a
              href={linkedin}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn"
              className="rounded-xl border border-slate-800 bg-[#0B1220] p-2.5 text-slate-300 hover:border-[#00E5FF] hover:text-[#00E5FF]"
            >
              <Linkedin className="h-4 w-4" />
            </a>
            <a
              href={github}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub"
              className="rounded-xl border border-slate-800 bg-[#0B1220] p-2.5 text-slate-300 hover:border-[#8B5CF6] hover:text-[#8B5CF6]"
            >
              <Github className="h-4 w-4" />
            </a>
            <a
              href={`mailto:${email}`}
              aria-label="Email"
              className="rounded-xl border border-slate-800 bg-[#0B1220] p-2.5 text-slate-300 hover:border-[#22C55E] hover:text-[#22C55E]"
            >
              <Mail className="h-4 w-4" />
            </a>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-slate-800/80 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>© 2026 Manojkumar G M. All Rights Reserved.</p>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-[#0B1220] px-3.5 py-2 font-mono text-xs text-slate-300 hover:border-[#00E5FF] hover:text-[#00E5FF] transition-colors"
          >
            <ArrowUp className="h-3.5 w-3.5" />
            <span>Back to Top</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
