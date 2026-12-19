import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Command, Menu, X, ShieldCheck, Send } from 'lucide-react';
import { GMLogo } from './GMLogo';

export const NAV_ITEMS = [
  { id: 'home', label: 'HOME' },
  { id: 'about', label: 'ABOUT' },
  { id: 'skills', label: 'SKILLS' },
  { id: 'projects', label: 'PROJECTS' },
  { id: 'experience', label: 'EXPERIENCE' },
  { id: 'certifications', label: 'CERTIFICATIONS' },
  { id: 'education', label: 'EDUCATION' },
  { id: 'achievements', label: 'ACHIEVEMENTS' },
  { id: 'contact', label: 'CONTACT' },
];

export function Navbar({ onOpenCommand }: { onOpenCommand: () => void }) {
  const [scrolled, setScrolled] = useState(false);
  const [activeId, setActiveId] = useState('home');
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const sections = NAV_ITEMS.map((item) => document.getElementById(item.id)).filter(
      (el): el is HTMLElement => Boolean(el)
    );
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: '-30% 0px -55% 0px', threshold: [0.1, 0.35, 0.6] }
    );

    sections.forEach((sec) => observer.observe(sec));
    return () => observer.disconnect();
  }, []);

  const scrollTo = (id: string) => {
    setMobileOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'border-b border-slate-800/80 bg-[#050816]/85 backdrop-blur-xl shadow-glass'
          : 'bg-transparent'
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        {/* Brand Logo */}
        <a
          href="#home"
          onClick={(e) => {
            e.preventDefault();
            scrollTo('home');
          }}
          className="group flex items-center gap-2.5"
        >
          <GMLogo size={36} />
          <div className="flex flex-col">
            <span className="font-mono text-sm font-bold tracking-wider text-white group-hover:text-[#00E5FF] transition-colors">
              GM<span className="text-[#00E5FF]">://</span>
            </span>
            <span className="hidden text-[10px] font-mono tracking-widest text-slate-400 sm:block">
              NEURAL NEXUS
            </span>
          </div>
        </a>

        {/* Desktop Nav */}
        <nav aria-label="Main navigation" className="hidden xl:flex items-center gap-1">
          {NAV_ITEMS.map((item) => {
            const active = activeId === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  scrollTo(item.id);
                }}
                className={`relative rounded-lg px-2.5 py-1.5 font-mono text-[11px] font-medium tracking-wider transition-colors ${
                  active ? 'text-[#00E5FF]' : 'text-slate-300 hover:text-white'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    className="absolute inset-x-2 -bottom-0.5 h-0.5 rounded-full"
                    style={{
                      background: 'linear-gradient(90deg, #00E5FF, #8B5CF6)',
                      boxShadow: '0 0 8px rgba(0,229,255,0.65)',
                    }}
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenCommand}
            title="Open Command Palette (Ctrl+K)"
            className="flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#0B1220]/80 px-2.5 py-1.5 font-mono text-xs text-slate-300 hover:border-[#00E5FF]/50 hover:text-[#00E5FF] transition-colors"
          >
            <Command className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">CTRL+K</span>
          </button>

          <button
            type="button"
            onClick={() => scrollTo('contact')}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#00E5FF] to-[#2563EB] px-3.5 py-1.5 text-xs font-semibold text-[#050816] hover:brightness-110 transition-all shadow-glow-cyan"
          >
            <Send className="h-3.5 w-3.5" />
            <span>CONNECT</span>
          </button>

          <Link
            to="/admin"
            title="Owner Admin Command Center"
            aria-label="Admin Dashboard"
            className="rounded-xl border border-slate-800 bg-[#0B1220]/70 p-2 text-slate-400 hover:border-[#8B5CF6]/50 hover:text-[#8B5CF6] transition-colors"
          >
            <ShieldCheck className="h-4 w-4" />
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="rounded-xl border border-slate-800 bg-[#0B1220]/80 p-2 text-slate-200 xl:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-800 bg-[#050816]/95 px-4 py-4 backdrop-blur-xl xl:hidden">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  scrollTo(item.id);
                }}
                className={`rounded-xl border px-3 py-2.5 font-mono text-xs transition-colors ${
                  activeId === item.id
                    ? 'border-[#00E5FF]/50 bg-[#00E5FF]/10 text-[#00E5FF]'
                    : 'border-slate-800 bg-[#0B1220]/70 text-slate-300'
                }`}
              >
                {item.label}
              </a>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
