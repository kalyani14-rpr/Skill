import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  Compass,
  Loader2,
  Sliders,
  Target,
  UserCheck,
} from 'lucide-react';
import { apiRequest } from '../../api';
import { useAuth } from '../../context/AuthContext';
import type { AssessmentResult, RecentActivity } from '../../types';

export interface DashboardData {
  profileCompletion: number;
  totalSkills: number;
  recommendedCareersCount: number;
  recommendedJobsCount: number;
  topSkillMatchPercentage: number;
  learningProgress: number;
  completedTopics: number;
  totalTopics: number;
  careerMatches: {
    careerId: string;
    careerTitle: string;
    category: string;
    matchPercentage: number;
    matchedCount: number;
    requiredCount: number;
  }[];
  skillsByCategory: {
    category: string;
    count: number;
    avgProgress: number;
  }[];
  assessmentResults: AssessmentResult[];
  recentActivities: RecentActivity[];
  savedJobsCount: number;
}

interface DashboardOverviewProps {
  onNavigate: (tab: string) => void;
}

export function DashboardOverview({ onNavigate }: DashboardOverviewProps) {
  const { token, user, profile } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      if (!token) return;
      setLoading(true);
      setError('');
      try {
        const res = await apiRequest<DashboardData>('/api/dashboard', { token });
        if (active) setData(res);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load dashboard.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [token]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500 dark:text-slate-400">
        <Loader2 className="w-5 h-5 animate-spin mr-2" />
        Loading your career telemetry...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 text-sm text-red-700 dark:text-red-300">
        {error || 'Unable to load dashboard.'}
      </div>
    );
  }

  const kpis = [
    {
      label: 'Profile Completion',
      value: `${data.profileCompletion}%`,
      sub: profile?.degree ? `${profile.degree} · ${profile.branch}` : 'Complete your academic bio',
      icon: UserCheck,
      action: () => onNavigate('profile'),
    },
    {
      label: 'Total Skills Added',
      value: String(data.totalSkills),
      sub: 'Across 7 core domains',
      icon: Sliders,
      action: () => onNavigate('skills'),
    },
    {
      label: 'Recommended Careers',
      value: String(data.recommendedCareersCount),
      sub: 'Matched by skill overlap',
      icon: Compass,
      action: () => onNavigate('ai-careers'),
    },
    {
      label: 'Recommended Jobs',
      value: String(data.recommendedJobsCount),
      sub: `${data.savedJobsCount} saved listings`,
      icon: Briefcase,
      action: () => onNavigate('jobs'),
    },
    {
      label: 'Top Skill Match',
      value: `${data.topSkillMatchPercentage}%`,
      sub: data.careerMatches[0]?.careerTitle || 'Add skills to compute',
      icon: Target,
      action: () => onNavigate('skill-gap'),
    },
    {
      label: 'Learning Progress',
      value: `${data.learningProgress}%`,
      sub: `${data.completedTopics}/${data.totalTopics} roadmap topics`,
      icon: BookOpen,
      action: () => onNavigate('roadmaps'),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-blue-600 dark:text-blue-400 mb-1">
            Personal Career Workspace
          </p>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Welcome back, {user?.fullName || 'Learner'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            {profile?.collegeName
              ? `${profile.degree} (${profile.branch}) · ${profile.collegeName} · Class of ${profile.graduationYear}`
              : 'Keep your skills updated to unlock sharper AI career matches and roadmaps.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('ai-careers')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors whitespace-nowrap"
          >
            Run AI Career Match
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('skills')}
            className="px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            Manage Skills
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.label}
              type="button"
              onClick={kpi.action}
              className="text-left p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-400 dark:hover:border-blue-500 transition-colors flex items-start justify-between gap-4"
            >
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {kpi.label}
                </p>
                <p className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white mt-1.5">
                  {kpi.value}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 truncate">
                  {kpi.sub}
                </p>
              </div>
              <div className="p-2.5 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 shrink-0">
                <Icon className="w-5 h-5" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Career Role Compatibility
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Match percentage based on your current verified skills
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('ai-careers')}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
            >
              Full AI Report
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.careerMatches}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
                <YAxis
                  type="category"
                  dataKey="careerTitle"
                  width={135}
                  tick={{ fontSize: 11 }}
                />
                <Tooltip
                  formatter={(val: unknown) => [`${val}% Match`, 'Compatibility']}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="matchPercentage" fill="#2563eb" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Skill Strength by Category
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Average proficiency progress across technical and soft skills
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('skills')}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
            >
              Edit Matrix
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.skillsByCategory}
                margin={{ top: 4, right: 12, left: -12, bottom: 18 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
                <XAxis
                  dataKey="category"
                  tick={{ fontSize: 10 }}
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(val: unknown) => [`${val}% Avg Proficiency`, 'Progress']}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="avgProgress" fill="#6366f1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Split: Recent Activities & Assessment Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-4">
            Recent Activities
          </h2>
          {data.recentActivities.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-6">
              No activities logged yet. Add a skill or run an AI career analysis to get started.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.recentActivities.map((act) => (
                <li key={act.id} className="py-3 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-white">
                      {act.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {act.detail}
                    </p>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-slate-400 shrink-0">
                    {new Date(act.timestamp).toLocaleDateString()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Recent Skill Assessments
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('assessments')}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              Take Quiz
            </button>
          </div>
          {data.assessmentResults.length === 0 ? (
            <div className="py-6">
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-3">
                You have not completed any skill quizzes yet.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('assessments')}
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
              >
                Start First Assessment
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.assessmentResults.slice(0, 5).map((res) => (
                <li key={res.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <Award className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <div>
                      <p className="text-sm font-medium text-slate-900 dark:text-white">
                        {res.category}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Level: {res.skillLevel} · {res.score}/{res.totalQuestions} correct
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-sm font-bold tabular-nums text-blue-600 dark:text-blue-400">
                    {res.percentage}%
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
