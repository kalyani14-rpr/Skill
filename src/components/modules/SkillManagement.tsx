import React, { useEffect, useState } from 'react';
import { Check, Loader2, Pencil, Plus, Trash2, X } from 'lucide-react';
import { apiRequest } from '../../api';
import { useAuth } from '../../context/AuthContext';
import type { ProficiencyLevel, Skill, SkillCategory, UserSkill } from '../../types';

const CATEGORIES: SkillCategory[] = [
  'Programming',
  'Web Development',
  'Electronics',
  'VLSI',
  'Embedded Systems',
  'Data Science',
  'Communication',
];

const PROFICIENCIES: ProficiencyLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

export function SkillManagement() {
  const { token } = useAuth();
  const [catalog, setCatalog] = useState<Skill[]>([]);
  const [userSkills, setUserSkills] = useState<UserSkill[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [activeCategory, setActiveCategory] = useState<'All' | SkillCategory>('All');

  // Add form state
  const [skillName, setSkillName] = useState('');
  const [category, setCategory] = useState<SkillCategory>('Programming');
  const [proficiency, setProficiency] = useState<ProficiencyLevel>('Intermediate');
  const [progress, setProgress] = useState(60);

  // Edit inline state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editProficiency, setEditProficiency] = useState<ProficiencyLevel>('Intermediate');
  const [editProgress, setEditProgress] = useState(60);

  const fetchAll = async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const [catRes, userRes] = await Promise.all([
        apiRequest<{ skills: Skill[] }>('/api/skills/catalog'),
        apiRequest<{ skills: UserSkill[] }>('/api/user-skills', { token }),
      ]);
      setCatalog(catRes.skills);
      setUserSkills(userRes.skills);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load skills.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, [token]);

  const handleAddSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !skillName.trim()) return;
    setSaving(true);
    setError('');
    try {
      const matchedCatalog = catalog.find(
        (s) => s.name.toLowerCase() === skillName.trim().toLowerCase()
      );
      const res = await apiRequest<{ skill: UserSkill }>('/api/user-skills', {
        method: 'POST',
        token,
        body: {
          skillId: matchedCatalog?.id,
          skillName: skillName.trim(),
          category,
          proficiency,
          progress,
        },
      });
      setUserSkills((prev) => [...prev, res.skill]);
      setSkillName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add skill.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickAdd = async (sk: Skill) => {
    if (!token) return;
    setSaving(true);
    setError('');
    try {
      const res = await apiRequest<{ skill: UserSkill }>('/api/user-skills', {
        method: 'POST',
        token,
        body: {
          skillId: sk.id,
          skillName: sk.name,
          category: sk.category,
          proficiency: 'Intermediate',
          progress: 60,
        },
      });
      setUserSkills((prev) => [...prev, res.skill]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add skill.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEdit = async (id: string) => {
    if (!token) return;
    setError('');
    try {
      const res = await apiRequest<{ skill: UserSkill }>(`/api/user-skills/${id}`, {
        method: 'PUT',
        token,
        body: { proficiency: editProficiency, progress: editProgress },
      });
      setUserSkills((prev) => prev.map((item) => (item.id === id ? res.skill : item)));
      setEditingId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update skill.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!token) return;
    setError('');
    try {
      await apiRequest(`/api/user-skills/${id}`, { method: 'DELETE', token });
      setUserSkills((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete skill.');
    }
  };

  const userSkillNamesLower = new Set(userSkills.map((s) => s.skillName.toLowerCase()));
  const filteredUserSkills =
    activeCategory === 'All'
      ? userSkills
      : userSkills.filter((s) => s.category === activeCategory);

  const filteredCatalog =
    activeCategory === 'All'
      ? catalog
      : catalog.filter((s) => s.category === activeCategory);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Skill Management Matrix
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Add, edit, and track your proficiency across all 7 engineering & professional categories.
          </p>
        </div>
        <div className="font-mono text-sm tabular-nums text-slate-600 dark:text-slate-300">
          Total Skills: <strong className="text-slate-900 dark:text-white">{userSkills.length}</strong>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Add Custom or Catalog Skill Form */}
      <form
        onSubmit={handleAddSkill}
        className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4"
      >
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
          Add New Skill
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 items-end">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Skill Name
            </label>
            <input
              type="text"
              required
              value={skillName}
              onChange={(e) => setSkillName(e.target.value)}
              placeholder="e.g. SystemVerilog, React"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as SkillCategory)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Proficiency
            </label>
            <select
              value={proficiency}
              onChange={(e) => {
                const val = e.target.value as ProficiencyLevel;
                setProficiency(val);
                setProgress(val === 'Advanced' ? 85 : val === 'Intermediate' ? 60 : 30);
              }}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {PROFICIENCIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Progress ({progress}%)
            </label>
            <input
              type="range"
              min={10}
              max={100}
              step={5}
              value={progress}
              onChange={(e) => setProgress(Number(e.target.value))}
              className="w-full accent-blue-600"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Add Skill
          </button>
        </div>
      </form>

      {/* Category Filter Bar */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        {(['All', ...CATEGORIES] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setActiveCategory(cat)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
              activeCategory === cat
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* User's Active Skills */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Your Active Skills ({filteredUserSkills.length})
          </h2>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading skills...</div>
        ) : filteredUserSkills.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No skills added in this category yet. Use the form above or quick-add from the catalog below.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredUserSkills.map((sk) => {
              const isEditing = editingId === sk.id;
              return (
                <div
                  key={sk.id}
                  className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="font-semibold text-sm text-slate-900 dark:text-white">
                        {sk.skillName}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {sk.category} · {sk.proficiency}
                      </span>
                    </div>

                    {isEditing ? (
                      <div className="mt-3 flex flex-wrap items-center gap-4">
                        <select
                          value={editProficiency}
                          onChange={(e) => setEditProficiency(e.target.value as ProficiencyLevel)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                        >
                          {PROFICIENCIES.map((p) => (
                            <option key={p} value={p}>
                              {p}
                            </option>
                          ))}
                        </select>
                        <div className="flex items-center gap-2">
                          <input
                            type="range"
                            min={10}
                            max={100}
                            step={5}
                            value={editProgress}
                            onChange={(e) => setEditProgress(Number(e.target.value))}
                            className="accent-blue-600"
                          />
                          <span className="font-mono text-xs tabular-nums w-10">{editProgress}%</span>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-2 flex items-center gap-3 max-w-md">
                        <div className="flex-1 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-blue-600 dark:bg-blue-500 rounded-full transition-all"
                            style={{ width: `${sk.progress}%` }}
                          />
                        </div>
                        <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300 w-10 text-right">
                          {sk.progress}%
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isEditing ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(sk.id)}
                          aria-label="Save Skill"
                          className="p-2 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          aria-label="Cancel Edit"
                          className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(sk.id);
                            setEditProficiency(sk.proficiency);
                            setEditProgress(sk.progress);
                          }}
                          aria-label={`Edit ${sk.skillName}`}
                          className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(sk.id)}
                          aria-label={`Delete ${sk.skillName}`}
                          className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Quick-Add Core Skill Catalog */}
      <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-1">
          Standard Skill Catalog — Quick Add
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
          Click any unadded skill below to add it to your profile immediately.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredCatalog.map((sk) => {
            const added = userSkillNamesLower.has(sk.name.toLowerCase());
            return (
              <div
                key={sk.id}
                className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {sk.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {sk.category}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={added || saving}
                  onClick={() => handleQuickAdd(sk)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    added
                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-default'
                      : 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900'
                  }`}
                >
                  {added ? 'Added' : '+ Add'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
