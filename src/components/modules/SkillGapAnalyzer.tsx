import React, { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, Target } from 'lucide-react';
import { apiRequest } from '../../api';
import { useAuth } from '../../context/AuthContext';
import type { AISkillGapResult } from '../../types';

const CAREER_OPTIONS = [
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

export function SkillGapAnalyzer({ preselectedCareer }: { preselectedCareer?: string }) {
  const { token } = useAuth();
  const [selectedCareer, setSelectedCareer] = useState(preselectedCareer || 'RTL Design Engineer');
  const [result, setResult] = useState<AISkillGapResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (preselectedCareer) {
      setSelectedCareer(preselectedCareer);
    }
  }, [preselectedCareer]);

  const handleAnalyze = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!token || !selectedCareer.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ analysis: AISkillGapResult }>('/api/ai/skill-gap', {
        method: 'POST',
        token,
        body: { selectedCareer: selectedCareer.trim() },
      });
      setResult(res.analysis);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to analyze skill gap.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            AI Skill Gap Analyzer
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Compare your current skill matrix against a target career to identify missing competencies, priority levels, and the best learning sequence.
          </p>
        </div>

        <form onSubmit={handleAnalyze} className="flex flex-col sm:flex-row gap-3">
          <select
            value={selectedCareer}
            onChange={(e) => setSelectedCareer(e.target.value)}
            className="flex-1 px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            {CAREER_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Comparing Skills...
              </>
            ) : (
              <>
                <Target className="w-4 h-4" />
                Analyze Skill Gap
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

      {result && (
        <div className="space-y-6">
          {/* Progress Tracker */}
          <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Readiness for {result.selectedCareer}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Estimated closing timeline: {result.estimatedTimelineWeeks} weeks
                </p>
              </div>
              <span className="font-mono text-2xl font-bold tabular-nums text-blue-600 dark:text-blue-400">
                {result.matchPercentage}%
              </span>
            </div>
            <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-600 dark:bg-blue-500 rounded-full transition-all"
                style={{ width: `${Math.min(100, Math.max(0, result.matchPercentage))}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Existing Skills */}
            <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white mb-4">
                Existing Relevant Skills ({result.existingSkills.length})
              </h3>
              {result.existingSkills.length === 0 ? (
                <p className="text-sm text-slate-500">No direct overlaps found yet.</p>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {result.existingSkills.map((item) => (
                    <li
                      key={item.skill}
                      className="py-2.5 flex items-center justify-between text-sm"
                    >
                      <span className="flex items-center gap-2 font-medium text-slate-800 dark:text-slate-200">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        {item.skill}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {item.proficiency}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Missing Skills in Suggested Order */}
            <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white mb-4">
                Missing Skills & Learning Order ({result.missingSkills.length})
              </h3>
              <ul className="space-y-3">
                {result.missingSkills
                  .slice()
                  .sort((a, b) => a.suggestedOrder - b.suggestedOrder)
                  .map((gap) => (
                    <li
                      key={gap.skill}
                      className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900 dark:text-white">
                          Step {gap.suggestedOrder}. {gap.skill}
                        </span>
                        <span
                          className={`text-xs font-semibold ${
                            gap.priority === 'High'
                              ? 'text-red-600 dark:text-red-400'
                              : gap.priority === 'Medium'
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {gap.priority} Priority
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                        {gap.reason}
                      </p>
                    </li>
                  ))}
              </ul>
            </div>
          </div>

          {/* Personalized Improvement Plan */}
          <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white mb-4">
              Personalized Improvement Plan
            </h3>
            <ol className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
              {result.improvementPlan.map((step, i) => (
                <li key={i} className="flex items-start gap-3">
                  <span className="font-mono text-xs font-bold tabular-nums text-blue-600 dark:text-blue-400 mt-0.5">
                    0{i + 1}.
                  </span>
                  <span className="leading-relaxed">{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </div>
  );
}
