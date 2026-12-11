import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, Clock, Loader2, Play, XCircle } from 'lucide-react';
import { apiRequest } from '../../api';
import { useAuth } from '../../context/AuthContext';
import type { AssessmentPublic, AssessmentResult } from '../../types';

export function SkillAssessments() {
  const { token } = useAuth();
  const [assessments, setAssessments] = useState<AssessmentPublic[]>([]);
  const [results, setResults] = useState<AssessmentResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeQuiz, setActiveQuiz] = useState<AssessmentPublic | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [latestResult, setLatestResult] = useState<AssessmentResult | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const asmRes = await apiRequest<{ assessments: AssessmentPublic[] }>('/api/assessments');
        setAssessments(asmRes.assessments);
        if (token) {
          const histRes = await apiRequest<{ results: AssessmentResult[] }>(
            '/api/assessment-results',
            { token }
          );
          setResults(histRes.results);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load assessments.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [token]);

  const startQuiz = (quiz: AssessmentPublic) => {
    setActiveQuiz(quiz);
    setAnswers({});
    setLatestResult(null);
    setError('');
  };

  const handleSubmitQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !activeQuiz) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await apiRequest<{ result: AssessmentResult }>(
        `/api/assessments/${activeQuiz.id}/submit`,
        {
          method: 'POST',
          token,
          body: { answers },
        }
      );
      setLatestResult(res.result);
      setResults((prev) => [res.result, ...prev]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit assessment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Technical Skill Assessments
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
          Verify your proficiency across C Programming, Python, Digital Electronics, Verilog, Embedded Systems, and Java.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Active Quiz Runner */}
      {activeQuiz && !latestResult && (
        <form
          onSubmit={handleSubmitQuiz}
          className="p-6 rounded-2xl border border-blue-200 dark:border-blue-900 bg-white dark:bg-slate-900 space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                {activeQuiz.category}
              </p>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                {activeQuiz.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setActiveQuiz(null)}
              className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              Cancel Quiz
            </button>
          </div>

          <div className="space-y-6">
            {activeQuiz.questions.map((q, idx) => (
              <div key={q.id} className="space-y-2.5">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {idx + 1}. {q.question}
                </p>
                <div className="grid grid-cols-1 gap-2">
                  {q.options.map((opt, optIdx) => {
                    const checked = answers[q.id] === optIdx;
                    return (
                      <label
                        key={optIdx}
                        className={`flex items-center gap-3 p-3 rounded-xl border text-sm cursor-pointer transition-colors ${
                          checked
                            ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/50 dark:border-blue-500'
                            : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <input
                          type="radio"
                          name={q.id}
                          checked={checked}
                          onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                          className="accent-blue-600"
                        />
                        <span>{opt}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              Answered {Object.keys(answers).length} / {activeQuiz.questions.length}
            </span>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Submit Assessment
            </button>
          </div>
        </form>
      )}

      {/* Detailed Result Review */}
      {activeQuiz && latestResult && (
        <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                Assessment Completed · {latestResult.category}
              </p>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white mt-0.5">
                Score: {latestResult.score} / {latestResult.totalQuestions} ({latestResult.percentage}%)
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Verified Skill-Level Indicator: <strong>{latestResult.skillLevel}</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveQuiz(null);
                setLatestResult(null);
              }}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold"
            >
              Back to All Quizzes
            </button>
          </div>

          <div className="space-y-4">
            {activeQuiz.questions.map((q, idx) => {
              const evalItem = latestResult.answers.find((a) => a.questionId === q.id);
              const isCorrect = evalItem?.isCorrect;
              return (
                <div
                  key={q.id}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 space-y-2"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {idx + 1}. {q.question}
                    </p>
                    {isCorrect ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    ) : (
                      <XCircle className="w-5 h-5 text-red-500 shrink-0" />
                    )}
                  </div>
                  {evalItem && (
                    <>
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        Your Answer:{' '}
                        <strong>
                          {evalItem.selectedIndex >= 0
                            ? q.options[evalItem.selectedIndex]
                            : 'Not answered'}
                        </strong>{' '}
                        · Correct Answer: <strong>{q.options[evalItem.correctIndex]}</strong>
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Explanation: {evalItem.explanation}
                      </p>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Quiz Cards */}
      {!activeQuiz && (
        <>
          {loading ? (
            <div className="py-12 text-center text-sm text-slate-500">Loading assessments...</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {assessments.map((asm) => (
                <div
                  key={asm.id}
                  className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between space-y-4"
                >
                  <div>
                    <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                      {asm.category}
                    </p>
                    <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white mt-1">
                      {asm.title}
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                      {asm.description}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 font-mono tabular-nums">
                      <Clock className="w-3.5 h-3.5" />
                      {asm.questionCount} Qs · {asm.durationMinutes}m
                    </span>
                    <button
                      type="button"
                      onClick={() => startQuiz(asm)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold whitespace-nowrap"
                    >
                      <Play className="w-3.5 h-3.5" />
                      Start Quiz
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Assessment History */}
          <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-4">
              Assessment History
            </h2>
            {results.length === 0 ? (
              <p className="text-sm text-slate-500">No assessment attempts recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                      <th className="py-2.5 pr-4 font-medium">Category</th>
                      <th className="py-2.5 pr-4 font-medium">Score</th>
                      <th className="py-2.5 pr-4 font-medium">Skill Indicator</th>
                      <th className="py-2.5 font-medium text-right">Completed</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {results.map((r) => (
                      <tr key={r.id}>
                        <td className="py-3 pr-4 font-medium text-slate-900 dark:text-white flex items-center gap-2">
                          <Award className="w-4 h-4 text-blue-600 shrink-0" />
                          {r.category}
                        </td>
                        <td className="py-3 pr-4 font-mono tabular-nums">
                          {r.score}/{r.totalQuestions} ({r.percentage}%)
                        </td>
                        <td className="py-3 pr-4">{r.skillLevel}</td>
                        <td className="py-3 text-right font-mono text-xs tabular-nums text-slate-500">
                          {new Date(r.completedAt).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
