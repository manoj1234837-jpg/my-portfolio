import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Edit2, Plus, Trash2, X } from 'lucide-react';
import { apiRequest } from '../../../services/api';
import type { Skill } from '../../../types/portfolio';
import { useToast } from '../../common/ToastContext';
import { usePortfolio } from '../../../context/PortfolioContext';
import { ConfirmDialog } from '../../common/ConfirmDialog';

const SKILL_CATEGORIES = [
  'PROGRAMMING LANGUAGES',
  'WEB TECHNOLOGIES',
  'DATABASE TECHNOLOGIES',
  'DEVELOPMENT TOOLS',
  'CORE COMPUTER SCIENCE',
  'MACHINE LEARNING',
];

export function SkillsPanel() {
  const { addToast } = useToast();
  const { refreshPortfolio } = usePortfolio();
  const [skills, setSkills] = useState<Skill[]>([]);
  const [editing, setEditing] = useState<Skill | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Skill | null>(null);

  const [form, setForm] = useState({
    category: 'PROGRAMMING LANGUAGES',
    skillName: '',
    description: '',
    proficiencyLevel: '',
    iconName: 'cpu',
    displayOrder: 0,
  });

  const loadSkills = async () => {
    const res = await apiRequest<{ skills: Skill[] }>('/api/admin/skills');
    setSkills(res.skills);
  };

  useEffect(() => {
    loadSkills();
  }, []);

  const resetForm = () => {
    setEditing(null);
    setForm({
      category: 'PROGRAMMING LANGUAGES',
      skillName: '',
      description: '',
      proficiencyLevel: '',
      iconName: 'cpu',
      displayOrder: skills.length + 1,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const prof =
      form.proficiencyLevel.trim() === '' ? null : Math.min(100, Math.max(1, Number(form.proficiencyLevel)));

    const payload = {
      category: form.category,
      skillName: form.skillName,
      description: form.description,
      proficiencyLevel: Number.isNaN(prof as number) ? null : prof,
      iconName: form.iconName,
      displayOrder: Number(form.displayOrder) || 0,
    };

    try {
      if (editing) {
        await apiRequest(`/api/admin/skills/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        addToast('success', 'Skill updated.');
      } else {
        await apiRequest('/api/admin/skills', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        addToast('success', 'Skill added.');
      }
      resetForm();
      await loadSkills();
      await refreshPortfolio();
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Operation failed.');
    }
  };

  const startEdit = (s: Skill) => {
    setEditing(s);
    setForm({
      category: s.category,
      skillName: s.skillName,
      description: s.description,
      proficiencyLevel: s.proficiencyLevel === null ? '' : String(s.proficiencyLevel),
      iconName: s.iconName,
      displayOrder: s.displayOrder,
    });
  };

  const moveSkill = async (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= skills.length) return;
    const copy = [...skills];
    const [item] = copy.splice(idx, 1);
    copy.splice(targetIdx, 0, item);
    setSkills(copy);
    await apiRequest('/api/admin/skills/reorder', {
      method: 'PATCH',
      body: JSON.stringify({ orderedIds: copy.map((s) => s.id) }),
    });
    await refreshPortfolio();
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    await apiRequest(`/api/admin/skills/${deleteTarget.id}`, { method: 'DELETE' });
    setDeleteTarget(null);
    await loadSkills();
    await refreshPortfolio();
    addToast('success', 'Skill removed.');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-white">Skills Management</h2>
        <p className="text-sm text-slate-400">
          Add, edit, reorder, or remove technical skills. Leave proficiency blank unless you want
          to display a verified percentage bar.
        </p>
      </div>

      {/* Add/Edit Form */}
      <form onSubmit={handleSubmit} className="glass-panel rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-mono text-xs uppercase tracking-wider text-[#00E5FF]">
            {editing ? `Editing: ${editing.skillName}` : 'Add New Skill'}
          </h3>
          {editing && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white"
            >
              <X className="h-3.5 w-3.5" /> Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block font-mono text-xs text-slate-300">CATEGORY</label>
            <input
              list="skill-cats"
              required
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-white"
            />
            <datalist id="skill-cats">
              {SKILL_CATEGORIES.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="mb-1 block font-mono text-xs text-slate-300">SKILL NAME</label>
            <input
              type="text"
              required
              value={form.skillName}
              onChange={(e) => setForm({ ...form, skillName: e.target.value })}
              placeholder="e.g. PyTorch"
              className="w-full rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="mb-1 block font-mono text-xs text-slate-300">
              VERIFIED LEVEL % (OPTIONAL)
            </label>
            <input
              type="number"
              min={1}
              max={100}
              value={form.proficiencyLevel}
              onChange={(e) => setForm({ ...form, proficiencyLevel: e.target.value })}
              placeholder="Leave blank to omit"
              className="w-full rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="mb-1 block font-mono text-xs text-slate-300">DISPLAY ORDER</label>
            <input
              type="number"
              min={0}
              value={form.displayOrder}
              onChange={(e) => setForm({ ...form, displayOrder: Number(e.target.value) })}
              className="w-full rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-white"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block font-mono text-xs text-slate-300">
            USAGE DESCRIPTION (SHOWN ON HOVER)
          </label>
          <input
            type="text"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Brief description of how you apply this skill..."
            className="w-full rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-white"
          />
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#00E5FF] to-[#2563EB] px-4 py-2 text-xs font-semibold text-[#050816]"
        >
          <Plus className="h-4 w-4" />
          <span>{editing ? 'Update Skill' : 'Add Skill'}</span>
        </button>
      </form>

      {/* Skills Table */}
      <div className="glass-panel overflow-hidden rounded-2xl">
        <div className="divide-y divide-slate-800/80">
          {skills.map((s, idx) => (
            <div
              key={s.id}
              className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 hover:bg-white/[0.02]"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-white">{s.skillName}</span>
                  <span className="rounded bg-[#8B5CF6]/15 px-2 py-0.5 font-mono text-[10px] text-[#8B5CF6]">
                    {s.category}
                  </span>
                  {s.proficiencyLevel !== null && (
                    <span className="font-mono text-xs text-[#00E5FF]">{s.proficiencyLevel}%</span>
                  )}
                </div>
                {s.description && <p className="mt-0.5 text-xs text-slate-400">{s.description}</p>}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => moveSkill(idx, -1)}
                  disabled={idx === 0}
                  title="Move up"
                  className="rounded-lg border border-slate-800 p-1.5 text-slate-400 hover:text-white disabled:opacity-30"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveSkill(idx, 1)}
                  disabled={idx === skills.length - 1}
                  title="Move down"
                  className="rounded-lg border border-slate-800 p-1.5 text-slate-400 hover:text-white disabled:opacity-30"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => startEdit(s)}
                  title="Edit"
                  className="rounded-lg border border-slate-800 p-1.5 text-slate-300 hover:border-[#00E5FF] hover:text-[#00E5FF]"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(s)}
                  title="Delete"
                  className="rounded-lg border border-red-500/30 p-1.5 text-red-400 hover:bg-red-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Skill"
        message={`Are you sure you want to remove "${deleteTarget?.skillName}"?`}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
