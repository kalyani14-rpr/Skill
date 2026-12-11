import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  Briefcase,
  Calendar,
  ExternalLink,
  Loader2,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import { apiRequest } from '../../api';
import { useAuth } from '../../context/AuthContext';
import type { CareerCategory, JobListing } from '../../types';

const CATEGORIES: ('All' | CareerCategory)[] = [
  'All',
  'VLSI and Semiconductor',
  'Embedded Systems',
  'Electronics and Communication',
  'Software Development',
  'Artificial Intelligence',
  'Data Science',
  'Internet of Things',
];

export function JobDiscovery({
  onAnalyzeJd,
}: {
  onAnalyzeJd: (description: string) => void;
}) {
  const { token } = useAuth();
  const [jobs, setJobs] = useState<JobListing[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState('');
  const [location, setLocation] = useState('all');
  const [skill, setSkill] = useState('');
  const [experience, setExperience] = useState('all');
  const [category, setCategory] = useState('all');
  const [internship, setInternship] = useState('all');
  const [previewJob, setPreviewJob] = useState<JobListing | null>(null);

  const fetchJobs = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (location !== 'all') params.set('location', location);
      if (skill.trim()) params.set('skill', skill.trim());
      if (experience !== 'all') params.set('experience', experience);
      if (category !== 'all') params.set('category', category);
      if (internship !== 'all') params.set('internship', internship);

      const res = await apiRequest<{ jobs: JobListing[] }>(`/api/jobs?${params.toString()}`);
      setJobs(res.jobs);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, [location, experience, category, internship]);

  useEffect(() => {
    if (!token) return;
    apiRequest<{ savedJobIds: string[] }>('/api/saved-jobs', { token })
      .then((res) => setSavedIds(res.savedJobIds))
      .catch(() => {});
  }, [token]);

  const toggleSave = async (jobId: string) => {
    if (!token) return;
    const res = await apiRequest<{ savedJobIds: string[] }>(`/api/saved-jobs/${jobId}`, {
      method: 'POST',
      token,
    });
    setSavedIds(res.savedJobIds);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Job Discovery
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Filter clearly labelled sample job and internship listings by skills, location, experience, and domain.
          </p>
        </div>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          Showing {jobs.length} Sample Listings · {savedIds.length} Saved
        </span>
      </div>

      {/* Filters */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          fetchJobs();
        }}
        className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search job title or keyword..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>

          <input
            type="text"
            value={skill}
            onChange={(e) => setSkill(e.target.value)}
            placeholder="Filter by skill (e.g. Verilog, React)"
            className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          />

          <select
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          >
            <option value="all">All Locations</option>
            <option value="remote">Remote</option>
            <option value="bengaluru">Bengaluru</option>
            <option value="hyderabad">Hyderabad</option>
            <option value="pune">Pune</option>
            <option value="chennai">Chennai</option>
            <option value="austin">Austin</option>
          </select>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c === 'All' ? 'all' : c}>
                {c === 'All' ? 'All Categories' : c}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={experience}
              onChange={(e) => setExperience(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            >
              <option value="all">All Experience Levels</option>
              <option value="internship">Internship</option>
              <option value="0–1">0–1 Years</option>
              <option value="0–2">0–2 Years</option>
              <option value="1–2">1–2 Years</option>
            </select>

            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {[
                { id: 'all', label: 'All Types' },
                { id: 'only', label: 'Internships' },
                { id: 'fulltime', label: 'Full-Time' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setInternship(t.id)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                    internship === t.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold whitespace-nowrap"
          >
            Apply Search Filters
          </button>
        </div>
      </form>

      {/* Job Cards */}
      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500 flex items-center justify-center">
          <Loader2 className="w-5 h-5 animate-spin mr-2" />
          Loading listings...
        </div>
      ) : jobs.length === 0 ? (
        <div className="p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center text-sm text-slate-500">
          No listings matched those filters. Try clearing your search keywords.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {jobs.map((job) => {
            const isSaved = savedIds.includes(job.id);
            return (
              <article
                key={job.id}
                className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
                        {job.category} · {job.isInternship ? 'Internship' : 'Full-Time'}
                        {job.isSample ? ' · Sample Listing' : ''}
                      </p>
                      <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white mt-1">
                        {job.title}
                      </h2>
                      <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                        {job.company}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleSave(job.id)}
                      aria-label={isSaved ? 'Remove from saved jobs' : 'Save job'}
                      className={`p-2 rounded-lg border transition-colors shrink-0 ${
                        isSaved
                          ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400'
                          : 'border-slate-200 dark:border-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                      }`}
                    >
                      <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
                    </button>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-3 leading-relaxed">
                    {job.description}
                  </p>

                  <div className="mt-4 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                    <p className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span>{job.location}</span>
                      <span aria-hidden="true">·</span>
                      <span>Exp: {job.experience}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                      <span>Qualification: {job.qualification}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <span>Posted: {job.postedDate}</span>
                    </p>
                  </div>

                  <p className="mt-3 text-xs text-slate-700 dark:text-slate-300">
                    <strong className="font-semibold">Required Skills:</strong>{' '}
                    {job.requiredSkills.join(' · ')}
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      onAnalyzeJd(
                        `${job.title} at ${job.company}\nLocation: ${job.location}\nQualification: ${job.qualification}\nExperience: ${job.experience}\nRequired Skills: ${job.requiredSkills.join(', ')}\n\n${job.description}`
                      )
                    }
                    className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    Run AI JD Match →
                  </button>

                  {job.applicationUrl.startsWith('http') ? (
                    <a
                      href={job.applicationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold whitespace-nowrap"
                    >
                      Apply
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPreviewJob(job)}
                      className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold whitespace-nowrap"
                    >
                      Preview Application
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Sample Application Preview Modal */}
      {previewJob && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                  Sample Job Listing Notice
                </p>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                  {previewJob.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewJob(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              This is a clearly labelled sample listing inside Skill2Career so no unverified companies or external links are fabricated. Administrators can publish verified external job board URLs from the Admin Console.
            </p>
            <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
              <p>Company: {previewJob.company}</p>
              <p>Required Skills: {previewJob.requiredSkills.join(', ')}</p>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPreviewJob(null)}
                className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-blue-600 text-white text-xs font-semibold"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
