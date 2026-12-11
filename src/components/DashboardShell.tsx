import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Briefcase,
  Compass,
  FileSearch,
  Globe,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Shield,
  Sliders,
  Sparkles,
  Sun,
  Target,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from './BrandLogo';
import { AdminDashboard } from './modules/AdminDashboard';
import { AICareerEngine } from './modules/AICareerEngine';
import { CareerExplorer } from './modules/CareerExplorer';
import { DashboardOverview } from './modules/DashboardOverview';
import { JobAndResumeAI } from './modules/JobAndResumeAI';
import { JobDiscovery } from './modules/JobDiscovery';
import { LearningRoadmaps } from './modules/LearningRoadmaps';
import { ProfileSettings } from './modules/ProfileSettings';
import { SkillAssessments } from './modules/SkillAssessments';
import { SkillGapAnalyzer } from './modules/SkillGapAnalyzer';
import { SkillManagement } from './modules/SkillManagement';

export type DashboardTab =
  | 'overview'
  | 'skills'
  | 'ai-careers'
  | 'skill-gap'
  | 'roadmaps'
  | 'jd-resume'
  | 'career-explorer'
  | 'jobs'
  | 'assessments'
  | 'profile'
  | 'admin';

const NAV_ITEMS: { id: DashboardTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'skills', label: 'Skill Matrix', icon: Sliders },
  { id: 'ai-careers', label: 'AI Career Engine', icon: Sparkles },
  { id: 'skill-gap', label: 'Skill Gap Analyzer', icon: Target },
  { id: 'roadmaps', label: 'Learning Roadmaps', icon: BookOpen },
  { id: 'jd-resume', label: 'JD & Resume AI', icon: FileSearch },
  { id: 'career-explorer', label: 'Career Explorer', icon: Compass },
  { id: 'jobs', label: 'Job Discovery', icon: Briefcase },
  { id: 'assessments', label: 'Skill Assessments', icon: Award },
  { id: 'profile', label: 'User Profile', icon: User },
  { id: 'admin', label: 'Admin Console', icon: Shield },
];

export function DashboardShell({ onBackLanding }: { onBackLanding: () => void }) {
  const { user, theme, toggleTheme, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Handoff state between modules
  const [gapTargetCareer, setGapTargetCareer] = useState<string | undefined>(undefined);
  const [roadmapTargetCareer, setRoadmapTargetCareer] = useState<string | undefined>(undefined);
  const [jdInitialText, setJdInitialText] = useState<string | undefined>(undefined);

  const activeItem = NAV_ITEMS.find((i) => i.id === activeTab) || NAV_ITEMS[0];

  const handleSelectTab = (id: DashboardTab) => {
    setActiveTab(id);
    setMobileNavOpen(false);
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'overview':
        return <DashboardOverview onNavigate={(t) => handleSelectTab(t as DashboardTab)} />;
      case 'skills':
        return <SkillManagement />;
      case 'ai-careers':
        return (
          <AICareerEngine
            onSelectForGap={(title) => {
              setGapTargetCareer(title);
              setActiveTab('skill-gap');
            }}
            onSelectForRoadmap={(title) => {
              setRoadmapTargetCareer(title);
              setActiveTab('roadmaps');
            }}
          />
        );
      case 'skill-gap':
        return <SkillGapAnalyzer preselectedCareer={gapTargetCareer} />;
      case 'roadmaps':
        return <LearningRoadmaps preselectedCareer={roadmapTargetCareer} />;
      case 'jd-resume':
        return <JobAndResumeAI initialDescription={jdInitialText} />;
      case 'career-explorer':
        return (
          <CareerExplorer
            isAuthenticated
            onSelectForGap={(title) => {
              setGapTargetCareer(title);
              setActiveTab('skill-gap');
            }}
            onSelectForRoadmap={(title) => {
              setRoadmapTargetCareer(title);
              setActiveTab('roadmaps');
            }}
          />
        );
      case 'jobs':
        return (
          <JobDiscovery
            onAnalyzeJd={(desc) => {
              setJdInitialText(desc);
              setActiveTab('jd-resume');
            }}
          />
        );
      case 'assessments':
        return <SkillAssessments />;
      case 'profile':
        return <ProfileSettings />;
      case 'admin':
        return <AdminDashboard />;
      default:
        return <DashboardOverview onNavigate={(t) => handleSelectTab(t as DashboardTab)} />;
    }
  };

  const SidebarContent = (
    <div className="flex flex-col h-full">
      <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
        <button type="button" onClick={onBackLanding} className="text-left">
          <BrandLogo />
        </button>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-500"
          aria-label="Close Navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectTab(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-1">
        <button
          type="button"
          onClick={onBackLanding}
          className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <Home className="w-4 h-4 shrink-0" />
          <span>Public Home Page</span>
        </button>
        <button
          type="button"
          onClick={() => {
            logout();
            onBackLanding();
          }}
          className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white dark:bg-slate-900 h-full border-r border-slate-200 dark:border-slate-800 z-10">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open Navigation"
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-800"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-slate-400 hidden sm:inline">Workspace</span>
              <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">/</span>
              <span className="font-semibold text-slate-900 dark:text-white truncate">
                {activeItem.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle Light or Dark Mode"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>{user?.fullName}</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 lg:p-8 max-w-6xl w-full mx-auto">{renderContent()}</main>
      </div>
    </div>
  );
}
