import { useEffect, useState } from 'react';
import {
  Download,
  Edit2,
  Eye,
  EyeOff,
  FileText,
  ImagePlus,
  Plus,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { apiRequest, apiUrl, uploadWithProgress } from '../../../services/api';
import type { Achievement, ResumeInfo } from '../../../types/portfolio';
import { useToast } from '../../common/ToastContext';
import { usePortfolio } from '../../../context/PortfolioContext';
import { ConfirmDialog } from '../../common/ConfirmDialog';

const ACH_CATEGORIES = [
  'Academic',
  'Technical',
  'Hackathon',
  'Workshop',
  'Competition',
  'Award',
  'Training Program',
  'Professional Recognition',
];

export function AchievementsPanel() {
  const { addToast } = useToast();
  const { refreshPortfolio } = usePortfolio();
  const [items, setItems] = useState<Achievement[]>([]);
  const [editing, setEditing] = useState<Achievement | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Achievement | null>(null);
  const [uploadState, setUploadState] = useState<{
    achievementId: number;
    kind: 'image' | 'document';
    progress: number;
  } | null>(null);

  const [form, setForm] = useState({
    title: '',
    organization: '',
    category: 'Technical',
    description: '',
    date: '',
    verificationUrl: '',
    displayOrder: 1,
    published: true,
  });

  const load = async () => {
    const res = await apiRequest<{ achievements: Achievement[] }>('/api/admin/achievements');
    setItems(res.achievements);
  };

  useEffect(() => {
    load();
  }, []);

  const reset = () => {
    setEditing(null);
    setForm({
      title: '',
      organization: '',
      category: 'Technical',
      description: '',
      date: '',
      verificationUrl: '',
      displayOrder: items.length + 1,
      published: true,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...form,
      date: form.date || null,
      verificationUrl: form.verificationUrl || null,
      displayOrder: Number(form.displayOrder) || 0,
    };

    try {
      if (editing) {
        await apiRequest(`/api/admin/achievements/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        addToast('success', 'Achievement updated.');
      } else {
        await apiRequest('/api/admin/achievements', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        addToast('success', 'Achievement added.');
      }
      reset();
      await load();
      await refreshPortfolio();
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Save failed.');
    }
  };

  const uploadMedia = async (id: number, file: File, kind: 'image' | 'document') => {
    const fd = new FormData();
    fd.append('file', file);
    setUploadState({ achievementId: id, kind, progress: 0 });
    try {
      await uploadWithProgress(
        `/api/admin/achievements/${id}/media?kind=${kind}`,
        fd,
        (progress) => setUploadState({ achievementId: id, kind, progress })
      );
      await load();
      await refreshPortfolio();
      addToast('success', `Uploaded achievement ${kind}.`);
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadState(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    await apiRequest(`/api/admin/achievements/${deleteTarget.id}`, { method: 'DELETE' });
    setDeleteTarget(null);
    await load();
    await refreshPortfolio();
    addToast('success', 'Achievement removed.');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-white">Achievements Management</h2>
        <p className="text-sm text-slate-400">
          Build a public recognition record with its story, date, verification link, and optional
          image or PDF evidence. Save the achievement first, then attach evidence from its record.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="glass-panel rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-mono text-xs uppercase tracking-wider text-[#00E5FF]">
            {editing ? `Editing: ${editing.title}` : 'Add Achievement'}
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
            placeholder="Title *"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-white"
          />
          <input
            type="text"
            placeholder="Issuing Organization"
            value={form.organization}
            onChange={(e) => setForm({ ...form, organization: e.target.value })}
            className="rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-white"
          />
          <select
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className="rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-white"
          >
            {ACH_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Date (optional)"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
            className="rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-white"
          />
          <input
            type="number"
            min="0"
            max="9999"
            placeholder="Display order"
            value={form.displayOrder}
            onChange={(e) => setForm({ ...form, displayOrder: Number(e.target.value) })}
            className="rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-white"
          />
          <input
            type="url"
            placeholder="Verification Link (optional)"
            value={form.verificationUrl}
            onChange={(e) => setForm({ ...form, verificationUrl: e.target.value })}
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

        <textarea
          rows={2}
          placeholder="Achievement description"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          className="w-full rounded-xl border border-slate-700 bg-[#050816] p-3 text-sm text-white"
        />

        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#00E5FF] to-[#2563EB] px-4 py-2 text-xs font-semibold text-[#050816]"
        >
          <Plus className="h-4 w-4" />
          <span>{editing ? 'Update Achievement' : 'Add Achievement'}</span>
        </button>
      </form>

      <div className="space-y-3">
        {items.length === 0 ? (
          <div className="glass-panel rounded-2xl p-8 text-center text-sm text-slate-400">
            No achievements created yet.
          </div>
        ) : (
          items.map((a) => (
            <div
              key={a.id}
              className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-white">{a.title}</span>
                  <span className="rounded bg-[#8B5CF6]/15 px-2 py-0.5 font-mono text-[10px] text-[#8B5CF6]">
                    {a.category}
                  </span>
                  <span
                    className={`rounded px-2 py-0.5 font-mono text-[10px] ${
                      a.published
                        ? 'bg-[#22C55E]/10 text-[#22C55E]'
                        : 'bg-slate-700/50 text-slate-400'
                    }`}
                  >
                    {a.published ? 'PUBLIC' : 'DRAFT'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  {[a.organization, a.date].filter(Boolean).join(' • ') || 'Add an organization or date for context'}
                </p>
                <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                  {a.description || 'No recognition details added yet.'}
                </p>
                <div className="mt-2 flex flex-wrap gap-2 font-mono text-[10px]">
                  <span className={a.imageUrl ? 'text-[#00E5FF]' : 'text-slate-500'}>
                    {a.imageUrl ? 'IMAGE ATTACHED' : 'NO IMAGE'}
                  </span>
                  <span className={a.documentUrl ? 'text-[#C4B5FD]' : 'text-slate-500'}>
                    {a.documentUrl ? 'EVIDENCE ATTACHED' : 'NO EVIDENCE'}
                  </span>
                </div>
                {uploadState?.achievementId === a.id && (
                  <div className="mt-3 max-w-xs">
                    <div className="mb-1 flex justify-between font-mono text-[10px] text-slate-400">
                      <span>Uploading {uploadState.kind}...</span>
                      <span>{uploadState.progress}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full bg-[#8B5CF6] transition-[width]"
                        style={{ width: `${uploadState.progress}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-700 bg-[#050816] px-2.5 py-1.5 font-mono text-[11px] text-slate-300 hover:border-[#00E5FF]">
                  <ImagePlus className="h-3.5 w-3.5 text-[#00E5FF]" />
                  <span>Image</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    disabled={Boolean(uploadState)}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void uploadMedia(a.id, f, 'image');
                      e.target.value = '';
                    }}
                  />
                </label>
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-700 bg-[#050816] px-2.5 py-1.5 font-mono text-[11px] text-slate-300 hover:border-[#8B5CF6]">
                  <FileText className="h-3.5 w-3.5 text-[#8B5CF6]" />
                  <span>Doc</span>
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg"
                    className="hidden"
                    disabled={Boolean(uploadState)}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void uploadMedia(a.id, f, 'document');
                      e.target.value = '';
                    }}
                  />
                </label>
                {a.documentUrl && (
                  <a
                    href={apiUrl(a.documentUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Preview supporting evidence"
                    className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:text-[#C4B5FD]"
                  >
                    <Eye className="h-4 w-4" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setEditing(a);
                    setForm({
                      title: a.title,
                      organization: a.organization,
                      category: a.category,
                      description: a.description,
                      date: a.date || '',
                      verificationUrl: a.verificationUrl || '',
                      displayOrder: a.displayOrder,
                      published: a.published ?? true,
                    });
                  }}
                  className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:text-[#00E5FF]"
                >
                  <Edit2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(a)}
                  className="rounded-lg border border-red-500/30 p-2 text-red-400 hover:bg-red-500/10"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Achievement"
        message={`Delete "${deleteTarget?.title}"?`}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

export function ResumePanel() {
  const { addToast } = useToast();
  const { refreshPortfolio } = usePortfolio();
  const [resumes, setResumes] = useState<ResumeInfo[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('Manojkumar G M – Resume');
  const [version, setVersion] = useState('v2.0');
  const [notes, setNotes] = useState('');
  const [publishNow, setPublishNow] = useState(true);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ResumeInfo | null>(null);

  const load = async () => {
    const res = await apiRequest<{ resumes: ResumeInfo[] }>('/api/admin/resumes');
    setResumes(res.resumes);
  };

  useEffect(() => {
    load();
  }, []);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      addToast('error', 'Select a PDF resume file first.');
      return;
    }
    if (file.type !== 'application/pdf') {
      addToast('error', 'Only PDF files are accepted for resumes.');
      return;
    }

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('title', title);
      fd.append('version', version);
      fd.append('notes', notes);
      fd.append('published', String(publishNow));

      await uploadWithProgress('/api/admin/resumes', fd, setProgress);
      setFile(null);
      setNotes('');
      setProgress(0);
      await load();
      await refreshPortfolio();
      addToast('success', 'New resume version uploaded.');
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Resume upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const togglePublish = async (r: ResumeInfo) => {
    await apiRequest(`/api/admin/resumes/${r.id}/publish`, {
      method: 'PUT',
      body: JSON.stringify({ published: !r.published }),
    });
    await load();
    await refreshPortfolio();
    addToast('success', `Resume ${r.version} ${!r.published ? 'set as public version' : 'unpublished'}.`);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    await apiRequest(`/api/admin/resumes/${deleteTarget.id}`, { method: 'DELETE' });
    setDeleteTarget(null);
    await load();
    await refreshPortfolio();
    addToast('success', 'Outdated resume deleted.');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-white">Resume Management</h2>
        <p className="text-sm text-slate-400">
          Upload updated PDF resumes, replace the active public version, or remove outdated
          versions without editing source code.
        </p>
      </div>

      <form onSubmit={handleUpload} className="glass-panel rounded-2xl p-6 space-y-4">
        <h3 className="font-mono text-xs uppercase tracking-wider text-[#00E5FF]">
          Upload New Resume PDF
        </h3>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <input
            type="text"
            required
            placeholder="Resume Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-white"
          />
          <input
            type="text"
            required
            placeholder="Version (e.g. v2.0)"
            value={version}
            onChange={(e) => setVersion(e.target.value)}
            className="rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-white"
          />
          <input
            type="text"
            placeholder="Version notes (optional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-white"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-dashed border-slate-700 bg-[#050816]/75 p-4">
          <label className="cursor-pointer font-mono text-xs text-[#00E5FF] hover:underline">
            {file ? `Selected: ${file.name}` : 'Click to choose PDF resume (Max 10 MB)'}
            <input
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </label>
          <label className="flex items-center gap-2 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={publishNow}
              onChange={(e) => setPublishNow(e.target.checked)}
              className="accent-[#00E5FF]"
            />
            <span>Publish immediately as active public resume</span>
          </label>
        </div>

        {uploading && (
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
            <div className="h-full bg-[#00E5FF]" style={{ width: `${progress}%` }} />
          </div>
        )}

        <button
          type="submit"
          disabled={uploading}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#00E5FF] to-[#2563EB] px-5 py-2.5 text-xs font-semibold text-[#050816]"
        >
          <UploadCloud className="h-4 w-4" />
          <span>Upload Resume PDF</span>
        </button>
      </form>

      <div className="space-y-3">
        {resumes.map((r) => (
          <div
            key={r.id}
            className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5"
          >
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-white">{r.title}</span>
                <span className="rounded bg-[#00E5FF]/15 px-2 py-0.5 font-mono text-xs text-[#00E5FF]">
                  {r.version}
                </span>
                {r.published && (
                  <span className="rounded-full bg-[#22C55E]/15 px-2.5 py-0.5 font-mono text-[10px] text-[#22C55E]">
                    ACTIVE PUBLIC RESUME
                  </span>
                )}
              </div>
              <div className="mt-1 font-mono text-xs text-slate-400">
                {r.originalFilename} • {(r.fileSize / 1024).toFixed(1)} KB •{' '}
                {new Date(r.uploadedAt).toLocaleString()}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <a
                href={apiUrl(r.viewUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-slate-700 px-3 py-1.5 font-mono text-xs text-slate-200 hover:border-[#00E5FF]"
              >
                View
              </a>
              <a
                href={apiUrl(r.downloadUrl)}
                className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:text-[#00E5FF]"
                title="Download"
              >
                <Download className="h-4 w-4" />
              </a>
              <button
                type="button"
                onClick={() => togglePublish(r)}
                title={r.published ? 'Unpublish' : 'Set Active Public Resume'}
                className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:text-[#22C55E]"
              >
                {r.published ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(r)}
                className="rounded-lg border border-red-500/30 p-2 text-red-400 hover:bg-red-500/10"
                title="Delete"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Resume Version"
        message={`Delete resume version "${deleteTarget?.version}" (${deleteTarget?.originalFilename})?`}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
