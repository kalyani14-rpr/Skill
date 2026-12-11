import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Loader2, Search } from 'lucide-react';
import { apiRequest } from '../../api';
import type { Career, CareerCategory, CareerSkill } from '../../types';

type CareerWithSkills = Career & { skills: CareerSkill[] };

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

interface CareerExplorerProps {
  isAuthenticated?: boolean;
  onBackHome?: () => void;
  onSelectForGap?: (careerTitle: string) => void;
  onSelectForRoadmap?: (careerTitle: string) => void;
  onRequireAuth?: () => void;
}

export function CareerExplorer({
  isAuthenticated = false,
  onBackHome,
  onSelectForGap,
  onSelectForRoadmap,
  onRequireAuth,
}: CareerExplorerProps) {
  const [careers, setCareers] = useState<CareerWithSkills[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<'All' | CareerCategory>('All');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<CareerWithSkills | null>(null);

  useEffect(() => {
    apiRequest<{ careers: CareerWithSkills[] }>('/api/careers')
      .then((res) => {
        setCareers(res.careers);
        if (res.careers[0]) setSelected(res.careers[0]);
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = careers.filter((c) => {
    if (category !== 'All' && c.category !== category) return false;
    if (
      search.trim() &&
      !c.title.toLowerCase().includes(search.toLowerCase()) &&
      !c.overview.toLowerCase().includes(search.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          {onBackHome && (
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Home
            </button>
          )}
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Career Explorer
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Inspect required skills, education pathways, responsibilities, and roadmaps across 7 engineering and software tracks.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search career roles..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          />
        </div>
      </div>

      {/* Category tabs */}
      <div className="flex flex-wrap gap-1.5 p-1.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
              category === cat
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-16 text-center text-sm text-slate-500 flex items-center justify-center">
          <Loader2 className="w-5 h-5 animate-spin mr-2" />
          Loading career catalog...
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Role List */}
          <div className="lg:col-span-5 space-y-2.5">
            {filtered.length === 0 ? (
              <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-500">
                No careers match your filter.
              </div>
            ) : (
              filtered.map((car) => {
                const isActive = selected?.id === car.id;
                return (
                  <button
                    key={car.id}
                    type="button"
                    onClick={() => setSelected(car)}
                    className={`w-full text-left p-4 rounded-xl border transition-colors ${
                      isActive
                        ? 'border-blue-600 bg-blue-50/60 dark:bg-blue-950/40 dark:border-blue-500'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
                      {car.category}
                    </p>
                    <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mt-0.5">
                      {car.title}
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-2">
                      {car.overview}
                    </p>
                  </button>
                );
              })
            )}
          </div>

          {/* Right Career Detail */}
          <div className="lg:col-span-7">
            {selected && (
              <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-6">
                <div>
                  <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                    {selected.category}
                  </p>
                  <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-1">
                    {selected.title}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                    {selected.overview}
                  </p>
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-slate-900 dark:text-white mb-2">
                    Educational Requirements
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    {selected.educationalRequirements}
                  </p>
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-slate-900 dark:text-white mb-2">
                    Required Skills
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                    {selected.skills.map((sk) => (
                      <div
                        key={sk.id}
                        className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between"
                      >
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {sk.skillName}
                        </span>
                        <span className="text-xs text-slate-500">{sk.priority}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-slate-900 dark:text-white mb-2">
                    Job Responsibilities
                  </h3>
                  <ul className="space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
                    {selected.responsibilities.map((r, i) => (
                      <li key={i}>· {r}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-slate-900 dark:text-white mb-2">
                    Learning Roadmap Path
                  </h3>
                  <ol className="space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
                    {selected.learningRoadmapSummary.map((step, i) => (
                      <li key={i}>
                        <span className="font-mono text-xs text-blue-600 dark:text-blue-400 mr-2">
                          0{i + 1}.
                        </span>
                        {step}
                      </li>
                    ))}
                  </ol>
                </div>

                {selected.relatedRoles.length > 0 && (
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                    Related Roles: {selected.relatedRoles.join(' · ')}
                  </div>
                )}

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-3">
                  {isAuthenticated && onSelectForGap && onSelectForRoadmap ? (
                    <>
                      <button
                        type="button"
                        onClick={() => onSelectForGap(selected.title)}
                        className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        Analyze Skill Gap
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectForRoadmap(selected.title)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                      >
                        Generate Personalized Roadmap
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </>
                  ) : (
                    onRequireAuth && (
                      <button
                        type="button"
                        onClick={onRequireAuth}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                      >
                        Sign In to Match Your Skills
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
