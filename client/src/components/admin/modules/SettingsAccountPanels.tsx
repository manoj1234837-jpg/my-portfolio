import { useEffect, useState } from 'react';
import { Edit2, Plus, Save, Shield, Trash2, X } from 'lucide-react';
import { apiRequest } from '../../../services/api';
import type {
  ActivityLog,
  AppearanceSettings,
  SeoSettings,
  SocialLink,
} from '../../../types/portfolio';
import { useToast } from '../../common/ToastContext';
import { usePortfolio } from '../../../context/PortfolioContext';
import { useAuth } from '../../../context/AuthContext';
import { ConfirmDialog } from '../../common/ConfirmDialog';

export function AppearancePanel() {
  const { addToast } = useToast();
  const { refreshPortfolio } = usePortfolio();
  const [appearance, setAppearance] = useState<AppearanceSettings | null>(null);

  useEffect(() => {
    apiRequest<{ appearance: AppearanceSettings }>('/api/admin/settings').then((r) =>
      setAppearance(r.appearance)
    );
  }, []);

  if (!appearance) return null;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/api/admin/settings/appearance', {
      method: 'PUT',
      body: JSON.stringify(appearance),
    });
    await refreshPortfolio();
    addToast('success', 'Appearance settings applied live.');
  };

  return (
    <form onSubmit={save} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Website Appearance</h2>
          <p className="text-sm text-slate-400">
            Configure theme accent palette and interactive visual modules.
          </p>
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#00E5FF] to-[#2563EB] px-5 py-2.5 text-xs font-semibold text-[#050816]"
        >
          <Save className="h-4 w-4" />
          <span>Save Appearance</span>
        </button>
      </div>

      <div className="glass-panel grid grid-cols-1 gap-6 rounded-2xl p-6 md:grid-cols-3">
        <div>
          <label className="mb-1.5 block font-mono text-xs text-slate-300">
            PRIMARY ACCENT COLOR
          </label>
          <div className="flex items-center gap-3">
            <input
              type="color"
              value={appearance.primaryColor}
              onChange={(e) => setAppearance({ ...appearance, primaryColor: e.target.value })}
              className="h-10 w-14 rounded bg-transparent"
            />
            <span className="font-mono text-xs text-slate-200">{appearance.primaryColor}</span>
          </div>
        </div>
        <div>
          <label className="mb-1.5 block font-mono text-xs text-slate-300">
            SECONDARY ACCENT COLOR
          </label>
          <div className="flex items-center gap-3">
            <input
              type="color"
              value={appearance.secondaryColor}
              onChange={(e) => setAppearance({ ...appearance, secondaryColor: e.target.value })}
              className="h-10 w-14 rounded bg-transparent"
            />
            <span className="font-mono text-xs text-slate-200">{appearance.secondaryColor}</span>
          </div>
        </div>
        <div>
          <label className="mb-1.5 block font-mono text-xs text-slate-300">CYBER ACCENT</label>
          <div className="flex items-center gap-3">
            <input
              type="color"
              value={appearance.accentColor}
              onChange={(e) => setAppearance({ ...appearance, accentColor: e.target.value })}
              className="h-10 w-14 rounded bg-transparent"
            />
            <span className="font-mono text-xs text-slate-200">{appearance.accentColor}</span>
          </div>
        </div>
      </div>

      <div className="glass-panel grid grid-cols-1 gap-3 rounded-2xl p-6 sm:grid-cols-2">
        {(
          [
            ['enableBootScreen', 'Boot Initialization Screen'],
            ['enable3DCore', '3D Holographic Processor Core'],
            ['enableParticles', 'Animated Neural Background Canvas'],
            ['enableConnectionMap', 'Interactive Digital Connection Map'],
            ['enableTerminal', "Manoj's Digital Terminal Section"],
          ] as const
        ).map(([key, label]) => (
          <label
            key={key}
            className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#050816]/75 px-4 py-3 text-sm text-slate-200"
          >
            <span>{label}</span>
            <input
              type="checkbox"
              checked={appearance[key]}
              onChange={(e) => setAppearance({ ...appearance, [key]: e.target.checked })}
              className="h-4 w-4 accent-[#00E5FF]"
            />
          </label>
        ))}
      </div>
    </form>
  );
}

export function SocialLinksPanel() {
  const { addToast } = useToast();
  const { refreshPortfolio } = usePortfolio();
  const [links, setLinks] = useState<SocialLink[]>([]);
  const [editing, setEditing] = useState<SocialLink | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SocialLink | null>(null);
  const [form, setForm] = useState({
    platform: '',
    label: '',
    url: '',
    iconName: 'link',
    displayOrder: 1,
    published: true,
  });

  const load = async () => {
    const res = await apiRequest<{ socialLinks: SocialLink[] }>('/api/admin/social-links');
    setLinks(res.socialLinks);
  };

  useEffect(() => {
    load();
  }, []);

  const reset = () => {
    setEditing(null);
    setForm({ platform: '', label: '', url: '', iconName: 'link', displayOrder: links.length + 1, published: true });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await apiRequest(`/api/admin/social-links/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
        addToast('success', 'Social link updated.');
      } else {
        await apiRequest('/api/admin/social-links', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        addToast('success', 'Social link added.');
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
    await apiRequest(`/api/admin/social-links/${deleteTarget.id}`, { method: 'DELETE' });
    setDeleteTarget(null);
    await load();
    await refreshPortfolio();
    addToast('success', 'Social link deleted.');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-white">Social Links Management</h2>
        <p className="text-sm text-slate-400">
          Update LinkedIn, GitHub, and additional developer or academic profile URLs.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="glass-panel rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <span className="font-mono text-xs text-[#00E5FF]">
            {editing ? `Editing: ${editing.platform}` : 'Add Social Link'}
          </span>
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
            placeholder="Platform (e.g. LinkedIn)"
            value={form.platform}
            onChange={(e) => setForm({ ...form, platform: e.target.value })}
            className="rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-white"
          />
          <input
            type="text"
            required
            placeholder="Label (e.g. LinkedIn Profile)"
            value={form.label}
            onChange={(e) => setForm({ ...form, label: e.target.value })}
            className="rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-white"
          />
          <input
            type="url"
            required
            placeholder="https://..."
            value={form.url}
            onChange={(e) => setForm({ ...form, url: e.target.value })}
            className="rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-sm text-white"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#00E5FF] to-[#2563EB] px-4 py-2 text-xs font-semibold text-[#050816]"
        >
          <Plus className="h-4 w-4" />
          <span>{editing ? 'Update Link' : 'Add Link'}</span>
        </button>
      </form>

      <div className="space-y-2.5">
        {links.map((l) => (
          <div
            key={l.id}
            className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4"
          >
            <div>
              <div className="font-semibold text-white">{l.platform}</div>
              <div className="font-mono text-xs text-[#00E5FF]">{l.url}</div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditing(l);
                  setForm({
                    platform: l.platform,
                    label: l.label,
                    url: l.url,
                    iconName: l.iconName,
                    displayOrder: l.displayOrder,
                    published: l.published ?? true,
                  });
                }}
                className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:text-[#00E5FF]"
              >
                <Edit2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(l)}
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
        title="Delete Social Link"
        message={`Remove ${deleteTarget?.platform} link?`}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

export function SeoPanel() {
  const { addToast } = useToast();
  const { refreshPortfolio } = usePortfolio();
  const [seo, setSeo] = useState<SeoSettings | null>(null);

  useEffect(() => {
    apiRequest<{ seo: SeoSettings }>('/api/admin/settings').then((r) => setSeo(r.seo));
  }, []);

  if (!seo) return null;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/api/admin/settings/seo', {
      method: 'PUT',
      body: JSON.stringify(seo),
    });
    await refreshPortfolio();
    addToast('success', 'SEO & Open Graph metadata updated.');
  };

  return (
    <form onSubmit={save} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">SEO &amp; Website Metadata</h2>
          <p className="text-sm text-slate-400">
            Control search engine title, meta description, keywords, and Open Graph previews.
          </p>
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#00E5FF] to-[#2563EB] px-5 py-2.5 text-xs font-semibold text-[#050816]"
        >
          <Save className="h-4 w-4" />
          <span>Save SEO Settings</span>
        </button>
      </div>

      <div className="glass-panel space-y-4 rounded-2xl p-6">
        <div>
          <label className="mb-1 block font-mono text-xs text-slate-300">PAGE TITLE</label>
          <input
            type="text"
            required
            value={seo.pageTitle}
            onChange={(e) => setSeo({ ...seo, pageTitle: e.target.value })}
            className="w-full rounded-xl border border-slate-700 bg-[#050816] px-3.5 py-2.5 text-sm text-white"
          />
        </div>
        <div>
          <label className="mb-1 block font-mono text-xs text-slate-300">META DESCRIPTION</label>
          <textarea
            rows={3}
            required
            value={seo.metaDescription}
            onChange={(e) => setSeo({ ...seo, metaDescription: e.target.value })}
            className="w-full rounded-xl border border-slate-700 bg-[#050816] p-3 text-sm text-white"
          />
        </div>
        <div>
          <label className="mb-1 block font-mono text-xs text-slate-300">KEYWORDS</label>
          <input
            type="text"
            value={seo.keywords}
            onChange={(e) => setSeo({ ...seo, keywords: e.target.value })}
            className="w-full rounded-xl border border-slate-700 bg-[#050816] px-3.5 py-2.5 text-sm text-white"
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block font-mono text-xs text-slate-300">CANONICAL URL</label>
            <input
              type="text"
              value={seo.canonicalUrl}
              onChange={(e) => setSeo({ ...seo, canonicalUrl: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-[#050816] px-3.5 py-2.5 text-sm text-white"
            />
          </div>
          <div>
            <label className="mb-1 block font-mono text-xs text-slate-300">OPEN GRAPH TITLE</label>
            <input
              type="text"
              value={seo.ogTitle}
              onChange={(e) => setSeo({ ...seo, ogTitle: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-[#050816] px-3.5 py-2.5 text-sm text-white"
            />
          </div>
        </div>
      </div>
    </form>
  );
}

export function SecurityPanel() {
  const { user, refreshAuth } = useAuth();
  const { addToast } = useToast();
  const [username, setUsername] = useState(user?.username || '');
  const [email, setEmail] = useState(user?.email || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [logs, setLogs] = useState<ActivityLog[]>([]);

  useEffect(() => {
    apiRequest<{ logs: ActivityLog[] }>('/api/admin/activity-logs?limit=25').then((r) =>
      setLogs(r.logs)
    );
  }, []);

  const updateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/account', {
        method: 'PUT',
        body: JSON.stringify({ username, email }),
      });
      await refreshAuth();
      addToast('success', 'Administrator account details updated.');
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Update failed.');
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/account/password', {
        method: 'PUT',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      addToast('success', 'Password changed successfully.');
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Password change failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-white">Account &amp; Security Settings</h2>
        <p className="text-sm text-slate-400">
          Update administrator credentials, change password, and review security audit logs.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <form onSubmit={updateAccount} className="glass-panel rounded-2xl p-6 space-y-4">
          <h3 className="flex items-center gap-2 font-mono text-xs uppercase text-[#00E5FF]">
            <Shield className="h-4 w-4" /> Account Details
          </h3>
          <input
            type="text"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Username"
            className="w-full rounded-xl border border-slate-700 bg-[#050816] px-3.5 py-2.5 text-sm text-white"
          />
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            className="w-full rounded-xl border border-slate-700 bg-[#050816] px-3.5 py-2.5 text-sm text-white"
          />
          <button
            type="submit"
            className="rounded-xl bg-[#00E5FF] px-4 py-2 text-xs font-semibold text-[#050816]"
          >
            Save Account Info
          </button>
        </form>

        <form onSubmit={changePassword} className="glass-panel rounded-2xl p-6 space-y-4">
          <h3 className="font-mono text-xs uppercase text-[#8B5CF6]">Change Password</h3>
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Current Password"
            className="w-full rounded-xl border border-slate-700 bg-[#050816] px-3.5 py-2.5 text-sm text-white"
          />
          <input
            type="password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New Password (min 8 chars)"
            className="w-full rounded-xl border border-slate-700 bg-[#050816] px-3.5 py-2.5 text-sm text-white"
          />
          <button
            type="submit"
            className="rounded-xl bg-[#8B5CF6] px-4 py-2 text-xs font-semibold text-white"
          >
            Update Password
          </button>
        </form>
      </div>

      <div className="glass-panel rounded-2xl p-6">
        <h3 className="mb-3 font-display text-lg font-semibold text-white">Security Audit Log</h3>
        <div className="max-h-72 space-y-2 overflow-y-auto">
          {logs.map((l) => (
            <div
              key={l.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#050816]/75 px-3.5 py-2 text-xs"
            >
              <div>
                <span className="mr-2 font-mono text-[#00E5FF]">{l.action}</span>
                <span className="text-slate-300">{l.description}</span>
              </div>
              <span className="font-mono text-[11px] text-slate-500">
                {new Date(l.createdAt).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
