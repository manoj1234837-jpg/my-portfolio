import { useEffect, useState } from 'react';
import { Edit2, Plus, Trash2, Upload, X } from 'lucide-react';
import { apiRequest, uploadWithProgress } from '../../../services/api';
import type { Education, Internship } from '../../../types/portfolio';
import { useToast } from '../../common/ToastContext';
import { usePortfolio } from '../../../context/PortfolioContext';
import { ConfirmDialog } from '../../common/ConfirmDialog';

export function InternshipsPanel() {
  const { addToast } = useToast();
  const { refreshPortfolio } = usePortfolio();
  const [items, setItems] = useState<Internship[]>([]);
  const [editing, setEditing] = useState<Internship | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Internship | null>(null);

  const [form, setForm] = useState({
    organization: '',
    designation: '',
    duration: '',
    startDate: '',
    endDate: '',
    description: '',
    responsibilitiesText: '',
    displayOrder: 1,
    published: true,
  });

  const load = async () => {
    const res = await apiRequest<{ internships: Internship[] }>('/api/admin/internships');
    setItems(res.internships);
  };

  useEffect(() => {
    load();
  }, []);

  const reset = () => {
    setEditing(null);
    setForm({
      organization: '',
      designation: '',
      duration: '',
      startDate: '',
      endDate: '',
      description: '',
      responsibilitiesText: '',
      displayOrder: items.length + 1,
      published: true,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      organization: form.organization,
      designation: form.designation,
      duration: form.duration,
      startDate: form.startDate || null,
      endDate: form.endDate || null,
      description: form.description,
      responsibilities: form.responsibilitiesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      displayOrder: Number(form.displayOrder) || 0,
      published: form.published,
    };

    try {
      if (editing) {
        await apiRequest(`/api/admin/internships/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        addToast('success', 'Internship updated.');
      } else {
        await apiRequest('/api/admin/internships', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        addToast('success', 'Internship added.');
      }
      reset();
      await load();
      await refreshPortfolio();
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Save failed.');
    }
  };

  const uploadDoc = async (id: number, file: File, field: 'certificate' | 'supporting') => {
    const fd = new FormData();
    fd.append('file', file);
    try {
      await uploadWithProgress(`/api/admin/internships/${id}/file?field=${field}`, fd);
      await load();
      await refreshPortfolio();
      addToast('success', 'Internship document uploaded.');
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Upload failed.');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    await apiRequest(`/api/admin/internships/${deleteTarget.id}`, { method: 'DELETE' });
    setDeleteTarget(null);
    await load();
    await refreshPortfolio();
    addToast('success', 'Internship deleted.');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-white">Internship Management</h2>
        <p className="text-sm text-slate-400">
          Update internship organization, designation, dates, responsibilities, and supporting documents.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="glass-panel rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-mono text-xs uppercase tracking-wider text-[#00E5FF]">
            {editing ? `Editing: ${editing.designation}` : 'Add Internship Record'}
          </h3>
          {editing && (
            <button type="button" onClick={reset} className="text-xs text-slate-400 hover:text-white">
              <X className="inline h-3.5 w-3.5" /> Cancel
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <input
            type="text"
            required
            placeholder="Job Designation *"
            value={form.designation}
            onChange={(e) => setForm({ ...form, designation: e.target.value })}
            className="rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-white"
          />
          <input
            type="text"
            placeholder="Organization"
            value={form.organization}
            onChange={(e) => setForm({ ...form, organization: e.target.value })}
            className="rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-white"
          />
          <input
            type="text"
            placeholder="Duration (e.g. 15 Days)"
            value={form.duration}
            onChange={(e) => setForm({ ...form, duration: e.target.value })}
            className="rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-white"
          />
          <input
            type="text"
            placeholder="Start Date (optional)"
            value={form.startDate}
            onChange={(e) => setForm({ ...form, startDate: e.target.value })}
            className="rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-white"
          />
          <input
            type="text"
            placeholder="End Date (optional)"
            value={form.endDate}
            onChange={(e) => setForm({ ...form, endDate: e.target.value })}
            className="rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-white"
          />
          <label className="flex items-center gap-2 rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-slate-200">
            <input
              type="checkbox"
              checked={form.published}
              onChange={(e) => setForm({ ...form, published: e.target.checked })}
              className="accent-[#00E5FF]"
            />
            <span>Published</span>
          </label>
        </div>

        <textarea
          rows={2}
          placeholder="Summary description"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          className="w-full rounded-xl border border-slate-700 bg-[#050816] p-3 text-sm text-white"
        />
        <textarea
          rows={3}
          placeholder="Responsibilities (one per line)"
          value={form.responsibilitiesText}
          onChange={(e) => setForm({ ...form, responsibilitiesText: e.target.value })}
          className="w-full rounded-xl border border-slate-700 bg-[#050816] p-3 text-sm text-white"
        />

        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#00E5FF] to-[#2563EB] px-4 py-2 text-xs font-semibold text-[#050816]"
        >
          <Plus className="h-4 w-4" />
          <span>{editing ? 'Update Internship' : 'Add Internship'}</span>
        </button>
      </form>

      <div className="space-y-3">
        {items.map((item) => (
          <div
            key={item.id}
            className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5"
          >
            <div>
              <div className="font-semibold text-white">
                {item.designation} {item.organization ? `@ ${item.organization}` : ''}
              </div>
              <div className="font-mono text-xs text-[#00E5FF]">{item.duration}</div>
              <p className="mt-1 text-xs text-slate-400">{item.description}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-700 bg-[#050816] px-2.5 py-1.5 font-mono text-[11px] text-slate-300 hover:border-[#00E5FF]">
                <Upload className="h-3.5 w-3.5 text-[#00E5FF]" />
                <span>Cert</span>
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadDoc(item.id, f, 'certificate');
                  }}
                />
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-700 bg-[#050816] px-2.5 py-1.5 font-mono text-[11px] text-slate-300 hover:border-[#8B5CF6]">
                <Upload className="h-3.5 w-3.5 text-[#8B5CF6]" />
                <span>Doc</span>
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadDoc(item.id, f, 'supporting');
                  }}
                />
              </label>
              <button
                type="button"
                onClick={() => {
                  setEditing(item);
                  setForm({
                    organization: item.organization,
                    designation: item.designation,
                    duration: item.duration,
                    startDate: item.startDate || '',
                    endDate: item.endDate || '',
                    description: item.description,
                    responsibilitiesText: item.responsibilities.join('\n'),
                    displayOrder: item.displayOrder,
                    published: item.published ?? true,
                  });
                }}
                className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:text-[#00E5FF]"
              >
                <Edit2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(item)}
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
        title="Delete Internship"
        message={`Delete "${deleteTarget?.designation}"?`}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

export function EducationPanel() {
  const { addToast } = useToast();
  const { refreshPortfolio } = usePortfolio();
  const [items, setItems] = useState<Education[]>([]);
  const [editing, setEditing] = useState<Education | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Education | null>(null);

  const [form, setForm] = useState({
    degree: '',
    institution: '',
    department: '',
    academicYear: '',
    cgpa: '',
    percentage: '',
    score: '',
    startDate: '',
    endDate: '',
    description: '',
    displayOrder: 1,
    published: true,
  });

  const load = async () => {
    const res = await apiRequest<{ education: Education[] }>('/api/admin/education');
    setItems(res.education);
  };

  useEffect(() => {
    load();
  }, []);

  const reset = () => {
    setEditing(null);
    setForm({
      degree: '',
      institution: '',
      department: '',
      academicYear: '',
      cgpa: '',
      percentage: '',
      score: '',
      startDate: '',
      endDate: '',
      description: '',
      displayOrder: items.length + 1,
      published: true,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      degree: form.degree,
      institution: form.institution,
      department: form.department,
      academicYear: form.academicYear,
      cgpa: form.cgpa || null,
      percentage: form.percentage || null,
      score: form.score || null,
      startDate: form.startDate || null,
      endDate: form.endDate || null,
      description: form.description,
      displayOrder: Number(form.displayOrder) || 0,
      published: form.published,
    };

    try {
      if (editing) {
        await apiRequest(`/api/admin/education/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        addToast('success', 'Education record updated.');
      } else {
        await apiRequest('/api/admin/education', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        addToast('success', 'Education record added.');
      }
      reset();
      await load();
      await refreshPortfolio();
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Save failed.');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    await apiRequest(`/api/admin/education/${deleteTarget.id}`, { method: 'DELETE' });
    setDeleteTarget(null);
    await load();
    await refreshPortfolio();
    addToast('success', 'Education record removed.');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-white">Education Management</h2>
        <p className="text-sm text-slate-400">
          Update degree details, CGPA, percentages, academic scores, and dates.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="glass-panel rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-mono text-xs uppercase tracking-wider text-[#00E5FF]">
            {editing ? `Editing: ${editing.degree}` : 'Add Education Record'}
          </h3>
          {editing && (
            <button type="button" onClick={reset} className="text-xs text-slate-400 hover:text-white">
              <X className="inline h-3.5 w-3.5" /> Cancel
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <input
            type="text"
            required
            placeholder="Degree / Program *"
            value={form.degree}
            onChange={(e) => setForm({ ...form, degree: e.target.value })}
            className="rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-white"
          />
          <input
            type="text"
            required
            placeholder="Institution *"
            value={form.institution}
            onChange={(e) => setForm({ ...form, institution: e.target.value })}
            className="rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-white"
          />
          <input
            type="text"
            placeholder="Department / Group"
            value={form.department}
            onChange={(e) => setForm({ ...form, department: e.target.value })}
            className="rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-white"
          />
          <input
            type="text"
            placeholder="Academic Year (e.g. Third Year)"
            value={form.academicYear}
            onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
            className="rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-white"
          />
          <input
            type="text"
            placeholder="CGPA (optional)"
            value={form.cgpa}
            onChange={(e) => setForm({ ...form, cgpa: e.target.value })}
            className="rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-white"
          />
          <input
            type="text"
            placeholder="Percentage (optional)"
            value={form.percentage}
            onChange={(e) => setForm({ ...form, percentage: e.target.value })}
            className="rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-white"
          />
          <input
            type="text"
            placeholder="Score (e.g. 459/600)"
            value={form.score}
            onChange={(e) => setForm({ ...form, score: e.target.value })}
            className="rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-white"
          />
          <input
            type="text"
            placeholder="Start Date (optional)"
            value={form.startDate}
            onChange={(e) => setForm({ ...form, startDate: e.target.value })}
            className="rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-white"
          />
          <input
            type="text"
            placeholder="End Date (optional)"
            value={form.endDate}
            onChange={(e) => setForm({ ...form, endDate: e.target.value })}
            className="rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-white"
          />
        </div>

        <textarea
          rows={2}
          placeholder="Description"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          className="w-full rounded-xl border border-slate-700 bg-[#050816] p-3 text-sm text-white"
        />

        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#00E5FF] to-[#2563EB] px-4 py-2 text-xs font-semibold text-[#050816]"
        >
          <Plus className="h-4 w-4" />
          <span>{editing ? 'Update Education' : 'Add Education'}</span>
        </button>
      </form>

      <div className="space-y-3">
        {items.map((edu) => (
          <div
            key={edu.id}
            className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5"
          >
            <div>
              <div className="font-semibold text-white">{edu.degree}</div>
              <div className="text-xs text-[#00E5FF]">{edu.institution}</div>
              <div className="mt-1 font-mono text-xs text-slate-400">
                {[edu.academicYear, edu.cgpa ? `CGPA: ${edu.cgpa}` : null, edu.percentage, edu.score]
                  .filter(Boolean)
                  .join(' • ')}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditing(edu);
                  setForm({
                    degree: edu.degree,
                    institution: edu.institution,
                    department: edu.department,
                    academicYear: edu.academicYear,
                    cgpa: edu.cgpa || '',
                    percentage: edu.percentage || '',
                    score: edu.score || '',
                    startDate: edu.startDate || '',
                    endDate: edu.endDate || '',
                    description: edu.description,
                    displayOrder: edu.displayOrder,
                    published: edu.published ?? true,
                  });
                }}
                className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:text-[#00E5FF]"
              >
                <Edit2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(edu)}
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
        title="Delete Education Record"
        message={`Delete "${deleteTarget?.degree}"?`}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
