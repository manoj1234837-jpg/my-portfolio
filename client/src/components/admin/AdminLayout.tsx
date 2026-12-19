import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Award,
  Briefcase,
  Cpu,
  ExternalLink,
  FileText,
  FolderGit2,
  Globe,
  GraduationCap,
  LayoutDashboard,
  Loader2,
  LogOut,
  Mail,
  Menu,
  Palette,
  Share2,
  Shield,
  Trophy,
  User,
  UserCircle,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { GMLogo } from '../common/GMLogo';
import { OverviewPanel } from './modules/OverviewPanel';
import { AboutPanel, ProfilePanel } from './modules/ProfileAboutPanels';
import { SkillsPanel } from './modules/SkillsPanel';
import { ProjectsPanel } from './modules/ProjectsPanel';
import { EducationPanel, InternshipsPanel } from './modules/InternshipsEducationPanels';
import { CertificatesPanel } from './modules/CertificatesPanel';
import { AchievementsPanel, ResumePanel } from './modules/AchievementsResumePanels';
import { MessagesPanel } from './modules/MessagesPanel';
import {
  AppearancePanel,
  SecurityPanel,
  SeoPanel,
  SocialLinksPanel,
} from './modules/SettingsAccountPanels';

const ADMIN_TABS = [
  { id: 'overview', label: '01. Dashboard Overview', icon: LayoutDashboard },
  { id: 'profile', label: '02. Personal Profile', icon: UserCircle },
  { id: 'about', label: '03. About & Journey', icon: User },
  { id: 'skills', label: '04. Skills Matrix', icon: Cpu },
  { id: 'projects', label: '05. Projects', icon: FolderGit2 },
  { id: 'internships', label: '06. Internships', icon: Briefcase },
  { id: 'education', label: '07. Education', icon: GraduationCap },
  { id: 'certificates', label: '08. Certificates', icon: Award },
  { id: 'achievements', label: '09. Achievements', icon: Trophy },
  { id: 'resume', label: '10. Resume PDF', icon: FileText },
  { id: 'messages', label: '11. Contact Messages', icon: Mail },
  { id: 'appearance', label: '12. Appearance', icon: Palette },
  { id: 'social', label: '13. Social Links', icon: Share2 },
  { id: 'seo', label: '14. SEO & Metadata', icon: Globe },
  { id: 'security', label: '15. Account & Security', icon: Shield },
] as const;

export function AdminLayout() {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      navigate('/admin/login', { replace: true });
    }
  }, [loading, user, navigate]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#050816] text-slate-300">
        <Loader2 className="h-6 w-6 animate-spin text-[#00E5FF]" />
      </div>
    );
  }

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login', { replace: true });
  };

  const renderPanel = () => {
    switch (activeTab) {
      case 'overview':
        return <OverviewPanel onNavigate={setActiveTab} />;
      case 'profile':
        return <ProfilePanel />;
      case 'about':
        return <AboutPanel />;
      case 'skills':
        return <SkillsPanel />;
      case 'projects':
        return <ProjectsPanel />;
      case 'internships':
        return <InternshipsPanel />;
      case 'education':
        return <EducationPanel />;
      case 'certificates':
        return <CertificatesPanel />;
      case 'achievements':
        return <AchievementsPanel />;
      case 'resume':
        return <ResumePanel />;
      case 'messages':
        return <MessagesPanel />;
      case 'appearance':
        return <AppearancePanel />;
      case 'social':
        return <SocialLinksPanel />;
      case 'seo':
        return <SeoPanel />;
      case 'security':
        return <SecurityPanel />;
      default:
        return <OverviewPanel onNavigate={setActiveTab} />;
    }
  };

  return (
    <div className="min-h-screen bg-[#050816] text-[#F1F5F9]">
      {/* Mobile Header */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-slate-800 bg-[#050816]/95 px-4 py-3 backdrop-blur-xl lg:hidden">
        <div className="flex items-center gap-2.5">
          <GMLogo size={30} />
          <span className="font-mono text-xs font-bold text-[#00E5FF]">ADMIN COMMAND CENTER</span>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen((v) => !v)}
          className="rounded-lg border border-slate-700 p-2 text-slate-200"
          aria-label="Toggle admin navigation"
        >
          {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-50 w-72 shrink-0 border-r border-slate-800/90 bg-[#0B1220]/95 backdrop-blur-xl transition-transform lg:static lg:translate-x-0 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="flex h-full flex-col justify-between p-4">
            <div className="space-y-4 overflow-y-auto">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div className="flex items-center gap-2.5">
                  <GMLogo size={36} />
                  <div>
                    <div className="font-mono text-xs font-bold text-white">NEURAL NEXUS</div>
                    <div className="font-mono text-[10px] text-[#00E5FF]">@{user.username}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  className="rounded-lg p-1 text-slate-400 lg:hidden"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <nav className="space-y-1">
                {ADMIN_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(tab.id);
                        setSidebarOpen(false);
                      }}
                      className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors ${
                        active
                          ? 'border border-[#00E5FF]/40 bg-[#00E5FF]/15 text-[#00E5FF]'
                          : 'text-slate-300 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{tab.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="space-y-2 border-t border-slate-800 pt-4">
              <Link
                to="/"
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-[#050816] py-2 font-mono text-xs text-slate-200 hover:border-[#00E5FF] hover:text-[#00E5FF]"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>View Public Portfolio</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 py-2 font-mono text-xs text-red-300 hover:bg-red-500/20"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="min-w-0 flex-1 p-5 sm:p-8 lg:p-10">{renderPanel()}</main>
      </div>
    </div>
  );
}
