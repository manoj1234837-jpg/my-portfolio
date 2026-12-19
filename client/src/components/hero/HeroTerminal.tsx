import { useEffect, useState } from 'react';
import { Terminal } from 'lucide-react';

const TELEMETRY_LINES = [
  '$ python train_stress_classifier.py --features workload,sleep',
  '[OK] Preprocessing complete • 92.4% validation readiness',
  '$ python tfidf_fake_news_nlp.py --corpus news_articles',
  '[OK] TF-IDF vectorizer initialized • Text classifier active',
  '$ java -jar EvalTechEngine.jar --watermark dynamic',
  '[OK] Secure sandbox + examination evaluator online',
];

const TECH_CHIPS = [
  'Python',
  'Java',
  'HTML',
  'CSS',
  'JavaScript',
  'SQL',
  'AI',
  'ML',
  'Git',
  'GitHub',
];

export function HeroTerminal() {
  const [lineIndex, setLineIndex] = useState(0);
  const [charCount, setCharCount] = useState(0);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setLineIndex(TELEMETRY_LINES.length - 1);
      setCharCount(TELEMETRY_LINES[TELEMETRY_LINES.length - 1].length);
      return;
    }

    const current = TELEMETRY_LINES[lineIndex];
    if (charCount < current.length) {
      const timer = setTimeout(() => setCharCount((c) => c + 1), 28);
      return () => clearTimeout(timer);
    }

    const pause = setTimeout(() => {
      setLineIndex((idx) => (idx + 1) % TELEMETRY_LINES.length);
      setCharCount(0);
    }, 1500);
    return () => clearTimeout(pause);
  }, [lineIndex, charCount]);

  const activeLine = TELEMETRY_LINES[lineIndex].slice(0, charCount);
  const prevLine =
    TELEMETRY_LINES[(lineIndex - 1 + TELEMETRY_LINES.length) % TELEMETRY_LINES.length];

  return (
    <div className="space-y-3">
      {/* Dynamic Terminal Window */}
      <div className="glass-panel rounded-2xl border border-slate-700/70 overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-800/90 bg-[#050816]/70 px-3.5 py-2">
          <div className="flex items-center gap-2 font-mono text-[11px] text-slate-300">
            <Terminal className="h-3.5 w-3.5 text-[#00E5FF]" />
            <span>neural_nexus@workspace:~</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-red-500/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#22C55E]/80" />
          </div>
        </div>
        <div className="p-3.5 font-mono text-xs leading-relaxed">
          <div className="truncate text-slate-400">{prevLine}</div>
          <div className="mt-1 flex items-center text-[#00E5FF]">
            <span className="truncate">{activeLine}</span>
            <span className="ml-0.5 inline-block h-3.5 w-1.5 animate-pulse bg-[#00E5FF]" />
          </div>
        </div>
      </div>

      {/* Floating Tech Symbols */}
      <div className="flex flex-wrap gap-1.5">
        {TECH_CHIPS.map((chip, idx) => (
          <span
            key={chip}
            className="rounded-lg border border-slate-700/70 bg-[#0B1220]/80 px-2.5 py-1 font-mono text-[11px] text-slate-300 hover:border-[#00E5FF]/50 hover:text-[#00E5FF] transition-colors"
            style={{
              animationDelay: `${idx * 120}ms`,
            }}
          >
            {chip}
          </span>
        ))}
      </div>
    </div>
  );
}
