import { useEffect, useState } from 'react';
import { Edit2, Eye, EyeOff, ImagePlus, Plus, Trash2, X } from 'lucide-react';
import { apiRequest, apiUrl, uploadWithProgress } from '../../../services/api';
import type { Project } from '../../../types/portfolio';
import { useToast } from '../../common/ToastContext';
import { usePortfolio } from '../../../context/PortfolioContext';
import { ConfirmDialog } from '../../common/ConfirmDialog';

const CATEGORIES = [
  'Machine Learning',
  'Artificial Intelligence',
  'Web Development',
  'Software Development',
  'Database Applications',
];

export function ProjectsPanel() {
  const { addToast } = useToast();
  const { refreshPortfolio } = usePortfolio();
  const [projects, setProjects] = useState<Project[]>([]);
  const [editing, setEditing] = useState<Project | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);

  const [form, setForm] = useState({
    title: '',
    description: '',
    problemStatement: '',
    solution: '',
    category: 'Machine Learning',
    technologiesText: '',
    featuresText: '',
    githubUrl: '',
    liveUrl: '',
    status: 'Completed',
    completionDate: '',
    displayOrder: 0,
    published: true,
  });

  const load = async () => {
    const res = await apiRequest<{ projects: Project[] }>('/api/admin/projects');
    setProjects(res.projects);
  };

  useEffect(() => {
    load();
  }, []);

  const resetForm = () => {
    setEditing(null);
    setForm({
      title: '',
      description: '',
      problemStatement: '',
      solution: '',
      category: 'Machine Learning',
      technologiesText: '',
      featuresText: '',
      githubUrl: '',
      liveUrl: '',
      status: 'Completed',
      completionDate: '',
      displayOrder: projects.length + 1,
      published: true,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      title: form.title,
      description: form.description,
      problemStatement: form.problemStatement,
      solution: form.solution,
      category: form.category,
      technologies: form.technologiesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      features: form.featuresText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      githubUrl: form.githubUrl.trim() || null,
      liveUrl: form.liveUrl.trim() || null,
      status: form.status,
      completionDate: form.completionDate.trim() || null,
      displayOrder: Number(form.displayOrder) || 0,
      published: form.published,
    };

    try {
      if (editing) {
        await apiRequest(`/api/admin/projects/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        addToast('success', `Updated project "${form.title}".`);
      } else {
        await apiRequest('/api/admin/projects', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        addToast('success', `Created project "${form.title}".`);
      }
      resetForm();
      await load();
      await refreshPortfolio();
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Save failed.');
    }
  };

  const startEdit = (p: Project) => {
    setEditing(p);
    setForm({
      title: p.title,
      description: p.description,
      problemStatement: p.problemStatement,
      solution: p.solution,
      category: p.category,
      technologiesText: p.technologies.join(', '),
      featuresText: p.features.join('\n'),
      githubUrl: p.githubUrl || '',
      liveUrl: p.liveUrl || '',
      status: p.status,
      completionDate: p.completionDate || '',
      displayOrder: p.displayOrder,
      published: p.published,
    });
  };

  const togglePublish = async (p: Project) => {
    await apiRequest(`/api/admin/projects/${p.id}`, {
      method: 'PUT',
      body: JSON.stringify({ ...p, published: !p.published }),
    });
    await load();
    await refreshPortfolio();
    addToast('info', `${p.title} ${!p.published ? 'published' : 'unpublished'}.`);
  };

  const uploadImage = async (projectId: number, file: File, mode: 'cover' | 'screenshot') => {
    const fd = new FormData();
    fd.append('file', file);
    try {
      await uploadWithProgress(`/api/admin/projects/${projectId}/image?mode=${mode}`, fd);
      await load();
      await refreshPortfolio();
      addToast('success', `Uploaded project ${mode} image.`);
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Image upload failed.');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    await apiRequest(`/api/admin/projects/${deleteTarget.id}`, { method: 'DELETE' });
    setDeleteTarget(null);
    await load();
    await refreshPortfolio();
    addToast('success', 'Project deleted.');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-white">Project Management</h2>
        <p className="text-sm text-slate-400">
          Create unlimited projects, manage screenshots, toggle visibility, and update technical details.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="glass-panel rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-mono text-xs uppercase tracking-wider text-[#00E5FF]">
            {editing ? `Editing: ${editing.title}` : 'Create New Project'}
          </h3>
          {editing && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white"
            >
              <X className="h-3.5 w-3.5" /> Cancel
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="mb-1 block font-mono text-xs text-slate-300">PROJECT TITLE *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="mb-1 block font-mono text-xs text-slate-300">CATEGORY *</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-white"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block font-mono text-xs text-slate-300">STATUS</label>
            <input
              type="text"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-white"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block font-mono text-xs text-slate-300">DESCRIPTION *</label>
          <textarea
            rows={3}
            required
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full rounded-xl border border-slate-700 bg-[#050816] p-3 text-sm text-white"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block font-mono text-xs text-slate-300">PROBLEM STATEMENT</label>
            <textarea
              rows={2}
              value={form.problemStatement}
              onChange={(e) => setForm({ ...form, problemStatement: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-[#050816] p-3 text-sm text-white"
            />
          </div>
          <div>
            <label className="mb-1 block font-mono text-xs text-slate-300">SOLUTION</label>
            <textarea
              rows={2}
              value={form.solution}
              onChange={(e) => setForm({ ...form, solution: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-[#050816] p-3 text-sm text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block font-mono text-xs text-slate-300">
              TECHNOLOGIES (Comma separated)
            </label>
            <input
              type="text"
              value={form.technologiesText}
              onChange={(e) => setForm({ ...form, technologiesText: e.target.value })}
              placeholder="Python, TF-IDF, NLP"
              className="w-full rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="mb-1 block font-mono text-xs text-slate-300">
              KEY FEATURES (One per line)
            </label>
            <textarea
              rows={2}
              value={form.featuresText}
              onChange={(e) => setForm({ ...form, featuresText: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-[#050816] p-3 text-sm text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="url"
            placeholder="GitHub URL (optional)"
            value={form.githubUrl}
            onChange={(e) => setForm({ ...form, githubUrl: e.target.value })}
            className="rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-white"
          />
          <input
            type="url"
            placeholder="Live Demo URL (optional)"
            value={form.liveUrl}
            onChange={(e) => setForm({ ...form, liveUrl: e.target.value })}
            className="rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-white"
          />
          <input
            type="text"
            placeholder="Completion Date (optional)"
            value={form.completionDate}
            onChange={(e) => setForm({ ...form, completionDate: e.target.value })}
            className="rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-white"
          />
          <label className="flex items-center gap-2 rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-slate-200">
            <input
              type="checkbox"
              checked={form.published}
              onChange={(e) => setForm({ ...form, published: e.target.checked })}
              className="accent-[#00E5FF]"
            />
            <span>Published publicly</span>
          </label>
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#00E5FF] to-[#2563EB] px-5 py-2.5 text-xs font-semibold text-[#050816]"
        >
          <Plus className="h-4 w-4" />
          <span>{editing ? 'Save Changes' : 'Create Project'}</span>
        </button>
      </form>

      {/* Projects List */}
      <div className="space-y-3">
        {projects.map((p) => (
          <div
            key={p.id}
            className="glass-panel flex flex-col justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-4 min-w-0">
              {p.imageUrl && (
                <img
                  src={apiUrl(p.imageUrl)}
                  alt={p.title}
                  className="h-16 w-24 shrink-0 rounded-xl border border-slate-800 object-cover"
                />
              )}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-lg font-semibold text-white">{p.title}</span>
                  <span className="rounded-full border border-[#8B5CF6]/40 bg-[#8B5CF6]/10 px-2 py-0.5 font-mono text-[10px] text-[#8B5CF6]">
                    {p.category}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[10px] ${
                      p.published
                        ? 'bg-[#22C55E]/15 text-[#22C55E]'
                        : 'bg-amber-500/15 text-amber-300'
                    }`}
                  >
                    {p.published ? 'PUBLISHED' : 'DRAFT'}
                  </span>
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-slate-400">{p.description}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-700 bg-[#050816] px-2.5 py-1.5 font-mono text-[11px] text-slate-300 hover:border-[#00E5FF]">
                <ImagePlus className="h-3.5 w-3.5 text-[#00E5FF]" />
                <span>Cover</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadImage(p.id, f, 'cover');
                  }}
                />
              </label>

              <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-700 bg-[#050816] px-2.5 py-1.5 font-mono text-[11px] text-slate-300 hover:border-[#8B5CF6]">
                <ImagePlus className="h-3.5 w-3.5 text-[#8B5CF6]" />
                <span>+Shot</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadImage(p.id, f, 'screenshot');
                  }}
                />
              </label>

              <button
                type="button"
                onClick={() => togglePublish(p)}
                title={p.published ? 'Unpublish' : 'Publish'}
                className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:text-[#00E5FF]"
              >
                {p.published ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
              </button>

              <button
                type="button"
                onClick={() => startEdit(p)}
                title="Edit"
                className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:border-[#00E5FF] hover:text-[#00E5FF]"
              >
                <Edit2 className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => setDeleteTarget(p)}
                title="Delete"
                className="rounded-lg border border-red-500/30 p-2 text-red-400 hover:bg-red-500/10"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Project"
        message={`Delete "${deleteTarget?.title}" and its uploaded screenshots permanently?`}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
