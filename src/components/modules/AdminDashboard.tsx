import React, { useEffect, useState } from 'react';
import { KeyRound, Loader2, Plus, ShieldAlert, ShieldCheck, Trash2 } from 'lucide-react';
import { apiRequest } from '../../api';
import { useAuth } from '../../context/AuthContext';
import type {
  AssessmentCategory,
  Career,
  CareerCategory,
  Course,
  JobListing,
  PublicUser,
  Skill,
  SkillCategory,
  UserProfile,
} from '../../types';

interface AdminStatus {
  isAdmin: boolean;
  envPasscodeConfigured: boolean;
  isClaimed: boolean;
  claimedByEmail: string | null;
}

interface AdminOverview {
  stats: {
    totalUsers: number;
    totalCareers: number;
    totalSkills: number;
    totalCourses: number;
    totalJobs: number;
    totalAssessments: number;
    totalAssessmentAttempts: number;
  };
  users: (PublicUser & { collegeName: string; branch: string; graduationYear: string })[];
  careers: Career[];
  skills: Skill[];
  courses: Course[];
  jobs: JobListing[];
  assessments: {
    id: string;
    category: AssessmentCategory;
    title: string;
    durationMinutes: number;
    questionCount: number;
  }[];
}

export function AdminDashboard() {
  const { token, applySession } = useAuth();
  const [status, setStatus] = useState<AdminStatus | null>(null);
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [tab, setTab] = useState<'users' | 'careers' | 'skills' | 'courses' | 'jobs' | 'assessments'>('users');
  const [actionError, setActionError] = useState('');

  // Quick Add states
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillCat, setNewSkillCat] = useState<SkillCategory>('Programming');
  const [newCareerTitle, setNewCareerTitle] = useState('');
  const [newCareerCat, setNewCareerCat] = useState<CareerCategory>('VLSI and Semiconductor');
  const [newCareerOverview, setNewCareerOverview] = useState('');
  const [newCourseTitle, setNewCourseTitle] = useState('');
  const [newCourseProvider, setNewCourseProvider] = useState('');
  const [newCourseUrl, setNewCourseUrl] = useState('https://');
  const [newJobTitle, setNewJobTitle] = useState('');
  const [newJobCompany, setNewJobCompany] = useState('');
  const [newJobLocation, setNewJobLocation] = useState('Remote');
  const [newAsmCategory, setNewAsmCategory] = useState<AssessmentCategory>('Python');
  const [newAsmTitle, setNewAsmTitle] = useState('');
  const [newAsmQuestion, setNewAsmQuestion] = useState('');
  const [newAsmOptA, setNewAsmOptA] = useState('');
  const [newAsmOptB, setNewAsmOptB] = useState('');

  const loadAdmin = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const st = await apiRequest<AdminStatus>('/api/admin/status', { token });
      setStatus(st);
      if (st.isAdmin) {
        const ov = await apiRequest<AdminOverview>('/api/admin/overview', { token });
        setOverview(ov);
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to check admin status.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdmin();
  }, [token]);

  const handleClaimOrUnlock = async (e: React.FormEvent, mode: 'claim' | 'unlock') => {
    e.preventDefault();
    if (!token) return;
    setSubmitting(true);
    setAuthError('');
    try {
      const endpoint = mode === 'claim' ? '/api/admin/claim' : '/api/admin/unlock';
      const res = await apiRequest<{
        token: string;
        user: PublicUser;
        profile: UserProfile | null;
      }>(endpoint, {
        method: 'POST',
        token,
        body: { passcode },
      });
      applySession(res);
      setPasscode('');
      const ov = await apiRequest<AdminOverview>('/api/admin/overview', { token: res.token });
      setOverview(ov);
      setStatus((prev) => (prev ? { ...prev, isAdmin: true } : prev));
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const refreshOverview = async () => {
    if (!token) return;
    const ov = await apiRequest<AdminOverview>('/api/admin/overview', { token });
    setOverview(ov);
  };

  if (loading) {
    return (
      <div className="py-16 text-center text-sm text-slate-500 flex items-center justify-center">
        <Loader2 className="w-5 h-5 animate-spin mr-2" />
        Verifying administrator authorization...
      </div>
    );
  }

  // Gate non-admin users with either First-Run Claim or Admin Passcode prompt
  if (!status?.isAdmin) {
    const canClaimFirstRun = !status?.envPasscodeConfigured && !status?.isClaimed;
    return (
      <div className="max-w-lg mx-auto py-8">
        <div className="p-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-6 h-6 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
            <div>
              <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                {canClaimFirstRun
                  ? 'First-Run Admin Setup'
                  : 'Administrator Access Required'}
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                {canClaimFirstRun
                  ? 'Set an administrator passcode (8+ characters) to claim the Skill2Career Admin Console for this workspace.'
                  : 'Enter the server-configured administrator passcode to unlock user, career, skill, course, job, and assessment management.'}
              </p>
            </div>
          </div>

          {authError && (
            <div className="p-3 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
              {authError}
            </div>
          )}

          <form
            onSubmit={(e) => handleClaimOrUnlock(e, canClaimFirstRun ? 'claim' : 'unlock')}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {canClaimFirstRun ? 'Choose Admin Passcode (min 8 chars)' : 'Admin Passcode'}
              </label>
              <input
                type="password"
                required
                minLength={canClaimFirstRun ? 8 : 1}
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Enter passcode"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold disabled:opacity-60"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
              {canClaimFirstRun ? 'Claim & Activate Admin Console' : 'Unlock Admin Console'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            Authorized Administrator Session
          </p>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
            Admin Management Dashboard
          </h1>
        </div>
      </div>

      {overview && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
            {[
              { label: 'Registered Users', val: overview.stats.totalUsers },
              { label: 'Careers', val: overview.stats.totalCareers },
              { label: 'Catalog Skills', val: overview.stats.totalSkills },
              { label: 'Courses', val: overview.stats.totalCourses },
              { label: 'Job Listings', val: overview.stats.totalJobs },
              { label: 'Assessments', val: overview.stats.totalAssessments },
            ].map((stat) => (
              <div
                key={stat.label}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
              >
                <p className="text-xs text-slate-500 dark:text-slate-400">{stat.label}</p>
                <p className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white mt-1">
                  {stat.val}
                </p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5 p-1.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-fit">
            {(['users', 'careers', 'skills', 'courses', 'jobs', 'assessments'] as const).map(
              (t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setTab(t);
                    setActionError('');
                  }}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg capitalize transition-colors ${
                    tab === t
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {t}
                </button>
              )
            )}
          </div>

          {actionError && (
            <div className="p-3.5 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-sm text-red-700 dark:text-red-300">
              {actionError}
            </div>
          )}

          {/* USERS TAB */}
          {tab === 'users' && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                    <th className="py-3 px-4">Name</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Academic</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {overview.users.map((u) => (
                    <tr key={u.id}>
                      <td className="py-3 px-4 font-medium text-slate-900 dark:text-white">
                        {u.fullName}
                      </td>
                      <td className="py-3 px-4 text-xs font-mono text-slate-600 dark:text-slate-300">
                        {u.email}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-500">
                        {u.branch || '—'} · {u.graduationYear || '—'}
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={u.role}
                          onChange={async (e) => {
                            try {
                              await apiRequest(`/api/admin/users/${u.id}/role`, {
                                method: 'PATCH',
                                token,
                                body: { role: e.target.value },
                              });
                              await refreshOverview();
                            } catch (err) {
                              setActionError(err instanceof Error ? err.message : 'Role update failed.');
                            }
                          }}
                          className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                        >
                          <option value="user">user</option>
                          <option value="admin">admin</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await apiRequest(`/api/admin/users/${u.id}`, {
                                method: 'DELETE',
                                token,
                              });
                              await refreshOverview();
                            } catch (err) {
                              setActionError(err instanceof Error ? err.message : 'Delete failed.');
                            }
                          }}
                          className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded"
                          aria-label={`Delete ${u.fullName}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* CAREERS TAB */}
          {tab === 'careers' && (
            <div className="space-y-4">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await apiRequest('/api/admin/careers', {
                      method: 'POST',
                      token,
                      body: {
                        title: newCareerTitle,
                        category: newCareerCat,
                        overview: newCareerOverview,
                      },
                    });
                    setNewCareerTitle('');
                    setNewCareerOverview('');
                    await refreshOverview();
                  } catch (err) {
                    setActionError(err instanceof Error ? err.message : 'Failed to add career.');
                  }
                }}
                className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
              >
                <input
                  type="text"
                  required
                  value={newCareerTitle}
                  onChange={(e) => setNewCareerTitle(e.target.value)}
                  placeholder="Career title"
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
                <select
                  value={newCareerCat}
                  onChange={(e) => setNewCareerCat(e.target.value as CareerCategory)}
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                >
                  <option>VLSI and Semiconductor</option>
                  <option>Embedded Systems</option>
                  <option>Electronics and Communication</option>
                  <option>Software Development</option>
                  <option>Artificial Intelligence</option>
                  <option>Data Science</option>
                  <option>Internet of Things</option>
                </select>
                <input
                  type="text"
                  required
                  value={newCareerOverview}
                  onChange={(e) => setNewCareerOverview(e.target.value)}
                  placeholder="Short role overview"
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold"
                >
                  <Plus className="w-4 h-4" />
                  Add Career
                </button>
              </form>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
                {overview.careers.map((c) => (
                  <div key={c.id} className="p-4 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-semibold text-sm text-slate-900 dark:text-white">{c.title}</p>
                      <p className="text-xs text-slate-500">{c.category}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiRequest(`/api/admin/careers/${c.id}`, { method: 'DELETE', token });
                        await refreshOverview();
                      }}
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SKILLS TAB */}
          {tab === 'skills' && (
            <div className="space-y-4">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await apiRequest('/api/admin/skills', {
                    method: 'POST',
                    token,
                    body: { name: newSkillName, category: newSkillCat },
                  });
                  setNewSkillName('');
                  await refreshOverview();
                }}
                className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap gap-3"
              >
                <input
                  type="text"
                  required
                  value={newSkillName}
                  onChange={(e) => setNewSkillName(e.target.value)}
                  placeholder="Skill name (e.g. UVM, Docker)"
                  className="flex-1 min-w-[180px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
                <select
                  value={newSkillCat}
                  onChange={(e) => setNewSkillCat(e.target.value as SkillCategory)}
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                >
                  <option>Programming</option>
                  <option>Web Development</option>
                  <option>Electronics</option>
                  <option>VLSI</option>
                  <option>Embedded Systems</option>
                  <option>Data Science</option>
                  <option>Communication</option>
                </select>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold"
                >
                  Add Skill
                </button>
              </form>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
                {overview.skills.map((s) => (
                  <div key={s.id} className="p-4 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-semibold text-sm text-slate-900 dark:text-white">{s.name}</p>
                      <p className="text-xs text-slate-500">{s.category}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiRequest(`/api/admin/skills/${s.id}`, { method: 'DELETE', token });
                        await refreshOverview();
                      }}
                      className="p-1.5 text-red-600 rounded"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* COURSES TAB */}
          {tab === 'courses' && (
            <div className="space-y-4">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await apiRequest('/api/admin/courses', {
                      method: 'POST',
                      token,
                      body: {
                        title: newCourseTitle,
                        provider: newCourseProvider,
                        url: newCourseUrl,
                      },
                    });
                    setNewCourseTitle('');
                    setNewCourseProvider('');
                    setNewCourseUrl('https://');
                    await refreshOverview();
                  } catch (err) {
                    setActionError(err instanceof Error ? err.message : 'Invalid course data.');
                  }
                }}
                className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 grid grid-cols-1 md:grid-cols-4 gap-3"
              >
                <input
                  type="text"
                  required
                  value={newCourseTitle}
                  onChange={(e) => setNewCourseTitle(e.target.value)}
                  placeholder="Course title"
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
                <input
                  type="text"
                  required
                  value={newCourseProvider}
                  onChange={(e) => setNewCourseProvider(e.target.value)}
                  placeholder="Provider (e.g. NPTEL)"
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
                <input
                  type="url"
                  required
                  value={newCourseUrl}
                  onChange={(e) => setNewCourseUrl(e.target.value)}
                  placeholder="https://..."
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold"
                >
                  Add Course
                </button>
              </form>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
                {overview.courses.map((c) => (
                  <div key={c.id} className="p-4 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-semibold text-sm text-slate-900 dark:text-white">{c.title}</p>
                      <p className="text-xs text-slate-500">
                        {c.provider} · {c.url}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiRequest(`/api/admin/courses/${c.id}`, { method: 'DELETE', token });
                        await refreshOverview();
                      }}
                      className="p-1.5 text-red-600 rounded"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* JOBS TAB */}
          {tab === 'jobs' && (
            <div className="space-y-4">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await apiRequest('/api/admin/jobs', {
                    method: 'POST',
                    token,
                    body: {
                      title: newJobTitle,
                      company: newJobCompany,
                      location: newJobLocation,
                      isSample: true,
                    },
                  });
                  setNewJobTitle('');
                  setNewJobCompany('');
                  await refreshOverview();
                }}
                className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 grid grid-cols-1 md:grid-cols-4 gap-3"
              >
                <input
                  type="text"
                  required
                  value={newJobTitle}
                  onChange={(e) => setNewJobTitle(e.target.value)}
                  placeholder="Job title"
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
                <input
                  type="text"
                  required
                  value={newJobCompany}
                  onChange={(e) => setNewJobCompany(e.target.value)}
                  placeholder="Company / Organization"
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
                <input
                  type="text"
                  required
                  value={newJobLocation}
                  onChange={(e) => setNewJobLocation(e.target.value)}
                  placeholder="Location"
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold"
                >
                  Add Job Listing
                </button>
              </form>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
                {overview.jobs.map((j) => (
                  <div key={j.id} className="p-4 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-semibold text-sm text-slate-900 dark:text-white">{j.title}</p>
                      <p className="text-xs text-slate-500">
                        {j.company} · {j.location}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiRequest(`/api/admin/jobs/${j.id}`, { method: 'DELETE', token });
                        await refreshOverview();
                      }}
                      className="p-1.5 text-red-600 rounded"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ASSESSMENTS TAB */}
          {tab === 'assessments' && (
            <div className="space-y-4">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await apiRequest('/api/admin/assessments', {
                    method: 'POST',
                    token,
                    body: {
                      category: newAsmCategory,
                      title: newAsmTitle,
                      question: newAsmQuestion,
                      options: [newAsmOptA, newAsmOptB],
                      correctIndex: 0,
                    },
                  });
                  setNewAsmTitle('');
                  setNewAsmQuestion('');
                  setNewAsmOptA('');
                  setNewAsmOptB('');
                  await refreshOverview();
                }}
                className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 grid grid-cols-1 md:grid-cols-3 gap-3"
              >
                <select
                  value={newAsmCategory}
                  onChange={(e) => setNewAsmCategory(e.target.value as AssessmentCategory)}
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                >
                  <option>C Programming</option>
                  <option>Python</option>
                  <option>Digital Electronics</option>
                  <option>Verilog</option>
                  <option>Embedded Systems</option>
                  <option>Java</option>
                </select>
                <input
                  type="text"
                  required
                  value={newAsmTitle}
                  onChange={(e) => setNewAsmTitle(e.target.value)}
                  placeholder="Assessment title"
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
                <input
                  type="text"
                  required
                  value={newAsmQuestion}
                  onChange={(e) => setNewAsmQuestion(e.target.value)}
                  placeholder="Question prompt"
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
                <input
                  type="text"
                  required
                  value={newAsmOptA}
                  onChange={(e) => setNewAsmOptA(e.target.value)}
                  placeholder="Correct Option A"
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
                <input
                  type="text"
                  required
                  value={newAsmOptB}
                  onChange={(e) => setNewAsmOptB(e.target.value)}
                  placeholder="Distractor Option B"
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold"
                >
                  Create Assessment
                </button>
              </form>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
                {overview.assessments.map((a) => (
                  <div key={a.id} className="p-4 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-semibold text-sm text-slate-900 dark:text-white">{a.title}</p>
                      <p className="text-xs text-slate-500">
                        {a.category} · {a.questionCount} questions
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiRequest(`/api/admin/assessments/${a.id}`, {
                          method: 'DELETE',
                          token,
                        });
                        await refreshOverview();
                      }}
                      className="p-1.5 text-red-600 rounded"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
