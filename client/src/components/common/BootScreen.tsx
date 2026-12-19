import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Cpu } from 'lucide-react';
import { GMLogo } from './GMLogo';

const BOOT_MESSAGES = [
  '[INITIALIZING NEURAL NEXUS...]',
  '[CONNECTING DIGITAL INTERFACE...]',
  '[LOADING PROFESSIONAL PROFILE...]',
  '[INITIALIZING PROJECT DATABASE...]',
  '[ACCESS GRANTED – WELCOME TO MY DIGITAL WORLD.]',
];

export function BootScreen({
  onComplete,
}: {
  onComplete: () => void;
}) {
  const [progress, setProgress] = useState(0);
  const [visibleLines, setVisibleLines] = useState(1);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setProgress(100);
      setVisibleLines(BOOT_MESSAGES.length);
      const t = setTimeout(onComplete, 350);
      return () => clearTimeout(t);
    }

    const totalDuration = 1850;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const pct = Math.min(100, Math.round((elapsed / totalDuration) * 100));
      setProgress(pct);
      const lineCount = Math.min(
        BOOT_MESSAGES.length,
        Math.max(1, Math.ceil((pct / 100) * BOOT_MESSAGES.length))
      );
      setVisibleLines(lineCount);

      if (pct < 100) {
        rafId = requestAnimationFrame(tick);
      } else {
        setTimeout(onComplete, 260);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [onComplete]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.4 } }}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#050816] px-6 text-[#F1F5F9]"
      aria-label="Initializing Neural Nexus"
    >
        {/* Circuit radial ambient glow */}
        <div
          className="pointer-events-none absolute h-96 w-96 rounded-full opacity-25 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(0,229,255,0.45) 0%, rgba(139,92,246,0.25) 55%, transparent 75%)',
          }}
        />

        <div className="relative z-10 flex w-full max-w-lg flex-col items-center">
          {/* Processor & Glowing GM Logo */}
          <div className="relative mb-6 flex items-center justify-center">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
              className="absolute -inset-4 rounded-2xl border border-dashed border-[#00E5FF]/40"
            />
            <motion.div
              animate={{ rotate: -360 }}
              transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
              className="absolute -inset-7 rounded-full border border-[#8B5CF6]/25"
            />
            <GMLogo size={72} />
          </div>

          <div className="mb-4 flex items-center gap-2 font-mono text-xs tracking-[0.22em] text-[#00E5FF]">
            <Cpu className="h-3.5 w-3.5 animate-pulse" />
            <span>NEURAL NEXUS OS // BOOT SEQUENCE</span>
          </div>

          {/* Progress Bar + Percentage */}
          <div className="mb-2 flex w-full items-center justify-between font-mono text-xs text-slate-400">
            <span>SYSTEM KERNEL</span>
            <span className="text-[#00E5FF] font-semibold">{progress}%</span>
          </div>
          <div className="mb-6 h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
            <div
              className="h-full rounded-full transition-all duration-75"
              style={{
                width: `${progress}%`,
                background: 'linear-gradient(90deg, #00E5FF, #2563EB, #8B5CF6)',
              }}
            />
          </div>

          {/* Terminal sequence */}
          <div className="w-full rounded-xl border border-slate-800 bg-[#0B1220]/90 p-4 font-mono text-xs leading-relaxed shadow-glass">
            {BOOT_MESSAGES.slice(0, visibleLines).map((msg, i) => {
              const isFinal = i === BOOT_MESSAGES.length - 1;
              return (
                <div
                  key={msg}
                  className={
                    isFinal
                      ? 'text-[#22C55E] font-medium'
                      : 'text-slate-300'
                  }
                >
                  <span className="mr-2 text-[#00E5FF]">&gt;</span>
                  {msg}
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onComplete}
            className="mt-5 font-mono text-xs text-slate-400 underline-offset-4 hover:text-[#00E5FF] hover:underline"
          >
            SKIP INITIALIZATION →
          </button>
        </div>
      </motion.div>
  );
}
