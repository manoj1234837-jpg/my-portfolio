import { useEffect, useState } from 'react';
import { Loader2, Plus, Save, Trash2, Upload } from 'lucide-react';
import { apiRequest, apiUrl, uploadWithProgress } from '../../../services/api';
import type { JourneyMilestone, Profile } from '../../../types/portfolio';
import { useToast } from '../../common/ToastContext';
import { usePortfolio } from '../../../context/PortfolioContext';
import { ConfirmDialog } from '../../common/ConfirmDialog';

export function ProfilePanel() {
  const { addToast } = useToast();
  const { refreshPortfolio } = usePortfolio();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    apiRequest<{ profile: Profile }>('/api/admin/profile').then((r) => setProfile(r.profile));
  }, []);

  if (!profile) {
    return <Loader2 className="h-5 w-5 animate-spin text-[#00E5FF]" />;
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/api/admin/profile', {
        method: 'PUT',
        body: JSON.stringify(profile),
      });
      await refreshPortfolio();
      addToast('success', 'Personal profile & status updated.');
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = async (file: File) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await uploadWithProgress<{ profileImage: string }>(
        '/api/admin/profile/image',
        fd
      );
      setProfile({ ...profile, profileImage: res.profileImage });
      await refreshPortfolio();
      addToast('success', 'Profile image uploaded.');
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Personal Profile &amp; Status</h2>
          <p className="text-sm text-slate-400">
            Update identity details, taglines, profile image, and live availability badge.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#00E5FF] to-[#2563EB] px-5 py-2.5 text-sm font-semibold text-[#050816]"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          <span>Save Profile</span>
        </button>
      </div>

      {/* Profile Image Upload */}
      <div className="glass-panel flex flex-wrap items-center gap-5 rounded-2xl p-5">
        {profile.profileImage ? (
          <img
            src={apiUrl(profile.profileImage)}
            alt={profile.name}
            className="h-20 w-20 rounded-2xl border border-[#00E5FF]/40 object-cover"
          />
        ) : (
          <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-slate-700 bg-[#050816] font-display text-xl font-bold text-[#00E5FF]">
            GM
          </div>
        )}
        <div className="space-y-2">
          <div className="text-sm font-medium text-white">Profile Avatar Image (PNG / JPG / WebP)</div>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-700 bg-[#050816] px-4 py-2 font-mono text-xs text-slate-200 hover:border-[#00E5FF]">
            {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5 text-[#00E5FF]" />}
            <span>{uploading ? 'Uploading...' : 'Upload Profile Image'}</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleImageUpload(f);
              }}
            />
          </label>
        </div>
      </div>

      <div className="glass-panel grid grid-cols-1 gap-4 rounded-2xl p-6 md:grid-cols-2">
        <div>
          <label className="mb-1 block font-mono text-xs text-slate-300">FULL NAME</label>
          <input
            type="text"
            required
            value={profile.name}
            onChange={(e) => setProfile({ ...profile, name: e.target.value })}
            className="w-full rounded-xl border border-slate-700 bg-[#050816] px-3.5 py-2.5 text-sm text-white"
          />
        </div>
        <div>
          <label className="mb-1 block font-mono text-xs text-slate-300">PROFESSIONAL TITLE</label>
          <input
            type="text"
            required
            value={profile.professionalTitle}
            onChange={(e) => setProfile({ ...profile, professionalTitle: e.target.value })}
            className="w-full rounded-xl border border-slate-700 bg-[#050816] px-3.5 py-2.5 text-sm text-white"
          />
        </div>
        <div className="md:col-span-2">
          <label className="mb-1 block font-mono text-xs text-slate-300">IDENTITY SUB-LINE</label>
          <input
            type="text"
            value={profile.identityLine}
            onChange={(e) => setProfile({ ...profile, identityLine: e.target.value })}
            className="w-full rounded-xl border border-slate-700 bg-[#050816] px-3.5 py-2.5 text-sm text-white"
          />
        </div>
        <div>
          <label className="mb-1 block font-mono text-xs text-slate-300">MAIN TAGLINE</label>
          <input
            type="text"
            value={profile.mainTagline}
            onChange={(e) => setProfile({ ...profile, mainTagline: e.target.value })}
            className="w-full rounded-xl border border-slate-700 bg-[#050816] px-3.5 py-2.5 text-sm text-white"
          />
        </div>
        <div>
          <label className="mb-1 block font-mono text-xs text-slate-300">ALTERNATIVE TAGLINE</label>
          <input
            type="text"
            value={profile.altTagline}
            onChange={(e) => setProfile({ ...profile, altTagline: e.target.value })}
            className="w-full rounded-xl border border-slate-700 bg-[#050816] px-3.5 py-2.5 text-sm text-white"
          />
        </div>
        <div>
          <label className="mb-1 block font-mono text-xs text-slate-300">EMAIL</label>
          <input
            type="email"
            required
            value={profile.email}
            onChange={(e) => setProfile({ ...profile, email: e.target.value })}
            className="w-full rounded-xl border border-slate-700 bg-[#050816] px-3.5 py-2.5 text-sm text-white"
          />
        </div>
        <div>
          <label className="mb-1 block font-mono text-xs text-slate-300">PHONE</label>
          <input
            type="text"
            value={profile.phone}
            onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
            className="w-full rounded-xl border border-slate-700 bg-[#050816] px-3.5 py-2.5 text-sm text-white"
          />
        </div>
        <div>
          <label className="mb-1 block font-mono text-xs text-slate-300">LOCATION</label>
          <input
            type="text"
            value={profile.location}
            onChange={(e) => setProfile({ ...profile, location: e.target.value })}
            className="w-full rounded-xl border border-slate-700 bg-[#050816] px-3.5 py-2.5 text-sm text-white"
          />
        </div>
        <div>
          <label className="mb-1 block font-mono text-xs text-slate-300">AVAILABILITY STATE</label>
          <select
            value={profile.availabilityStatus}
            onChange={(e) =>
              setProfile({
                ...profile,
                availabilityStatus: e.target.value as Profile['availabilityStatus'],
              })
            }
            className="w-full rounded-xl border border-slate-700 bg-[#050816] px-3.5 py-2.5 text-sm text-white"
          >
            <option value="available">Available (Green)</option>
            <option value="busy">Busy / In Project (Amber)</option>
            <option value="offline">Offline / Standby (Gray)</option>
          </select>
        </div>
        <div className="md:col-span-2">
          <label className="mb-1 block font-mono text-xs text-slate-300">
            LIVE STATUS BANNER TEXT
          </label>
          <input
            type="text"
            value={profile.availabilityText}
            onChange={(e) => setProfile({ ...profile, availabilityText: e.target.value })}
            className="w-full rounded-xl border border-slate-700 bg-[#050816] px-3.5 py-2.5 font-mono text-xs text-white"
          />
        </div>
      </div>
    </form>
  );
}

export function AboutPanel() {
  const { addToast } = useToast();
  const { refreshPortfolio } = usePortfolio();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [milestones, setMilestones] = useState<JourneyMilestone[]>([]);
  const [areasText, setAreasText] = useState('');
  const [saving, setSaving] = useState(false);

  const [newMilestone, setNewMilestone] = useState({
    title: '',
    subtitle: '',
    period: '',
    description: '',
    category: 'milestone',
    displayOrder: 1,
    published: true,
  });
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const loadAll = async () => {
    const [pRes, jRes] = await Promise.all([
      apiRequest<{ profile: Profile }>('/api/admin/profile'),
      apiRequest<{ milestones: JourneyMilestone[] }>('/api/admin/journey'),
    ]);
    setProfile(pRes.profile);
    setAreasText(pRes.profile.areasOfInterest.join(', '));
    setMilestones(jRes.milestones);
  };

  useEffect(() => {
    loadAll();
  }, []);

  if (!profile) return <Loader2 className="h-5 w-5 animate-spin text-[#00E5FF]" />;

  const saveAbout = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const areas = areasText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      await apiRequest('/api/admin/profile', {
        method: 'PUT',
        body: JSON.stringify({ ...profile, areasOfInterest: areas }),
      });
      await refreshPortfolio();
      addToast('success', 'About biography & highlights updated.');
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const addMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/journey', {
        method: 'POST',
        body: JSON.stringify(newMilestone),
      });
      setNewMilestone({
        title: '',
        subtitle: '',
        period: '',
        description: '',
        category: 'milestone',
        displayOrder: milestones.length + 1,
        published: true,
      });
      await loadAll();
      await refreshPortfolio();
      addToast('success', 'Journey milestone added.');
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to add milestone.');
    }
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    await apiRequest(`/api/admin/journey/${deleteId}`, { method: 'DELETE' });
    setDeleteId(null);
    await loadAll();
    await refreshPortfolio();
    addToast('success', 'Milestone removed.');
  };

  return (
    <div className="space-y-8">
      <form onSubmit={saveAbout} className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">About Section &amp; Bio</h2>
            <p className="text-sm text-slate-400">
              Edit biography paragraphs, 3 info cards, and areas of interest.
            </p>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#00E5FF] to-[#2563EB] px-5 py-2.5 text-sm font-semibold text-[#050816]"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            <span>Save About Content</span>
          </button>
        </div>

        <div className="glass-panel space-y-4 rounded-2xl p-6">
          <div>
            <label className="mb-1 block font-mono text-xs text-slate-300">
              BIOGRAPHY (Separate paragraphs with a blank line)
            </label>
            <textarea
              rows={7}
              required
              value={profile.biography}
              onChange={(e) => setProfile({ ...profile, biography: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-[#050816] p-3.5 text-sm leading-relaxed text-white"
            />
          </div>

          <div>
            <label className="mb-1 block font-mono text-xs text-slate-300">
              AREAS OF INTEREST (Comma separated)
            </label>
            <input
              type="text"
              value={areasText}
              onChange={(e) => setAreasText(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-[#050816] px-3.5 py-2.5 text-sm text-white"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {profile.aboutCards.map((card, idx) => (
              <div
                key={card.code}
                className="space-y-2 rounded-xl border border-slate-800 bg-[#050816]/80 p-4"
              >
                <div className="font-mono text-xs text-[#00E5FF]">CARD {card.code}</div>
                <input
                  type="text"
                  value={card.title}
                  onChange={(e) => {
                    const updated = [...profile.aboutCards];
                    updated[idx] = { ...card, title: e.target.value };
                    setProfile({ ...profile, aboutCards: updated });
                  }}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B1220] px-2.5 py-1.5 text-xs font-semibold text-white"
                />
                <textarea
                  rows={3}
                  value={card.description}
                  onChange={(e) => {
                    const updated = [...profile.aboutCards];
                    updated[idx] = { ...card, description: e.target.value };
                    setProfile({ ...profile, aboutCards: updated });
                  }}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B1220] p-2 text-xs text-slate-300"
                />
              </div>
            ))}
          </div>
        </div>
      </form>

      {/* Journey Timeline CRUD */}
      <div className="glass-panel space-y-5 rounded-2xl p-6">
        <h3 className="font-display text-lg font-semibold text-white">
          Technology Journey Milestones
        </h3>

        <div className="space-y-2.5">
          {milestones.map((m) => (
            <div
              key={m.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#050816]/75 p-4"
            >
              <div>
                <div className="font-semibold text-white">{m.title}</div>
                <div className="font-mono text-xs text-[#00E5FF]">
                  {m.subtitle} • {m.period}
                </div>
                <p className="mt-1 text-xs text-slate-400">{m.description}</p>
              </div>
              <button
                type="button"
                onClick={() => setDeleteId(m.id)}
                className="rounded-lg border border-red-500/30 p-2 text-red-400 hover:bg-red-500/10"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={addMilestone} className="grid grid-cols-1 gap-3 border-t border-slate-800 pt-4 sm:grid-cols-2">
          <input
            type="text"
            required
            placeholder="Milestone title"
            value={newMilestone.title}
            onChange={(e) => setNewMilestone({ ...newMilestone, title: e.target.value })}
            className="rounded-xl border border-slate-700 bg-[#050816] px-3.5 py-2 text-sm text-white"
          />
          <input
            type="text"
            placeholder="Subtitle / Institution"
            value={newMilestone.subtitle}
            onChange={(e) => setNewMilestone({ ...newMilestone, subtitle: e.target.value })}
            className="rounded-xl border border-slate-700 bg-[#050816] px-3.5 py-2 text-sm text-white"
          />
          <input
            type="text"
            placeholder="Period (e.g. Third Year)"
            value={newMilestone.period}
            onChange={(e) => setNewMilestone({ ...newMilestone, period: e.target.value })}
            className="rounded-xl border border-slate-700 bg-[#050816] px-3.5 py-2 text-sm text-white"
          />
          <input
            type="number"
            placeholder="Order"
            value={newMilestone.displayOrder}
            onChange={(e) =>
              setNewMilestone({ ...newMilestone, displayOrder: Number(e.target.value) })
            }
            className="rounded-xl border border-slate-700 bg-[#050816] px-3.5 py-2 text-sm text-white"
          />
          <textarea
            rows={2}
            placeholder="Milestone description"
            value={newMilestone.description}
            onChange={(e) => setNewMilestone({ ...newMilestone, description: e.target.value })}
            className="rounded-xl border border-slate-700 bg-[#050816] p-3 text-sm text-white sm:col-span-2"
          />
          <button
            type="submit"
            className="inline-flex w-fit items-center gap-2 rounded-xl bg-[#00E5FF] px-4 py-2 text-xs font-semibold text-[#050816]"
          >
            <Plus className="h-4 w-4" />
            <span>Add Milestone</span>
          </button>
        </form>
      </div>

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Delete Milestone"
        message="Remove this milestone from your technology journey timeline?"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
