import { useCallback, useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Download,
  Edit2,
  Eye,
  EyeOff,
  FileCheck,
  RefreshCw,
  Search,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { apiRequest, apiUrl, uploadWithProgress } from '../../../services/api';
import type { Certificate } from '../../../types/portfolio';
import { useToast } from '../../common/ToastContext';
import { usePortfolio } from '../../../context/PortfolioContext';
import { ConfirmDialog } from '../../common/ConfirmDialog';

const CERT_CATEGORIES = [
  'Machine Learning',
  'Artificial Intelligence',
  'Programming',
  'Web Development',
  'Cloud & DevOps',
  'Database',
  'Workshops & Training',
  'General',
];

const ALLOWED_TYPES = ['application/pdf', 'image/png', 'image/jpeg'];
const MAX_SIZE_BYTES = 10 * 1024 * 1024;

export function CertificatesPanel() {
  const { addToast } = useToast();
  const { refreshPortfolio } = usePortfolio();

  const [certs, setCerts] = useState<Certificate[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<'order' | 'newest' | 'title'>('order');

  const [dragging, setDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploading, setUploading] = useState(false);

  const [editing, setEditing] = useState<Certificate | null>(null);
  const [previewCert, setPreviewCert] = useState<Certificate | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Certificate | null>(null);

  const [form, setForm] = useState({
    title: '',
    organization: '',
    description: '',
    issueDate: '',
    credentialId: '',
    verificationUrl: '',
    category: 'Machine Learning',
    displayOrder: 0,
    published: true,
  });

  const load = useCallback(async () => {
    const params = new URLSearchParams({
      q: search,
      sort,
      page: String(page),
      limit: '10',
    });
    const res = await apiRequest<{
      certificates: Certificate[];
      total: number;
      totalPages: number;
    }>(`/api/admin/certificates?${params.toString()}`);
    setCerts(res.certificates);
    setTotal(res.total);
    setTotalPages(res.totalPages);
  }, [search, sort, page]);

  useEffect(() => {
    load();
  }, [load]);

  const handleFilePick = (file: File) => {
    if (!ALLOWED_TYPES.includes(file.type)) {
      addToast('error', 'Only PDF, PNG, and JPG certificate files are allowed.');
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      addToast('error', 'Certificate file exceeds 10 MB limit.');
      return;
    }
    if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    setSelectedFile(file);
    setLocalPreviewUrl(URL.createObjectURL(file));
  };

  const resetForm = () => {
    setEditing(null);
    setSelectedFile(null);
    if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    setLocalPreviewUrl(null);
    setUploadProgress(0);
    setForm({
      title: '',
      organization: '',
      description: '',
      issueDate: '',
      credentialId: '',
      verificationUrl: '',
      category: 'Machine Learning',
      displayOrder: total + 1,
      published: true,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await apiRequest(`/api/admin/certificates/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify({
            title: form.title,
            organization: form.organization,
            description: form.description,
            issueDate: form.issueDate || null,
            credentialId: form.credentialId || null,
            verificationUrl: form.verificationUrl || null,
            category: form.category,
            displayOrder: Number(form.displayOrder) || 0,
            published: form.published,
          }),
        });
        if (selectedFile) {
          setUploading(true);
          const fd = new FormData();
          fd.append('file', selectedFile);
          await uploadWithProgress(
            `/api/admin/certificates/${editing.id}/file`,
            fd,
            setUploadProgress
          );
        }
        addToast('success', `Certificate "${form.title}" updated.`);
      } else {
        if (!selectedFile) {
          addToast('error', 'Please select or drop a PDF, PNG, or JPG file first.');
          return;
        }
        setUploading(true);
        const fd = new FormData();
        fd.append('file', selectedFile);
        fd.append('title', form.title);
        fd.append('organization', form.organization);
        fd.append('description', form.description);
        fd.append('issueDate', form.issueDate);
        fd.append('credentialId', form.credentialId);
        fd.append('verificationUrl', form.verificationUrl);
        fd.append('category', form.category);
        fd.append('displayOrder', String(form.displayOrder));
        fd.append('published', String(form.published));

        await uploadWithProgress('/api/admin/certificates', fd, setUploadProgress);
        addToast('success', `Certificate "${form.title}" uploaded to vault.`);
      }

      resetForm();
      await load();
      await refreshPortfolio();
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Certificate operation failed.');
    } finally {
      setUploading(false);
    }
  };

  const replaceFileDirect = async (certId: number, file: File) => {
    if (!ALLOWED_TYPES.includes(file.type) || file.size > MAX_SIZE_BYTES) {
      addToast('error', 'Invalid file type or size > 10 MB.');
      return;
    }
    const fd = new FormData();
    fd.append('file', file);
    try {
      await uploadWithProgress(`/api/admin/certificates/${certId}/file`, fd);
      await load();
      await refreshPortfolio();
      addToast('success', 'Certificate file replaced.');
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Replacement failed.');
    }
  };

  const togglePublish = async (cert: Certificate) => {
    await apiRequest(`/api/admin/certificates/${cert.id}`, {
      method: 'PUT',
      body: JSON.stringify({
        title: cert.title,
        organization: cert.organization,
        description: cert.description,
        issueDate: cert.issueDate,
        credentialId: cert.credentialId,
        verificationUrl: cert.verificationUrl,
        category: cert.category,
        displayOrder: cert.displayOrder,
        published: !cert.published,
      }),
    });
    await load();
    await refreshPortfolio();
    addToast('info', `"${cert.title}" ${!cert.published ? 'published publicly' : 'unpublished'}.`);
  };

  const reorder = async (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= certs.length) return;
    const copy = [...certs];
    const [moved] = copy.splice(idx, 1);
    copy.splice(targetIdx, 0, moved);
    setCerts(copy);
    await apiRequest('/api/admin/certificates/reorder', {
      method: 'PATCH',
      body: JSON.stringify({ orderedIds: copy.map((c) => c.id) }),
    });
    await refreshPortfolio();
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    await apiRequest(`/api/admin/certificates/${deleteTarget.id}`, { method: 'DELETE' });
    setDeleteTarget(null);
    await load();
    await refreshPortfolio();
    addToast('success', 'Certificate permanently deleted.');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-white">
          Digital Certificate Vault Management
        </h2>
        <p className="text-sm text-slate-400">
          Drag and drop PDF, PNG, or JPG certificates, preview before publishing, replace files,
          reorder, and manage public visibility.
        </p>
      </div>

      {/* Upload & Metadata Form */}
      <form onSubmit={handleSubmit} className="glass-panel rounded-2xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="font-mono text-xs uppercase tracking-wider text-[#00E5FF]">
            {editing ? `Editing Certificate: ${editing.title}` : 'Upload New Certificate'}
          </h3>
          {editing && (
            <button type="button" onClick={resetForm} className="text-xs text-slate-400 hover:text-white">
              <X className="inline h-3.5 w-3.5" /> Cancel Edit
            </button>
          )}
        </div>

        {/* Drag and Drop Zone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const f = e.dataTransfer.files?.[0];
            if (f) handleFilePick(f);
          }}
          className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${
            dragging
              ? 'border-[#00E5FF] bg-[#00E5FF]/10'
              : 'border-slate-700 bg-[#050816]/75 hover:border-[#00E5FF]/50'
          }`}
        >
          {selectedFile ? (
            <div className="space-y-2">
              <FileCheck className="mx-auto h-8 w-8 text-[#22C55E]" />
              <div className="text-sm font-medium text-white">{selectedFile.name}</div>
              <div className="font-mono text-xs text-slate-400">
                {(selectedFile.size / 1024).toFixed(1)} KB • {selectedFile.type}
              </div>
              {localPreviewUrl && (
                <div className="pt-2">
                  {selectedFile.type === 'application/pdf' ? (
                    <a
                      href={localPreviewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-xs text-[#00E5FF] underline"
                    >
                      Preview Selected PDF Before Saving
                    </a>
                  ) : (
                    <img
                      src={localPreviewUrl}
                      alt="Selected certificate preview"
                      className="mx-auto max-h-36 rounded-xl border border-slate-700"
                    />
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              <UploadCloud className="mx-auto h-8 w-8 text-[#00E5FF]" />
              <p className="text-sm text-slate-300">
                {editing
                  ? 'Drop a new file here only if you want to replace the existing file'
                  : 'Drag & drop PDF, PNG, or JPG certificate here'}
              </p>
              <label className="inline-block cursor-pointer rounded-xl border border-[#00E5FF]/40 bg-[#00E5FF]/10 px-4 py-2 font-mono text-xs text-[#00E5FF] hover:bg-[#00E5FF]/20">
                Browse File (Max 10 MB)
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFilePick(f);
                  }}
                />
              </label>
            </div>
          )}
        </div>

        {uploading && (
          <div className="space-y-1">
            <div className="flex justify-between font-mono text-xs text-[#00E5FF]">
              <span>Uploading to secure storage...</span>
              <span>{uploadProgress}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full bg-[#00E5FF] transition-all"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <input
            type="text"
            required
            placeholder="Certificate Title *"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-white"
          />
          <input
            type="text"
            required
            placeholder="Issuing Organization *"
            value={form.organization}
            onChange={(e) => setForm({ ...form, organization: e.target.value })}
            className="rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-white"
          />
          <select
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className="rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-white"
          >
            {CERT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Issue Date (e.g. Oct 2026)"
            value={form.issueDate}
            onChange={(e) => setForm({ ...form, issueDate: e.target.value })}
            className="rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-white"
          />
          <input
            type="text"
            placeholder="Credential ID (optional)"
            value={form.credentialId}
            onChange={(e) => setForm({ ...form, credentialId: e.target.value })}
            className="rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-white"
          />
          <input
            type="url"
            placeholder="Verification URL (optional)"
            value={form.verificationUrl}
            onChange={(e) => setForm({ ...form, verificationUrl: e.target.value })}
            className="rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-white"
          />
        </div>

        <textarea
          rows={2}
          placeholder="Certificate description"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          className="w-full rounded-xl border border-slate-700 bg-[#050816] p-3 text-sm text-white"
        />

        <div className="flex flex-wrap items-center justify-between gap-4">
          <label className="flex items-center gap-2 text-sm text-slate-200">
            <input
              type="checkbox"
              checked={form.published}
              onChange={(e) => setForm({ ...form, published: e.target.checked })}
              className="accent-[#00E5FF]"
            />
            <span>Publish immediately to public Certificate Gallery</span>
          </label>

          <button
            type="submit"
            disabled={uploading}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#00E5FF] to-[#2563EB] px-5 py-2.5 text-xs font-semibold text-[#050816] disabled:opacity-60"
          >
            <UploadCloud className="h-4 w-4" />
            <span>{editing ? 'Save Certificate Changes' : 'Upload Certificate'}</span>
          </button>
        </div>
      </form>

      {/* Search & Sort Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search uploaded certificates..."
            className="w-full rounded-xl border border-slate-700 bg-[#0B1220] py-2 pl-9 pr-3 text-sm text-white"
          />
        </div>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as 'order' | 'newest' | 'title')}
          className="rounded-xl border border-slate-700 bg-[#0B1220] px-3 py-2 text-xs text-slate-200"
        >
          <option value="order">Sort: Display Order</option>
          <option value="newest">Sort: Newest First</option>
          <option value="title">Sort: Title A-Z</option>
        </select>
      </div>

      {/* Certificate Vault List */}
      <div className="space-y-3">
        {certs.length === 0 ? (
          <div className="glass-panel rounded-2xl p-8 text-center text-sm text-slate-400">
            No certificates uploaded yet.
          </div>
        ) : (
          certs.map((c, idx) => (
            <div
              key={c.id}
              className="glass-panel flex flex-col justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-white">{c.title}</span>
                  <span className="rounded bg-[#8B5CF6]/15 px-2 py-0.5 font-mono text-[10px] text-[#8B5CF6]">
                    {c.category}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[10px] ${
                      c.published
                        ? 'bg-[#22C55E]/15 text-[#22C55E]'
                        : 'bg-amber-500/15 text-amber-300'
                    }`}
                  >
                    {c.published ? 'PUBLISHED' : 'UNPUBLISHED (PRIVATE)'}
                  </span>
                </div>
                <div className="mt-1 font-mono text-xs text-slate-400">
                  {c.organization} • {c.originalFilename}
                  {c.issueDate ? ` • ${c.issueDate}` : ''}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => reorder(idx, -1)}
                  disabled={idx === 0}
                  title="Move up"
                  className="rounded-lg border border-slate-700 p-2 text-slate-400 hover:text-white disabled:opacity-30"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => reorder(idx, 1)}
                  disabled={idx === certs.length - 1}
                  title="Move down"
                  className="rounded-lg border border-slate-700 p-2 text-slate-400 hover:text-white disabled:opacity-30"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewCert(c)}
                  title="Preview before publishing"
                  className="rounded-lg border border-slate-700 px-2.5 py-2 font-mono text-xs text-[#00E5FF] hover:border-[#00E5FF]"
                >
                  Preview
                </button>
                <a
                  href={apiUrl(c.downloadUrl)}
                  title="Download"
                  className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:text-[#00E5FF]"
                >
                  <Download className="h-3.5 w-3.5" />
                </a>
                <label
                  title="Replace file"
                  className="cursor-pointer rounded-lg border border-slate-700 p-2 text-slate-300 hover:border-[#8B5CF6] hover:text-[#8B5CF6]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) replaceFileDirect(c.id, f);
                    }}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => togglePublish(c)}
                  title={c.published ? 'Unpublish' : 'Publish'}
                  className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:text-[#22C55E]"
                >
                  {c.published ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditing(c);
                    setForm({
                      title: c.title,
                      organization: c.organization,
                      description: c.description,
                      issueDate: c.issueDate || '',
                      credentialId: c.credentialId || '',
                      verificationUrl: c.verificationUrl || '',
                      category: c.category,
                      displayOrder: c.displayOrder,
                      published: c.published,
                    });
                  }}
                  title="Edit metadata"
                  className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:text-[#00E5FF]"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(c)}
                  title="Delete"
                  className="rounded-lg border border-red-500/30 p-2 text-red-400 hover:bg-red-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 font-mono text-xs text-slate-300">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="rounded-lg border border-slate-700 px-3 py-1.5 disabled:opacity-40"
          >
            Prev
          </button>
          <span>
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-lg border border-slate-700 px-3 py-1.5 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}

      {/* Admin Preview Modal */}
      {previewCert && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/85 p-4"
          onClick={() => setPreviewCert(null)}
        >
          <div
            className="glass-panel flex h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <div className="font-semibold text-white">{previewCert.title}</div>
              <button
                type="button"
                onClick={() => setPreviewCert(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {previewCert.mimeType === 'application/pdf' ? (
              <iframe
                src={apiUrl(previewCert.previewUrl)}
                title={previewCert.title}
                className="flex-1 rounded-xl bg-white"
              />
            ) : (
              <img
                src={apiUrl(previewCert.previewUrl)}
                alt={previewCert.title}
                className="mx-auto max-h-[75vh] rounded-xl object-contain"
              />
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Certificate"
        message={`Permanently delete "${deleteTarget?.title}" and remove its stored file?`}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
