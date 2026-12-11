import React, { useEffect, useState } from 'react';
import {
  CheckSquare,
  ExternalLink,
  Loader2,
  Plus,
  Sparkles,
  Square,
  Trash2,
} from 'lucide-react';
import { apiRequest } from '../../api';
import { useAuth } from '../../context/AuthContext';
import type { LearningRoadmap } from '../../types';

const ROADMAP_CAREERS = [
  'RTL Design Engineer',
  'VLSI Engineer',
  'Embedded Systems Engineer',
  'Electronics Engineer',
  'Software Developer',
  'Python Developer',
  'Data Analyst',
  'IoT Engineer',
  'AI/ML Engineer',
  'Hardware Design Engineer',
  'Testing Engineer',
];

export function LearningRoadmaps({ preselectedCareer }: { preselectedCareer?: string }) {
  const { token } = useAuth();
  const [roadmaps, setRoadmaps] = useState<LearningRoadmap[]>([]);
  const [activeId, setActiveId] = useState<string>('');
  const [careerTitle, setCareerTitle] = useState(preselectedCareer || 'RTL Design Engineer');
  const [monthsCount, setMonthsCount] = useState(6);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [newGoalText, setNewGoalText] = useState('');

  useEffect(() => {
    if (preselectedCareer) {
      setCareerTitle(preselectedCareer);
    }
  }, [preselectedCareer]);

  useEffect(() => {
    async function load() {
      if (!token) return;
      setLoading(true);
      try {
        const res = await apiRequest<{ roadmaps: LearningRoadmap[] }>('/api/roadmaps', { token });
        setRoadmaps(res.roadmaps);
        if (res.roadmaps[0]) setActiveId(res.roadmaps[0].id);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load roadmaps.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [token]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setGenerating(true);
    setError('');
    try {
      const res = await apiRequest<{ roadmap: LearningRoadmap }>('/api/ai/learning-roadmap', {
        method: 'POST',
        token,
        body: { careerTitle, monthsCount },
      });
      setRoadmaps((prev) => [res.roadmap, ...prev]);
      setActiveId(res.roadmap.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not generate roadmap.');
    } finally {
      setGenerating(false);
    }
  };

  const activeRoadmap = roadmaps.find((r) => r.id === activeId) ?? roadmaps[0] ?? null;

  const toggleTopic = async (monthId: string, topicId: string, completed: boolean) => {
    if (!token || !activeRoadmap) return;
    try {
      const res = await apiRequest<{ roadmap: LearningRoadmap }>(
        `/api/roadmaps/${activeRoadmap.id}/topic`,
        {
          method: 'PATCH',
          token,
          body: { monthId, topicId, completed },
        }
      );
      setRoadmaps((prev) => prev.map((r) => (r.id === activeRoadmap.id ? res.roadmap : r)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update topic.');
    }
  };

  const handleAddGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !activeRoadmap || !newGoalText.trim()) return;
    try {
      const res = await apiRequest<{ roadmap: LearningRoadmap }>(
        `/api/roadmaps/${activeRoadmap.id}/goal`,
        {
          method: 'POST',
          token,
          body: { text: newGoalText.trim() },
        }
      );
      setRoadmaps((prev) => prev.map((r) => (r.id === activeRoadmap.id ? res.roadmap : r)));
      setNewGoalText('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add learning goal.');
    }
  };

  const toggleGoal = async (goalId: string, completed: boolean) => {
    if (!token || !activeRoadmap) return;
    const res = await apiRequest<{ roadmap: LearningRoadmap }>(
      `/api/roadmaps/${activeRoadmap.id}/goal/${goalId}`,
      {
        method: 'PATCH',
        token,
        body: { completed },
      }
    );
    setRoadmaps((prev) => prev.map((r) => (r.id === activeRoadmap.id ? res.roadmap : r)));
  };

  const deleteGoal = async (goalId: string) => {
    if (!token || !activeRoadmap) return;
    const res = await apiRequest<{ roadmap: LearningRoadmap }>(
      `/api/roadmaps/${activeRoadmap.id}/goal/${goalId}`,
      { method: 'DELETE', token }
    );
    setRoadmaps((prev) => prev.map((r) => (r.id === activeRoadmap.id ? res.roadmap : r)));
  };

  const deleteRoadmap = async (id: string) => {
    if (!token) return;
    await apiRequest(`/api/roadmaps/${id}`, { method: 'DELETE', token });
    const remaining = roadmaps.filter((r) => r.id !== id);
    setRoadmaps(remaining);
    setActiveId(remaining[0]?.id ?? '');
  };

  let totalTopics = 0;
  let completedTopics = 0;
  if (activeRoadmap) {
    for (const m of activeRoadmap.months) {
      totalTopics += m.topics.length;
      completedTopics += m.topics.filter((t) => t.completed).length;
    }
  }
  const progressPct = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Generator Bar */}
      <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            AI Learning Roadmap Builder
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Generate a personalized month-by-month roadmap tailored to your existing skills, track completed topics, and add personal goals.
          </p>
        </div>

        <form onSubmit={handleGenerate} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <select
            value={careerTitle}
            onChange={(e) => setCareerTitle(e.target.value)}
            className="sm:col-span-2 px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          >
            {ROADMAP_CAREERS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={monthsCount}
            onChange={(e) => setMonthsCount(Number(e.target.value))}
            className="px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          >
            <option value={3}>3-Month Sprint</option>
            <option value={6}>6-Month Standard</option>
            <option value={9}>9-Month Deep Track</option>
          </select>
          <button
            type="submit"
            disabled={generating}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors disabled:opacity-60 whitespace-nowrap"
          >
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Generate Roadmap
              </>
            )}
          </button>
        </form>
      </div>

      {error && (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Saved Roadmap Selector */}
      {roadmaps.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {roadmaps.map((rm) => (
            <button
              key={rm.id}
              type="button"
              onClick={() => setActiveId(rm.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
                activeRoadmap?.id === rm.id
                  ? 'bg-blue-600 border-blue-600 text-white'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-blue-400'
              }`}
            >
              {rm.careerTitle} ({rm.months.length}m)
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading saved roadmaps...</div>
      ) : !activeRoadmap ? (
        <div className="p-10 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-center text-sm text-slate-500">
          No roadmaps yet. Select a target career above and click Generate Roadmap.
        </div>
      ) : (
        <div className="space-y-6">
          {/* Progress Header */}
          <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-3">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  {activeRoadmap.careerTitle}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {completedTopics} of {totalTopics} milestones completed
                </p>
              </div>
              <div className="flex items-center gap-4">
                <span className="font-mono text-xl font-bold tabular-nums text-blue-600 dark:text-blue-400">
                  {progressPct}%
                </span>
                <button
                  type="button"
                  onClick={() => deleteRoadmap(activeRoadmap.id)}
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                  aria-label="Delete Roadmap"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-600 dark:bg-blue-500 rounded-full transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Monthly Milestones */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {activeRoadmap.months.map((m) => (
              <div
                key={m.id}
                className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between"
              >
                <div>
                  <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                    {m.monthLabel}
                  </p>
                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                    {m.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 mb-4">
                    {m.focus}
                  </p>

                  <ul className="space-y-2.5">
                    {m.topics.map((topic) => (
                      <li key={topic.id}>
                        <button
                          type="button"
                          onClick={() => toggleTopic(m.id, topic.id, !topic.completed)}
                          className="w-full text-left flex items-start gap-2.5 text-sm group"
                        >
                          {topic.completed ? (
                            <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-400 group-hover:text-blue-600 shrink-0 mt-0.5" />
                          )}
                          <span
                            className={
                              topic.completed
                                ? 'line-through text-slate-400 dark:text-slate-500'
                                : 'text-slate-800 dark:text-slate-200'
                            }
                          >
                            {topic.title}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>

                {m.resources.length > 0 && (
                  <div className="mt-5 pt-3.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-3 text-xs">
                    {m.resources.map((res) => (
                      <a
                        key={res.url + res.title}
                        href={res.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:underline"
                      >
                        {res.title}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Personal Learning Goals */}
          <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Personal Learning Goals
            </h3>

            <form onSubmit={handleAddGoal} className="flex gap-2.5">
              <input
                type="text"
                value={newGoalText}
                onChange={(e) => setNewGoalText(e.target.value)}
                placeholder="Add a custom goal (e.g. Build FIFO testbench in Icarus Verilog)"
                className="flex-1 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 dark:bg-blue-600 text-white text-sm font-medium whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Add Goal
              </button>
            </form>

            {activeRoadmap.customGoals.length === 0 ? (
              <p className="text-xs text-slate-500">No custom goals added yet.</p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {activeRoadmap.customGoals.map((g) => (
                  <li key={g.id} className="py-2.5 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => toggleGoal(g.id, !g.completed)}
                      className="flex items-center gap-2.5 text-sm text-left"
                    >
                      {g.completed ? (
                        <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                      <span className={g.completed ? 'line-through text-slate-400' : ''}>
                        {g.text}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteGoal(g.id)}
                      className="text-slate-400 hover:text-red-600 p-1"
                      aria-label="Delete Goal"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
