import { useRef, useState } from 'react';
import { Terminal as TerminalIcon, CornerDownLeft, Trash2 } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { apiUrl } from '../../services/api';

interface TerminalLine {
  id: number;
  kind: 'input' | 'output' | 'accent' | 'error';
  text: string;
}

const SUGGESTED_COMMANDS = [
  'help',
  'about',
  'skills',
  'projects',
  'experience',
  'education',
  'certificates',
  'contact',
  'resume',
  'github',
  'linkedin',
  'clear',
];

export function TerminalSection() {
  const { data } = usePortfolio();
  const enabled = data?.appearance?.enableTerminal ?? true;
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState(-1);
  const [lines, setLines] = useState<TerminalLine[]>([
    {
      id: 1,
      kind: 'accent',
      text: "NEURAL NEXUS DIGITAL TERMINAL v2.0 — Type 'help' or tap a command below.",
    },
  ]);

  const bodyRef = useRef<HTMLDivElement | null>(null);

  if (!enabled) return null;

  const appendLines = (newLines: Omit<TerminalLine, 'id'>[]) => {
    setLines((prev) => {
      let nextId = (prev[prev.length - 1]?.id ?? 0) + 1;
      return [...prev, ...newLines.map((l) => ({ ...l, id: nextId++ }))];
    });
    setTimeout(() => {
      if (bodyRef.current) {
        bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
      }
    }, 20);
  };

  const runCommand = (rawCmd: string) => {
    const cmd = rawCmd.trim().toLowerCase();
    if (!cmd) return;

    setHistory((prev) => [cmd, ...prev.slice(0, 30)]);
    setHistoryIdx(-1);

    if (cmd === 'clear') {
      setLines([
        {
          id: Date.now(),
          kind: 'accent',
          text: "Terminal buffer cleared. Type 'help' for available commands.",
        },
      ]);
      setInput('');
      return;
    }

    const out: Omit<TerminalLine, 'id'>[] = [{ kind: 'input', text: `visitor@neural-nexus:~$ ${cmd}` }];
    const profile = data?.profile;

    switch (cmd) {
      case 'help':
        out.push({
          kind: 'accent',
          text: 'Available controlled commands:',
        });
        out.push({
          kind: 'output',
          text: '  about         Show personal identity & background',
        });
        out.push({
          kind: 'output',
          text: '  skills        List technical skill categories',
        });
        out.push({
          kind: 'output',
          text: '  projects      List published projects',
        });
        out.push({
          kind: 'output',
          text: '  experience    Show internship & professional experience',
        });
        out.push({
          kind: 'output',
          text: '  education     Show academic credentials & CGPA',
        });
        out.push({
          kind: 'output',
          text: '  certificates  List published certificates',
        });
        out.push({
          kind: 'output',
          text: '  contact       Display email, phone, and location',
        });
        out.push({
          kind: 'output',
          text: '  resume        Download/view latest published resume',
        });
        out.push({
          kind: 'output',
          text: '  github        Show GitHub link & open profile',
        });
        out.push({
          kind: 'output',
          text: '  linkedin      Show LinkedIn link & open profile',
        });
        out.push({
          kind: 'output',
          text: '  clear         Clear terminal output',
        });
        break;

      case 'about':
        out.push({ kind: 'accent', text: 'Loading professional identity...' });
        out.push({ kind: 'output', text: `Name:       ${profile?.name || 'Manojkumar G M'}` });
        out.push({
          kind: 'output',
          text: `Role:       ${profile?.professionalTitle || 'Aspiring Machine Learning Engineer | Software Developer'}`,
        });
        out.push({ kind: 'output', text: 'Department: Information Technology' });
        out.push({
          kind: 'output',
          text: `Location:   ${profile?.location || 'Erode, Tamil Nadu, India'}`,
        });
        out.push({
          kind: 'output',
          text: `Status:     ${profile?.availabilityText || 'SYSTEM ONLINE'}`,
        });
        break;

      case 'skills': {
        out.push({ kind: 'accent', text: 'Querying Skill Matrix...' });
        const byCat = new Map<string, string[]>();
        for (const s of data?.skills || []) {
          const arr = byCat.get(s.category) || [];
          arr.push(s.skillName);
          byCat.set(s.category, arr);
        }
        for (const [cat, items] of byCat.entries()) {
          out.push({ kind: 'output', text: `[${cat}] -> ${items.join(', ')}` });
        }
        break;
      }

      case 'projects': {
        out.push({ kind: 'accent', text: 'Fetching Digital Project Laboratory records...' });
        for (const [i, p] of (data?.projects || []).entries()) {
          out.push({
            kind: 'output',
            text: `0${i + 1}. ${p.title} (${p.category}) — ${p.technologies.join(', ')}`,
          });
        }
        break;
      }

      case 'experience': {
        out.push({ kind: 'accent', text: 'Loading Experience & Internships...' });
        for (const exp of data?.internships || []) {
          out.push({
            kind: 'output',
            text: `• ${exp.designation}${exp.organization ? ` @ ${exp.organization}` : ''} (${exp.duration})`,
          });
          out.push({ kind: 'output', text: `  ${exp.description}` });
        }
        break;
      }

      case 'education': {
        out.push({ kind: 'accent', text: 'Loading Academic Timeline...' });
        for (const edu of data?.education || []) {
          const metric = edu.cgpa
            ? `CGPA: ${edu.cgpa}`
            : edu.percentage
            ? `${edu.percentage} (${edu.score || ''})`
            : '';
          out.push({
            kind: 'output',
            text: `• ${edu.degree} — ${edu.institution} ${metric ? `[${metric}]` : ''}`,
          });
        }
        break;
      }

      case 'certificates': {
        const certs = data?.certificates || [];
        if (certs.length === 0) {
          out.push({
            kind: 'output',
            text: 'No published certificates in vault yet. Check #certifications later!',
          });
        } else {
          out.push({ kind: 'accent', text: `Published Certificates (${certs.length}):` });
          for (const c of certs) {
            out.push({
              kind: 'output',
              text: `• ${c.title} — ${c.organization}${c.issueDate ? ` (${c.issueDate})` : ''}`,
            });
          }
        }
        break;
      }

      case 'contact':
        out.push({ kind: 'accent', text: 'Communication Endpoints:' });
        out.push({ kind: 'output', text: `Email:    ${profile?.email || 'manocr39@gmail.com'}` });
        out.push({ kind: 'output', text: `Phone:    ${profile?.phone || '+91 6381240197'}` });
        out.push({
          kind: 'output',
          text: `Location: ${profile?.location || 'Erode, Tamil Nadu, India'}`,
        });
        break;

      case 'resume':
        if (data?.latestResume) {
          out.push({
            kind: 'accent',
            text: `Resume ${data.latestResume.version}: ${data.latestResume.originalFilename}`,
          });
          out.push({
            kind: 'output',
            text: 'Opening resume viewer in new tab...',
          });
          window.open(apiUrl(data.latestResume.viewUrl), '_blank', 'noopener');
        } else {
          out.push({ kind: 'error', text: 'No published resume found.' });
        }
        break;

      case 'github': {
        const gh =
          data?.socialLinks.find((l) => l.platform.toLowerCase().includes('github'))?.url ||
          'https://github.com/manoj1234837-jpg';
        out.push({ kind: 'accent', text: `GitHub: ${gh}` });
        window.open(gh, '_blank', 'noopener');
        break;
      }

      case 'linkedin': {
        const li =
          data?.socialLinks.find((l) => l.platform.toLowerCase().includes('linkedin'))?.url ||
          'https://www.linkedin.com/in/manojkumar-g-m-91648b353/';
        out.push({ kind: 'accent', text: `LinkedIn: ${li}` });
        window.open(li, '_blank', 'noopener');
        break;
      }

      default:
        out.push({
          kind: 'error',
          text: `Command not recognized: "${cmd}". Only whitelisted read-only commands are enabled. Type "help".`,
        });
    }

    appendLines(out);
    setInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length > 0) {
        const nextIdx = Math.min(history.length - 1, historyIdx + 1);
        setHistoryIdx(nextIdx);
        setInput(history[nextIdx]);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIdx > 0) {
        const nextIdx = historyIdx - 1;
        setHistoryIdx(nextIdx);
        setInput(history[nextIdx]);
      } else {
        setHistoryIdx(-1);
        setInput('');
      }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const val = input.trim().toLowerCase();
      if (!val) return;
      const match = SUGGESTED_COMMANDS.find((c) => c.startsWith(val));
      if (match) setInput(match);
    }
  };

  return (
    <section id="terminal" className="relative py-20 sm:py-24">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="mb-8 space-y-2 text-center">
          <div className="font-mono text-xs tracking-[0.22em] text-[#00E5FF]">
            09 // INTERACTIVE DEVELOPER CONSOLE
          </div>
          <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            MANOJ&apos;S DIGITAL TERMINAL
          </h2>
          <p className="text-sm text-slate-400">
            Explore portfolio telemetry using whitelisted commands or tap a quick command chip.
          </p>
        </div>

        <div className="glass-panel overflow-hidden rounded-3xl border border-[#00E5FF]/30 shadow-glow-cyan">
          {/* Terminal Titlebar */}
          <div className="flex items-center justify-between border-b border-slate-800 bg-[#050816]/90 px-4 py-3">
            <div className="flex items-center gap-2 font-mono text-xs text-slate-300">
              <TerminalIcon className="h-4 w-4 text-[#00E5FF]" />
              <span>manoj@neural-nexus-cli</span>
            </div>
            <button
              type="button"
              onClick={() => runCommand('clear')}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-800 px-2.5 py-1 font-mono text-[11px] text-slate-400 hover:border-slate-600 hover:text-white"
            >
              <Trash2 className="h-3 w-3" />
              <span>clear</span>
            </button>
          </div>

          {/* Output Area */}
          <div
            ref={bodyRef}
            className="h-80 overflow-y-auto bg-[#050816]/85 p-5 font-mono text-xs leading-relaxed sm:text-sm"
          >
            {lines.map((line) => (
              <div
                key={line.id}
                className={
                  line.kind === 'input'
                    ? 'mt-2 font-semibold text-[#8B5CF6]'
                    : line.kind === 'accent'
                    ? 'text-[#00E5FF]'
                    : line.kind === 'error'
                    ? 'text-red-400'
                    : 'text-slate-300'
                }
              >
                {line.text}
              </div>
            ))}
          </div>

          {/* Command Suggestions Bar */}
          <div className="flex flex-wrap gap-1.5 border-t border-slate-800/80 bg-[#0B1220]/90 px-4 py-2.5">
            {SUGGESTED_COMMANDS.map((cmd) => (
              <button
                key={cmd}
                type="button"
                onClick={() => runCommand(cmd)}
                className="rounded-lg border border-slate-700/80 bg-[#050816] px-2.5 py-1 font-mono text-[11px] text-slate-300 hover:border-[#00E5FF]/60 hover:text-[#00E5FF] transition-colors"
              >
                {cmd}
              </button>
            ))}
          </div>

          {/* Input Prompt */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runCommand(input);
            }}
            className="flex items-center gap-2 border-t border-slate-800 bg-[#050816] px-4 py-3"
          >
            <span className="font-mono text-xs font-semibold text-[#22C55E]">$&gt;</span>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type a command (e.g. about, projects, skills, help)..."
              aria-label="Terminal command input"
              className="w-full bg-transparent font-mono text-xs text-white placeholder-slate-500 focus:outline-none sm:text-sm"
            />
            <button
              type="submit"
              aria-label="Execute terminal command"
              className="inline-flex items-center gap-1 rounded-lg bg-[#00E5FF]/15 px-3 py-1.5 font-mono text-xs text-[#00E5FF] hover:bg-[#00E5FF]/25"
            >
              <span>RUN</span>
              <CornerDownLeft className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
