import { lazy, Suspense, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useParams, useNavigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { PortfolioProvider, usePortfolio } from './context/PortfolioContext';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './components/common/ToastContext';
import { BootScreen } from './components/common/BootScreen';
import { CircuitBackground } from './components/common/CircuitBackground';
import { Navbar } from './components/common/Navbar';
import { CommandPalette } from './components/common/CommandPalette';
import { HeroSection } from './components/hero/HeroSection';
import { AboutSection } from './components/sections/AboutSection';
import { ConnectionMapSection } from './components/sections/ConnectionMapSection';
import { SkillsSection } from './components/sections/SkillsSection';
import { ProjectsSection } from './components/sections/ProjectsSection';
import { ExperienceSection } from './components/sections/ExperienceSection';
import { CertificatesSection } from './components/sections/CertificatesSection';
import { EducationSection } from './components/sections/EducationSection';
import { AchievementsSection } from './components/sections/AchievementsSection';
import { ResumeSection } from './components/sections/ResumeSection';
import { TerminalSection } from './components/sections/TerminalSection';
import { ContactSection } from './components/sections/ContactSection';
import { Footer } from './components/sections/Footer';
import type { Project } from './types/portfolio';
import { Loader2 } from 'lucide-react';

// Code-split admin dashboard & login routes
const AdminLoginPage = lazy(() =>
  import('./components/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);
const AdminLayout = lazy(() =>
  import('./components/admin/AdminLayout').then((m) => ({ default: m.AdminLayout }))
);

function PublicPortfolioPage() {
  const { data, loading, error } = usePortfolio();
  const { slug } = useParams();
  const navigate = useNavigate();

  const [bootDone, setBootDone] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('nn_boot_seen') === '1';
    } catch {
      return false;
    }
  });
  const [commandOpen, setCommandOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  useEffect(() => {
    if (slug && data?.projects) {
      const found = data.projects.find((p) => p.slug === slug || String(p.id) === slug);
      if (found) setSelectedProject(found);
    }
  }, [slug, data?.projects]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const finishBoot = () => {
    try {
      sessionStorage.setItem('nn_boot_seen', '1');
    } catch {
      // ignore storage failure
    }
    setBootDone(true);
  };

  const showBoot = !bootDone && (data?.appearance?.enableBootScreen ?? true);

  const handleCloseProject = () => {
    setSelectedProject(null);
    if (slug) navigate('/', { replace: true });
  };

  return (
    <div className="relative min-h-screen bg-[#050816] text-[#F1F5F9]">
      <AnimatePresence>
        {showBoot && <BootScreen key="boot" onComplete={finishBoot} />}
      </AnimatePresence>

      <CircuitBackground enabled={data?.appearance?.enableParticles ?? true} />

      <div className="relative z-10">
        <Navbar onOpenCommand={() => setCommandOpen(true)} />

        {error && !loading && (
          <div className="mx-auto mt-20 max-w-3xl px-4">
            <div className="rounded-2xl border border-red-500/40 bg-red-500/10 p-4 text-center font-mono text-xs text-red-200">
              Backend connection notice: {error}
            </div>
          </div>
        )}

        <main>
          <HeroSection />
          <AboutSection />
          <ConnectionMapSection />
          <SkillsSection />
          <ProjectsSection
            selectedProject={selectedProject}
            onSelectProject={(p) => {
              if (!p) handleCloseProject();
              else setSelectedProject(p);
            }}
          />
          <ExperienceSection />
          <CertificatesSection />
          <EducationSection />
          <AchievementsSection />
          <ResumeSection />
          <TerminalSection />
          <ContactSection />
        </main>

        <Footer />
      </div>

      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        onSelectProjectSlug={(projectSlug) => {
          const found = data?.projects.find((p) => p.slug === projectSlug);
          if (found) {
            setSelectedProject(found);
            document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' });
          }
        }}
      />
    </div>
  );
}

function RouteFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#050816] text-slate-300">
      <Loader2 className="h-6 w-6 animate-spin text-[#00E5FF]" />
    </div>
  );
}

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <PortfolioProvider>
          <BrowserRouter>
            <Suspense fallback={<RouteFallback />}>
              <Routes>
                <Route path="/" element={<PublicPortfolioPage />} />
                <Route path="/projects/:slug" element={<PublicPortfolioPage />} />
                <Route path="/admin/login" element={<AdminLoginPage />} />
                <Route path="/admin/*" element={<AdminLayout />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </PortfolioProvider>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
