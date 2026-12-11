import React, { useState } from 'react';
import {
  ArrowRight,
  Compass,
  ExternalLink,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { apiRequest } from '../../api';
import { useAuth } from '../../context/AuthContext';
import type { AICareerRecommendation } from '../../types';

interface AICareerEngineProps {
  onSelectForGap: (careerTitle: string) => void;
  onSelectForRoadmap: (careerTitle: string) => void;
}

export function AICareerEngine({
  onSelectForGap,
  onSelectForRoadmap,
}: AICareerEngineProps) {
  const { token, profile } = useAuth();
  const [recommendations, setRecommendations] = useState<AICareerRecommendation[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [hasRun, setHasRun] = useState(false);

  const handleAnalyze = async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ recommendations: AICareerRecommendation[] }>(
        '/api/ai/career-recommendations',
        { method: 'POST', token }
      );
      setRecommendations(res.recommendations);
      setHasRun(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate AI recommendations.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            AI Career Recommendation Engine
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 max-w-2xl">
            Gemini AI evaluates your education ({profile?.degree || 'Degree'} · {profile?.branch || 'Branch'}), technical skills, soft skills, interests, and experience to recommend realistic engineering and software roles.
          </p>
        </div>
        <button
          type="button"
          onClick={handleAnalyze}
          disabled={loading}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Analyzing Profile...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              {hasRun ? 'Refresh AI Recommendations' : 'Analyze My Career Fit'}
            </>
          )}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="p-4 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-sm text-red-700 dark:text-red-300"
        >
          {error}
        </div>
      )}

      {!hasRun && !loading && (
        <div className="p-10 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-center max-w-2xl mx-auto">
          <Compass className="w-10 h-10 text-blue-600 dark:text-blue-400 mx-auto mb-3" />
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white mb-2">
            Ready to evaluate your profile
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
            Click &ldquo;Analyze My Career Fit&rdquo; above to receive ranked career recommendations with matching skills, missing skills, career opportunities, and learning resources.
          </p>
          <button
            type="button"
            onClick={handleAnalyze}
            className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
          >
            Generate Recommendations
          </button>
        </div>
      )}

      {loading && (
        <div className="grid grid-cols-1 gap-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 animate-pulse space-y-3"
            >
              <div className="h-5 w-48 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-4 w-full bg-slate-100 dark:bg-slate-800/70 rounded" />
              <div className="h-4 w-3/4 bg-slate-100 dark:bg-slate-800/70 rounded" />
            </div>
          ))}
        </div>
      )}

      {!loading && recommendations.length > 0 && (
        <div className="space-y-5">
          {recommendations.map((rec) => (
            <article
              key={rec.careerTitle}
              className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                    {rec.careerTitle}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                    {rec.jobDescription}
                  </p>
                </div>
                <div className="shrink-0 text-left sm:text-right">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Skill Match</p>
                  <p className="font-mono text-2xl font-bold tabular-nums text-blue-600 dark:text-blue-400">
                    {rec.skillMatchPercentage}%
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Why This Career Is Recommended
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {rec.whyRecommended}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-sm">
                <div>
                  <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-2">
                    Available Matching Skills ({rec.availableMatchingSkills.length})
                  </p>
                  <ul className="space-y-1 text-slate-700 dark:text-slate-300">
                    {rec.availableMatchingSkills.length > 0 ? (
                      rec.availableMatchingSkills.map((sk) => (
                        <li key={sk}>· {sk}</li>
                      ))
                    ) : (
                      <li className="text-slate-400">None matched yet</li>
                    )}
                  </ul>
                </div>

                <div>
                  <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 mb-2">
                    Missing Skills ({rec.missingSkills.length})
                  </p>
                  <ul className="space-y-1 text-slate-700 dark:text-slate-300">
                    {rec.missingSkills.length > 0 ? (
                      rec.missingSkills.map((sk) => <li key={sk}>· {sk}</li>)
                    ) : (
                      <li className="text-emerald-600">Core skills covered</li>
                    )}
                  </ul>
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Career Opportunities
                  </p>
                  <ul className="space-y-1 text-slate-600 dark:text-slate-400">
                    {rec.careerOpportunities.map((op) => (
                      <li key={op}>· {op}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    Learning Resources:
                  </span>
                  {rec.recommendedResources.map((res) => (
                    <a
                      key={res.url + res.title}
                      href={res.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      {res.title}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSelectForGap(rec.careerTitle)}
                    className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                  >
                    Analyze Skill Gap
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectForRoadmap(rec.careerTitle)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold whitespace-nowrap"
                  >
                    Build 6-Month Roadmap
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
