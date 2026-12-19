import { useEffect, useMemo, useState } from 'react';
import {
  Search,
  X,
  ArrowRight,
  FolderGit2,
  Award,
  Cpu,
  Mail,
  Download,
  Terminal,
  ShieldCheck,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { usePortfolio } from '../../context/PortfolioContext';
import { NAV_ITEMS } from './Navbar';
import { apiUrl } from '../../services/api';
import { useToast } from './ToastContext';

interface CommandItem {
  id: string;
  group: string;
  label: string;
  subtitle?: string;
  icon: React.ReactNode;
  action: () => void;
}

export function CommandPalette({
  open,
  onClose,
  onSelectProjectSlug,
}: {
  open: boolean;
  onClose: () => void;
  onSelectProjectSlug: (slug: string) => void;
}) {
  const [query, setQuery] = useState('');
  const { data } = usePortfolio();
  const { addToast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (open) onClose();
      } else if (e.key === 'Escape' && open) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const items = useMemo<CommandItem[]>(() => {
    const list: CommandItem[] = [];

    for (const nav of NAV_ITEMS) {
      list.push({
        id: `nav-${nav.id}`,
        group: 'Sections',
        label: `Jump to ${nav.label}`,
        subtitle: `#${nav.id}`,
        icon: <ArrowRight className="h-4 w-4 text-[#00E5FF]" />,
        action: () => {
          document.getElementById(nav.id)?.scrollIntoView({ behavior: 'smooth' });
          onClose();
        },
      });
    }

    list.push({
      id: 'nav-terminal',
      group: 'Quick Actions',
      label: "Open Manoj's Digital Terminal",
      subtitle: 'Interactive CLI explorer',
      icon: <Terminal className="h-4 w-4 text-[#22C55E]" />,
      action: () => {
        document.getElementById('terminal')?.scrollIntoView({ behavior: 'smooth' });
        onClose();
      },
    });

    if (data?.profile?.email) {
      list.push({
        id: 'action-copy-email',
        group: 'Quick Actions',
        label: 'Copy Email Address',
        subtitle: data.profile.email,
        icon: <Mail className="h-4 w-4 text-[#00E5FF]" />,
        action: () => {
          navigator.clipboard?.writeText(data.profile!.email);
          addToast('success', `Copied ${data.profile!.email} to clipboard.`);
          onClose();
        },
      });
    }

    if (data?.latestResume) {
      list.push({
        id: 'action-resume',
        group: 'Quick Actions',
        label: 'Download Latest Resume (PDF)',
        subtitle: `${data.latestResume.version} • ${data.latestResume.originalFilename}`,
        icon: <Download className="h-4 w-4 text-[#8B5CF6]" />,
        action: () => {
          window.open(apiUrl(data.latestResume!.downloadUrl), '_blank', 'noopener');
          onClose();
        },
      });
    }

    list.push({
      id: 'action-admin',
      group: 'Quick Actions',
      label: 'Admin Command Center',
      subtitle: 'Owner sign-in & CMS dashboard',
      icon: <ShieldCheck className="h-4 w-4 text-[#8B5CF6]" />,
      action: () => {
        onClose();
        navigate('/admin');
      },
    });

    for (const p of data?.projects || []) {
      list.push({
        id: `proj-${p.id}`,
        group: 'Projects',
        label: p.title,
        subtitle: `${p.category} • ${p.technologies.slice(0, 3).join(', ')}`,
        icon: <FolderGit2 className="h-4 w-4 text-[#00E5FF]" />,
        action: () => {
          onClose();
          onSelectProjectSlug(p.slug);
        },
      });
    }

    for (const s of data?.skills || []) {
      list.push({
        id: `skill-${s.id}`,
        group: 'Skills',
        label: s.skillName,
        subtitle: s.category,
        icon: <Cpu className="h-4 w-4 text-[#8B5CF6]" />,
        action: () => {
          document.getElementById('skills')?.scrollIntoView({ behavior: 'smooth' });
          onClose();
        },
      });
    }

    for (const c of data?.certificates || []) {
      list.push({
        id: `cert-${c.id}`,
        group: 'Certificates',
        label: c.title,
        subtitle: `${c.organization} • ${c.category}`,
        icon: <Award className="h-4 w-4 text-[#22C55E]" />,
        action: () => {
          document.getElementById('certifications')?.scrollIntoView({ behavior: 'smooth' });
          onClose();
        },
      });
    }

    return list;
  }, [data, addToast, navigate, onClose, onSelectProjectSlug]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 14);
    return items
      .filter((it) => `${it.label} ${it.subtitle || ''} ${it.group}`.toLowerCase().includes(q))
      .slice(0, 16);
  }, [items, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-start justify-center bg-black/75 px-4 pt-20 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette Search"
      onClick={onClose}
    >
      <div
        className="glass-panel w-full max-w-2xl overflow-hidden rounded-2xl border border-[#00E5FF]/35 shadow-glow-cyan"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-slate-800 px-4 py-3.5">
          <Search className="h-4 w-4 text-[#00E5FF]" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search sections, projects, skills, certificates, or actions..."
            className="w-full bg-transparent text-sm text-white placeholder-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="rounded-lg p-1 text-slate-400 hover:bg-white/5 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="py-10 text-center font-mono text-xs text-slate-400">
              No matching portfolio modules found for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            filtered.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={item.action}
                className="flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left hover:bg-[#00E5FF]/10 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-[#050816]/80">
                    {item.icon}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-slate-100">{item.label}</div>
                    {item.subtitle && (
                      <div className="truncate font-mono text-[11px] text-slate-400">
                        {item.subtitle}
                      </div>
                    )}
                  </div>
                </div>
                <span className="shrink-0 rounded-md border border-slate-800 px-2 py-0.5 font-mono text-[10px] text-slate-400">
                  {item.group}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
