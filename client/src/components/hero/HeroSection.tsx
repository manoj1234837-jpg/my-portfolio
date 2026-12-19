import { motion } from 'framer-motion';
import { ArrowDown, ArrowUpRight, Download, MessageSquare, Sparkles } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { apiUrl } from '../../services/api';
import { NeuralCore3D } from './NeuralCore3D';
import { HeroTerminal } from './HeroTerminal';

export function HeroSection() {
  const { data } = usePortfolio();
  const profile = data?.profile;
  const projectsCount = data?.projects.length ?? 5;
  const certsCount = data?.certificates.length ?? 0;
  const enable3D = data?.appearance?.enable3DCore ?? true;

  const statusColor =
    profile?.availabilityStatus === 'available'
      ? 'bg-[#22C55E] shadow-[0_0_12px_#22C55E]'
      : profile?.availabilityStatus === 'busy'
      ? 'bg-amber-400 shadow-[0_0_12px_#FBBF24]'
      : 'bg-slate-400';

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section
      id="home"
      className="relative flex min-h-screen flex-col justify-center pt-24 pb-12 sm:pt-28"
    >
      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12">
        {/* Left Identity Panel */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65 }}
          className="lg:col-span-7 space-y-6"
        >
          {/* Live Availability Indicator */}
          <div className="inline-flex items-center gap-2.5 rounded-full border border-slate-700/80 bg-[#0B1220]/90 px-4 py-1.5 backdrop-blur-md">
            <span className={`h-2.5 w-2.5 rounded-full ${statusColor}`} />
            <span className="font-mono text-[11px] tracking-wider text-slate-200">
              {profile?.availabilityText || 'SYSTEM ONLINE • AVAILABLE FOR OPPORTUNITIES'}
            </span>
          </div>

          <div className="grid grid-cols-1 items-center gap-5 sm:grid-cols-[minmax(0,1fr)_170px] lg:grid-cols-[minmax(0,1fr)_195px] lg:gap-6">
            <div className="min-w-0 space-y-3">
              <p className="font-mono text-xs uppercase tracking-[0.25em] text-[#00E5FF]">
                NEURAL NEXUS // PERSONAL DIGITAL COMMAND CENTER
              </p>
              <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
                <span className="text-gradient-nexus">
                  {profile?.name || 'MANOJKUMAR G M'}
                </span>
              </h1>
              <p className="font-display text-lg font-medium text-[#8B5CF6] sm:text-xl">
                {profile?.professionalTitle ||
                  'Aspiring Machine Learning Engineer | Software Developer'}
              </p>
              <p className="inline-flex items-center gap-2 font-mono text-sm text-[#00E5FF]/90">
                <Sparkles className="h-4 w-4 shrink-0" />
                <span>
                  “{profile?.mainTagline || 'Transforming Ideas into Intelligent Digital Experiences.'}”
                </span>
              </p>
            </div>
            <motion.div
              whileHover={{ y: -5, rotateY: 3, scale: 1.02 }}
              transition={{ type: 'spring', stiffness: 220, damping: 18 }}
              className="relative mx-auto flex h-[205px] w-[160px] items-center justify-center sm:h-[230px] sm:w-[170px] lg:h-[255px] lg:w-[195px]"
            >
              <div
                aria-hidden="true"
                className="hero-portrait-orbit absolute h-[190px] w-[190px] rounded-full border border-dashed border-[#00E5FF]/45 sm:h-[210px] sm:w-[210px] lg:h-[235px] lg:w-[235px]"
              />
              <div className="relative z-10 h-[196px] w-[150px] overflow-hidden rounded-[1.8rem] border border-[#00E5FF]/65 bg-[#0B1220] shadow-[0_0_34px_rgba(0,229,255,0.25),0_18px_44px_rgba(2,6,23,0.55)] sm:h-[220px] sm:w-[156px] lg:h-[245px] lg:w-[178px]">
                <img
                  src="/Manoj_professional_photo.png"
                  alt="Portrait of Manojkumar G M"
                  className="h-full w-full object-cover object-[50%_24%]"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050816]/90 via-transparent to-[#050816]/10" />
                <div className="hero-portrait-scan pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-transparent via-[#00E5FF]/30 to-transparent" />
                <div className="pointer-events-none absolute inset-1.5 rounded-[1.35rem] border border-white/20" />
                <div className="absolute inset-x-0 bottom-0 px-3 pb-3">
                  <p className="font-mono text-[8px] tracking-[0.18em] text-[#00E5FF]">IDENTITY VERIFIED</p>
                  <p className="mt-1 font-mono text-[8px] tracking-wider text-white">GM // DIGITAL PROFILE</p>
                </div>
              </div>
              <span className="absolute right-0 top-5 z-20 rounded-lg border border-[#8B5CF6]/40 bg-[#0B1220]/95 px-2 py-1 font-mono text-[8px] tracking-wider text-[#C4B5FD] shadow-lg">
                ✦ ACTIVE
              </span>
            </motion.div>
          </div>

          <p className="max-w-2xl text-base leading-relaxed text-slate-300">
            I am an Information Technology undergraduate passionate about programming, machine
            learning, intelligent applications, and modern software development. I enjoy exploring
            emerging technologies and transforming practical ideas into meaningful digital solutions.
          </p>

          {/* Telemetry Stats Strip */}
          <div className="grid max-w-lg grid-cols-3 gap-3">
            <div className="glass-panel rounded-xl px-4 py-3">
              <div className="font-mono text-2xl font-bold text-[#00E5FF]">
                {String(projectsCount).padStart(2, '0')}
              </div>
              <div className="text-xs text-slate-400">Projects Built</div>
            </div>
            <div className="glass-panel rounded-xl px-4 py-3">
              <div className="font-mono text-2xl font-bold text-[#8B5CF6]">15</div>
              <div className="text-xs text-slate-400">Internship Days</div>
            </div>
            <div className="glass-panel rounded-xl px-4 py-3">
              <div className="font-mono text-2xl font-bold text-[#22C55E]">
                {certsCount > 0 ? String(certsCount).padStart(2, '0') : '7.7'}
              </div>
              <div className="text-xs text-slate-400">
                {certsCount > 0 ? 'Certificates' : 'Current CGPA'}
              </div>
            </div>
          </div>

          {/* Primary CTAs */}
          <div className="flex flex-wrap items-center gap-3.5 pt-1">
            <button
              type="button"
              onClick={() => scrollToSection('projects')}
              className="group inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#00E5FF] to-[#2563EB] px-5 py-3 text-sm font-semibold text-[#050816] shadow-glow-cyan transition-all hover:brightness-110"
            >
              <span>EXPLORE MY WORK</span>
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </button>

            {data?.latestResume ? (
              <a
                href={apiUrl(data.latestResume.downloadUrl)}
                className="inline-flex items-center gap-2 rounded-xl border border-[#00E5FF]/40 bg-[#0B1220]/85 px-5 py-3 text-sm font-semibold text-[#F1F5F9] hover:border-[#00E5FF] hover:bg-[#00E5FF]/10 transition-all"
              >
                <Download className="h-4 w-4 text-[#00E5FF]" />
                <span>DOWNLOAD MY RESUME</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={() => scrollToSection('resume')}
                className="inline-flex items-center gap-2 rounded-xl border border-[#00E5FF]/40 bg-[#0B1220]/85 px-5 py-3 text-sm font-semibold text-[#F1F5F9] hover:border-[#00E5FF] hover:bg-[#00E5FF]/10 transition-all"
              >
                <Download className="h-4 w-4 text-[#00E5FF]" />
                <span>VIEW RESUME</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => scrollToSection('contact')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 px-4 py-3 text-xs font-mono uppercase tracking-wider text-slate-300 hover:border-[#8B5CF6]/60 hover:text-white transition-colors"
            >
              <MessageSquare className="h-3.5 w-3.5 text-[#8B5CF6]" />
              <span>LET&apos;S CONNECT</span>
            </button>
          </div>
        </motion.div>

        {/* Right 3D holographic core & terminal */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.75, delay: 0.1 }}
          className="lg:col-span-5 space-y-4"
        >
          <div className="glass-panel relative overflow-hidden rounded-3xl border border-[#00E5FF]/20 p-4">
            <div className="flex items-center justify-between px-2 pt-1 font-mono text-[10px] tracking-widest text-slate-400">
              <span>NEURAL CORE // 3D PROCESSOR</span>
              <span className="text-[#22C55E]">● ACTIVE</span>
            </div>
            <NeuralCore3D enabled={enable3D} />
          </div>
          <HeroTerminal />
        </motion.div>
      </div>

      {/* Scroll Down Indicator */}
      <div className="mt-10 flex justify-center">
        <button
          type="button"
          onClick={() => scrollToSection('about')}
          aria-label="Scroll down to About section"
          className="group flex flex-col items-center gap-1.5 font-mono text-[11px] tracking-widest text-slate-400 hover:text-[#00E5FF] transition-colors"
        >
          <span>SCROLL TO EXPLORE</span>
          <ArrowDown className="h-4 w-4 animate-bounce text-[#00E5FF]" />
        </button>
      </div>
    </section>
  );
}
