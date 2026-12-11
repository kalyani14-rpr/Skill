import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Compass,
  Cpu,
  FileSearch,
  Layers,
  Menu,
  Moon,
  Sun,
  Target,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { AuthMode } from './AuthView';
import { BrandLogo } from './BrandLogo';

interface LandingPageProps {
  onOpenAuth: (mode: AuthMode) => void;
  onExploreCareers: () => void;
  onOpenDashboard: () => void;
}

const SAMPLE_TESTIMONIALS = [
  {
    name: 'Rohan Deshmukh',
    role: 'Final-Year B.Tech ECE Student (Sample)',
    organization: 'Sample State Engineering College',
    quote:
      'Before Skill2Career, I knew C and Digital Electronics but had no idea how to bridge into RTL design. The skill gap analyzer prioritized Verilog and FSM simulation, and the 6-month roadmap kept my weekly practice structured.',
  },
  {
    name: 'Ananya Krishnan',
    role: 'Junior Software Graduate (Sample)',
    organization: 'Sample Institute of Information Technology',
    quote:
      'Uploading my resume revealed missing SQL and REST API testing keywords across backend job descriptions. Completing the Python assessment and roadmap goals gave me clear confidence during technical interviews.',
  },
  {
    name: 'Karthik Reddy',
    role: 'Embedded & IoT Enthusiast (Sample)',
    organization: 'Sample Polytechnic & Engineering Campus',
    quote:
      'The career matcher compared my microcontroller and ESP32 projects against Embedded Systems and IoT Engineer tracks, turning scattered tutorials into a single measurable progression.',
  },
];

export function LandingPage({
  onOpenAuth,
  onExploreCareers,
  onOpenDashboard,
}: LandingPageProps) {
  const { user, theme, toggleTheme } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [setupGuideOpen, setSetupGuideOpen] = useState(false);

  return (
    <div id="home" className="min-h-screen bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top Bar Contract: 3 zones (Brand wordmark | Single-line links | 1 Primary CTA) */}
      <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-6 py-3.5 flex items-center justify-between gap-8">
          <a href="#home" className="whitespace-nowrap shrink-0">
            <BrandLogo />
          </a>

          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300"
          >
            <a
              href="#home"
              className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0"
            >
              Home
            </a>
            <a
              href="#about"
              className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0"
            >
              About
            </a>
            <a
              href="#features"
              className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <button
              type="button"
              onClick={onExploreCareers}
              className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0"
            >
              Careers
            </button>
            {!user && (
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0"
              >
                Login
              </button>
            )}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            {user ? (
              <button
                type="button"
                onClick={onOpenDashboard}
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                Open Dashboard
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                Register
              </button>
            )}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle Menu"
              className="md:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-6 py-4 space-y-3">
            <a
              href="#home"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              Home
            </a>
            <a
              href="#about"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              About
            </a>
            <a
              href="#features"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              Features
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onExploreCareers();
              }}
              className="block text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              Careers
            </button>
            {!user && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAuth('login');
                }}
                className="block text-sm font-medium text-blue-600 dark:text-blue-400"
              >
                Login
              </button>
            )}
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-6 pt-12 pb-14 lg:pt-16 lg:pb-18">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <div className="flex items-center justify-between gap-4 mb-5">
              <p className="text-sm font-medium text-blue-600 dark:text-blue-400">
                Discover Your Skills. Explore Your Career. Achieve Your Goals.
              </p>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle Light or Dark Mode"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors whitespace-nowrap shrink-0"
              >
                {theme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
                {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
              </button>
            </div>

            <h1
              className="font-display font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.08] mb-5"
              style={{ fontSize: 'clamp(2.25rem, 4vw, 3.65rem)', textWrap: 'balance' }}
            >
              Build Your Skills. Find Your Dream Career.
            </h1>

            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl mb-8">
              Skill2Career analyzes your education, technical proficiency, and engineering interests using Google Gemini AI to recommend high-fit job roles, pinpoint missing skills, and generate structured 6-month learning roadmaps.
            </p>

            <div className="flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => (user ? onOpenDashboard() : onOpenAuth('register'))}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                Get Started
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onExploreCareers}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                Explore Careers
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[300px] lg:min-h-[420px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-slate-900 dark:to-indigo-950">
              <img
                src="/src/assets/images/hero_career_platform_1796981583705.jpg"
                alt="Skill2Career engineering workspace showing analytics dashboards and technical collaboration"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Full-width 4-column Platform Metrics Strip */}
        <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50/70 dark:bg-slate-900/60 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
          <div className="p-5">
            <p className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              07
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Technical & Soft Skill Categories
            </p>
          </div>
          <div className="p-5">
            <p className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              11+
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              VLSI, Embedded & Software Tracks
            </p>
          </div>
          <div className="p-5">
            <p className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              6-Mo
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Interactive AI Learning Roadmaps
            </p>
          </div>
          <div className="p-5">
            <p className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              06
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Scored Technical Skill Quizzes
            </p>
          </div>
        </div>
      </section>

      {/* About / How It Works */}
      <section
        id="about"
        className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 py-16"
      >
        <div className="max-w-7xl mx-auto px-6">
          <div className="max-w-2xl mb-12">
            <p className="text-sm font-semibold text-blue-600 dark:text-blue-400 mb-2">
              How It Works
            </p>
            <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              From raw coursework to a structured career execution plan
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                num: '01. Profile & Skills',
                desc: 'Register with your degree, branch, and graduation year, then rate your proficiency across C, Python, Verilog, React, or Embedded Systems.',
              },
              {
                num: '02. AI Career Analysis',
                desc: 'Gemini AI evaluates your technical stack, soft skills, and experience to rank matching roles with transparent reasoning.',
              },
              {
                num: '03. Skill Gap & Roadmap',
                desc: 'Compare your current profile against any target role to reveal missing skills in priority order and generate a 6-month roadmap.',
              },
              {
                num: '04. Validate & Discover',
                desc: 'Verify readiness with topic quizzes, test resumes privately against job descriptions, and filter sample opportunities.',
              },
            ].map((step) => (
              <div
                key={step.num}
                className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
              >
                <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white mb-2.5">
                  {step.num}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Asymmetric Bento */}
      <section id="features" className="py-16 border-t border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 mb-2">
                Platform Capabilities
              </p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                Built for engineering & technology graduates
              </h2>
            </div>
            <button
              type="button"
              onClick={() => (user ? onOpenDashboard() : onOpenAuth('login'))}
              className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
            >
              Launch Workspace →
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 p-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between">
              <div>
                <Compass className="w-6 h-6 text-blue-600 dark:text-blue-400 mb-4" />
                <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white mb-2">
                  AI Career Recommendation & Skill Gap Engine
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                  Go beyond generic job titles. Skill2Career compares your exact proficiencies against roles like RTL Design Engineer, Embedded Systems Engineer, IoT Engineer, and AI/ML Engineer—explaining matched skills, missing prerequisites, and recommended order of study.
                </p>
              </div>
              <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-6 text-xs text-slate-500 dark:text-slate-400">
                <span>Structured JSON AI Outputs</span>
                <span aria-hidden="true">·</span>
                <span>Honest Skill Match Percentages</span>
                <span aria-hidden="true">·</span>
                <span>Zero Fabricated Salary Claims</span>
              </div>
            </div>

            <div className="p-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
              <Target className="w-6 h-6 text-indigo-600 dark:text-indigo-400 mb-4" />
              <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white mb-2">
                6-Month AI Roadmaps
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Generate month-by-month study plans with interactive topic checkboxes, custom learning goals, and verified open educational links.
              </p>
            </div>

            <div className="p-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
              <FileSearch className="w-6 h-6 text-blue-600 dark:text-blue-400 mb-4" />
              <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white mb-2">
                Private PDF Resume & JD Analyzer
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Upload a PDF resume privately or paste any job description to extract technical keywords, missing competencies, and compatibility scores.
              </p>
            </div>

            <div className="p-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <BookOpen className="w-6 h-6 text-indigo-600 dark:text-indigo-400 mb-4" />
              <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white mb-2">
                Technical Skill Assessments
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Take multiple-choice quizzes in C, Python, Digital Electronics, Verilog, Embedded Systems, and Java with instant explanations.
              </p>
            </div>

            <div className="p-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <Briefcase className="w-6 h-6 text-blue-600 dark:text-blue-400 mb-4" />
              <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white mb-2">
                Job Discovery & Admin Console
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Filter clearly labelled sample job and internship listings by location, skill, and category, backed by role-protected catalog management.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Popular Career Categories */}
      <section className="py-16 border-t border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-sm font-semibold text-blue-600 dark:text-blue-400 mb-2">
                Popular Career Categories
              </p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                Explore hardware, semiconductor, and software pathways
              </h2>
            </div>
            <button
              type="button"
              onClick={onExploreCareers}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              View All 7 Categories
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                title: 'VLSI and Semiconductor',
                roles: 'RTL Design Engineer · VLSI Engineer',
                desc: 'Digital logic, Verilog HDL, SystemVerilog verification, synthesis, and FPGA prototyping.',
                img: '/src/assets/images/category_vlsi_chip_1796981582331.jpg',
                alt: 'Silicon semiconductor wafer and microchip die',
              },
              {
                title: 'Embedded Systems & IoT',
                roles: 'Embedded Systems Engineer · IoT Engineer',
                desc: 'Bare-metal C/C++, ARM Cortex-M microcontrollers, ESP32, SPI/I2C/UART, and RTOS firmware.',
                img: '/src/assets/images/category_embedded_lab_1796981582194.jpg',
                alt: 'Embedded systems microcontroller workbench with logic analyzer',
              },
              {
                title: 'Software, Data & AI/ML',
                roles: 'Software Developer · Data Analyst · AI/ML Engineer',
                desc: 'Python, React, JavaScript, SQL analytics, automated testing, and applied machine learning.',
                img: '/src/assets/images/category_software_ai_1796981582891.jpg',
                alt: 'Modern software and AI engineering workstation',
              },
            ].map((cat) => (
              <div
                key={cat.title}
                onClick={onExploreCareers}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && onExploreCareers()}
                className="group cursor-pointer rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden transition-transform hover:-translate-y-0.5"
              >
                <div className="aspect-[4/3] bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <img
                    src={cat.img}
                    alt={cat.alt}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-6">
                  <p className="text-xs font-medium text-blue-600 dark:text-blue-400 mb-1.5">
                    {cat.roles}
                  </p>
                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white mb-2">
                    {cat.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {cat.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { icon: Cpu, label: 'Electronics & Communication', sub: 'Analog, Digital & Hardware Design' },
              { icon: Layers, label: 'Data Science', sub: 'SQL, Analytics & Visualization' },
              { icon: CheckCircle2, label: 'Artificial Intelligence', sub: 'Applied ML & Model Pipelines' },
              { icon: Compass, label: 'Internet of Things', sub: 'ESP32, Sensors & Edge Telemetry' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={onExploreCareers}
                  className="text-left p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-400 dark:hover:border-blue-500 transition-colors flex items-start gap-3"
                >
                  <Icon className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{item.label}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{item.sub}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Clearly Labelled Sample Testimonials */}
      <section className="py-16 border-t border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-6">
          <div className="max-w-2xl mb-10">
            <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 mb-2">
              Sample Learner Testimonials
            </p>
            <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Illustrative outcomes from student & graduate journeys
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
              Note: These sample testimonials demonstrate how learners use Skill2Career workflows.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {SAMPLE_TESTIMONIALS.map((t) => (
              <div
                key={t.name}
                className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between"
              >
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed mb-6">
                  “{t.quote}”
                </p>
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{t.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {t.role} · {t.organization}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 py-12">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <BrandLogo />
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-3 max-w-md">
              Discover Your Skills. Explore Your Career. Achieve Your Goals. Built with React, TypeScript, Express, and Google Gemini AI.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">Platform</h3>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <a href="#features" className="hover:text-blue-600 dark:hover:text-blue-400">
                  AI Career Engine
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onExploreCareers}
                  className="hover:text-blue-600 dark:hover:text-blue-400"
                >
                  Career Explorer
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="hover:text-blue-600 dark:hover:text-blue-400"
                >
                  Student Login
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setSetupGuideOpen(true)}
                  className="hover:text-blue-600 dark:hover:text-blue-400"
                >
                  Setup & Deployment Guide
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">Contact</h3>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>support@skill2career.demo</li>
              <li>Academic & Career Guidance Desk</li>
              <li>Mon–Fri · 09:00–18:00</li>
            </ul>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-6 mt-10 pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <p>© {new Date().getFullYear()} Skill2Career. All rights reserved.</p>
          <p>Sample job listings and sample testimonials are clearly labelled for demonstration.</p>
        </div>
      </footer>

      {/* Setup & Deployment Guide Modal */}
      {setupGuideOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Skill2Career Setup & Deployment Instructions
              </h3>
              <button
                type="button"
                onClick={() => setSetupGuideOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              <p>
                <strong>1. Environment Variables:</strong> Configure <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">GEMINI_API_KEY</code> in your server environment (or AI Studio Settings &gt; Secrets). Optionally set <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">ADMIN_PASSCODE</code> for administrator access.
              </p>
              <p>
                <strong>2. Install & Run Locally:</strong> Run <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">npm install</code> followed by <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">npm run dev</code> to start the Express + Vite full-stack server on port 3000.
              </p>
              <p>
                <strong>3. Build & Production Deployment:</strong> Run <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">npm run build</code> to bundle the React frontend into <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">dist/</code>, then start with <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">NODE_ENV=production npm start</code>.
              </p>
              <p>
                <strong>4. Persistent Storage:</strong> User accounts, profiles, skills, roadmaps, saved jobs, assessments, and admin catalogs persist on the server in <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">data/skill2career.db.json</code>.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
