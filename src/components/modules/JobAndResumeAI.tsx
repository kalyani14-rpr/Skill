import React, { useState } from 'react';
import {
  FileSearch,
  FileUp,
  Loader2,
  Lock,
  Sparkles,
} from 'lucide-react';
import { apiRequest } from '../../api';
import { useAuth } from '../../context/AuthContext';
import type { AIJobAnalysisResult, AIResumeAnalysisResult } from '../../types';

const SAMPLE_JD = `Role: Junior RTL Design Engineer
Qualifications: B.E./B.Tech or M.Tech in Electronics & Communication (ECE) or Electrical Engineering.
Experience: 0-2 years (academic VLSI/FPGA projects accepted).
Responsibilities:
- Design synthesizable Verilog and SystemVerilog RTL modules for digital communication interfaces (SPI, UART, AXI-Lite).
- Build self-checking testbenches, analyze simulation waveforms, and debug FSM corner cases.
- Support logic synthesis, lint checks, and Static Timing Analysis (STA) closure.
Required Skills: Digital Electronics, Verilog HDL, SystemVerilog, RTL Design, Computer Architecture, Linux scripting (Python/Tcl).`;

export function JobAndResumeAI({ initialDescription }: { initialDescription?: string }) {
  const { token } = useAuth();
  const [activeTab, setActiveTab] = useState<'jd' | 'resume'>('jd');

  // JD Analyzer state
  const [jobDescription, setJobDescription] = useState(initialDescription || '');
  const [jdLoading, setJdLoading] = useState(false);
  const [jdError, setJdError] = useState('');
  const [jdResult, setJdResult] = useState<AIJobAnalysisResult | null>(null);

  // Resume Analyzer state
  const [targetRole, setTargetRole] = useState('');
  const [resumeText, setResumeText] = useState('');
  const [pdfFileName, setPdfFileName] = useState('');
  const [pdfBase64, setPdfBase64] = useState('');
  const [resumeLoading, setResumeLoading] = useState(false);
  const [resumeError, setResumeError] = useState('');
  const [resumeResult, setResumeResult] = useState<AIResumeAnalysisResult | null>(null);

  const handleAnalyzeJd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setJdLoading(true);
    setJdError('');
    try {
      const res = await apiRequest<{ analysis: AIJobAnalysisResult }>('/api/ai/job-analyze', {
        method: 'POST',
        token,
        body: { jobDescription },
      });
      setJdResult(res.analysis);
    } catch (err) {
      setJdError(err instanceof Error ? err.message : 'Job description analysis failed.');
    } finally {
      setJdLoading(false);
    }
  };

  const handlePdfUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setResumeError('');
    if (!file) return;

    if (file.type === 'text/plain') {
      const reader = new FileReader();
      reader.onload = () => {
        setResumeText(String(reader.result || ''));
        setPdfBase64('');
        setPdfFileName(file.name);
      };
      reader.readAsText(file);
      return;
    }

    if (file.type !== 'application/pdf') {
      setResumeError('Please upload a PDF (.pdf) or plain text (.txt) resume.');
      return;
    }

    if (file.size > 6 * 1024 * 1024) {
      setResumeError('PDF file must be smaller than 6 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      setPdfBase64(base64);
      setPdfFileName(file.name);
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyzeResume = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setResumeLoading(true);
    setResumeError('');
    try {
      const res = await apiRequest<{ analysis: AIResumeAnalysisResult }>('/api/ai/resume-analyze', {
        method: 'POST',
        token,
        body: {
          pdfBase64: pdfBase64 || undefined,
          resumeText: resumeText || undefined,
          targetRole: targetRole.trim() || undefined,
        },
      });
      setResumeResult(res.analysis);
    } catch (err) {
      setResumeError(err instanceof Error ? err.message : 'Resume analysis failed.');
    } finally {
      setResumeLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            AI Job Description & Resume Analyzer
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Benchmark your skills against real job descriptions or upload a PDF resume privately for structured improvement feedback.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-fit shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('jd')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              activeTab === 'jd'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Job Description AI
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('resume')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              activeTab === 'resume'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            PDF Resume Analyzer
          </button>
        </div>
      </div>

      {activeTab === 'jd' && (
        <div className="space-y-6">
          <form
            onSubmit={handleAnalyzeJd}
            className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <label className="text-sm font-semibold text-slate-900 dark:text-white">
                Paste Job Description
              </label>
              <button
                type="button"
                onClick={() => setJobDescription(SAMPLE_JD)}
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
              >
                Load Sample RTL JD
              </button>
            </div>
            <textarea
              rows={7}
              required
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the full role overview, qualifications, and technical requirements..."
              className="w-full p-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <button
              type="submit"
              disabled={jdLoading}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors disabled:opacity-60"
            >
              {jdLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Analyzing Job Description...
                </>
              ) : (
                <>
                  <FileSearch className="w-4 h-4" />
                  Analyze Compatibility
                </>
              )}
            </button>
          </form>

          {jdError && (
            <div className="p-4 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-sm text-red-700 dark:text-red-300">
              {jdError}
            </div>
          )}

          {jdResult && (
            <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                    {jdResult.jobTitle}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Experience: {jdResult.experienceRequirements}
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-xs text-slate-500">Overall Compatibility</p>
                  <p className="font-mono text-2xl font-bold tabular-nums text-blue-600 dark:text-blue-400">
                    {jdResult.overallCompatibility}%
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 text-sm">
                <div>
                  <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Required Technical Skills
                  </h3>
                  <ul className="space-y-1 text-slate-600 dark:text-slate-300">
                    {jdResult.requiredTechnicalSkills.map((s) => (
                      <li key={s}>· {s}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-2">
                    Your Matching Skills
                  </h3>
                  <ul className="space-y-1 text-slate-700 dark:text-slate-300">
                    {jdResult.matchingSkills.length > 0 ? (
                      jdResult.matchingSkills.map((s) => <li key={s}>· {s}</li>)
                    ) : (
                      <li className="text-slate-400">No direct matches yet</li>
                    )}
                  </ul>
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-amber-700 dark:text-amber-400 mb-2">
                    Missing Skills (Profile Gap)
                  </h3>
                  <ul className="space-y-1 text-slate-700 dark:text-slate-300">
                    {jdResult.missingSkills.length > 0 ? (
                      jdResult.missingSkills.map((s) => <li key={s}>· {s}</li>)
                    ) : (
                      <li className="text-emerald-600">All listed skills matched</li>
                    )}
                  </ul>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4 border-t border-slate-100 dark:border-slate-800 text-sm">
                <div>
                  <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Required Qualifications
                  </h3>
                  <ul className="space-y-1 text-slate-600 dark:text-slate-400">
                    {jdResult.requiredQualifications.map((q) => (
                      <li key={q}>· {q}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Important Keywords
                  </h3>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    {jdResult.importantKeywords.join(' · ')}
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-300">
                <strong className="block text-xs text-slate-900 dark:text-white mb-1">
                  Application Strategy Advice
                </strong>
                {jdResult.summaryAdvice}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'resume' && (
        <div className="space-y-6">
          <form
            onSubmit={handleAnalyzeResume}
            className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4"
          >
            <div className="flex items-start gap-3 p-3.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/60 text-xs text-blue-800 dark:text-blue-200">
              <Lock className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Privacy protection: Your uploaded PDF resume is processed strictly for your own private analysis and is never saved publicly or shared with other users.
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Upload PDF Resume (max 6 MB)
                </label>
                <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 hover:border-blue-500 cursor-pointer bg-slate-50 dark:bg-slate-950 text-sm text-slate-700 dark:text-slate-300">
                  <FileUp className="w-4 h-4 text-blue-600" />
                  <span>{pdfFileName ? `Selected: ${pdfFileName}` : 'Choose PDF or TXT file'}</span>
                  <input
                    type="file"
                    accept=".pdf,.txt,application/pdf,text/plain"
                    onChange={handlePdfUpload}
                    className="sr-only"
                  />
                </label>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Target Career Role (optional)
                </label>
                <input
                  type="text"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  placeholder="e.g. RTL Design Engineer, Python Developer"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Or Paste Resume Text Directly
              </label>
              <textarea
                rows={5}
                value={resumeText}
                onChange={(e) => {
                  setResumeText(e.target.value);
                  if (e.target.value && pdfBase64) {
                    setPdfBase64('');
                    setPdfFileName('');
                  }
                }}
                placeholder="Paste education, projects, skills, certifications, and internship experience..."
                className="w-full p-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={resumeLoading}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors disabled:opacity-60"
            >
              {resumeLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Scanning Resume...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Analyze Resume
                </>
              )}
            </button>
          </form>

          {resumeError && (
            <div className="p-4 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-sm text-red-700 dark:text-red-300">
              {resumeError}
            </div>
          )}

          {resumeResult && (
            <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Overall Readiness Summary
                </p>
                <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  {resumeResult.overallReadinessNote}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 text-sm">
                {[
                  { title: 'Detected Technical Skills', items: resumeResult.technicalSkills },
                  { title: 'Education', items: resumeResult.education },
                  { title: 'Projects', items: resumeResult.projects },
                  { title: 'Certifications', items: resumeResult.certifications },
                  { title: 'Experience', items: resumeResult.experience },
                  { title: 'Missing Important Keywords', items: resumeResult.missingKeywords },
                ].map((sec) => (
                  <div key={sec.title} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                    <h3 className="text-xs font-semibold text-slate-900 dark:text-white mb-2">
                      {sec.title}
                    </h3>
                    {sec.items.length === 0 ? (
                      <p className="text-xs text-slate-400">None detected</p>
                    ) : (
                      <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                        {sec.items.map((item, idx) => (
                          <li key={idx}>· {item}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>

              <div>
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white mb-3">
                  Actionable Resume Improvement Suggestions
                </h3>
                <ol className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                  {resumeResult.suggestions.map((sug, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400 mt-0.5">
                        0{i + 1}.
                      </span>
                      <span>{sug}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
