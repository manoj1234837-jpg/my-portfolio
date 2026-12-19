import { useCallback, useEffect, useState } from 'react';
import { Check, Mail, MailOpen, Search, Trash2 } from 'lucide-react';
import { apiRequest } from '../../../services/api';
import type { ContactMessage } from '../../../types/portfolio';
import { useToast } from '../../common/ToastContext';
import { ConfirmDialog } from '../../common/ConfirmDialog';

export function MessagesPanel() {
  const { addToast } = useToast();
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [filter, setFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<ContactMessage | null>(null);

  const load = useCallback(async () => {
    const params = new URLSearchParams({
      filter,
      q: search,
      page: String(page),
      limit: '10',
    });
    const res = await apiRequest<{
      messages: ContactMessage[];
      totalPages: number;
    }>(`/api/admin/messages?${params.toString()}`);
    setMessages(res.messages);
    setTotalPages(res.totalPages);
  }, [filter, search, page]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleRead = async (m: ContactMessage) => {
    await apiRequest(`/api/admin/messages/${m.id}/read`, {
      method: 'PATCH',
      body: JSON.stringify({ read: !m.readStatus }),
    });
    await load();
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    await apiRequest(`/api/admin/messages/${deleteTarget.id}`, { method: 'DELETE' });
    setDeleteTarget(null);
    await load();
    addToast('success', 'Message deleted.');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-white">Contact Message Center</h2>
        <p className="text-sm text-slate-400">
          Private inbox for inquiries submitted via your portfolio contact form.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {(['all', 'unread', 'read'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => {
                setPage(1);
                setFilter(f);
              }}
              className={`rounded-xl border px-3.5 py-1.5 font-mono text-xs uppercase ${
                filter === f
                  ? 'border-[#00E5FF] bg-[#00E5FF]/15 text-[#00E5FF]'
                  : 'border-slate-800 bg-[#0B1220] text-slate-300'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search sender, subject..."
            className="w-full rounded-xl border border-slate-700 bg-[#0B1220] py-2 pl-9 pr-3 text-sm text-white"
          />
        </div>
      </div>

      {messages.length === 0 ? (
        <div className="glass-panel rounded-2xl p-10 text-center text-sm text-slate-400">
          No messages found in this view.
        </div>
      ) : (
        <div className="space-y-3">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`glass-panel rounded-2xl p-5 border ${
                m.readStatus ? 'border-slate-800' : 'border-[#00E5FF]/45'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-white">{m.subject}</span>
                    {!m.readStatus && (
                      <span className="rounded-full bg-[#00E5FF]/15 px-2 py-0.5 font-mono text-[10px] text-[#00E5FF]">
                        UNREAD
                      </span>
                    )}
                    {m.emailNotified && (
                      <span className="rounded-full bg-[#22C55E]/15 px-2 py-0.5 font-mono text-[10px] text-[#22C55E]">
                        EMAILED
                      </span>
                    )}
                  </div>
                  <div className="mt-1 font-mono text-xs text-slate-400">
                    From: <span className="text-slate-200">{m.senderName}</span> ({m.senderEmail}) •{' '}
                    {new Date(m.createdAt).toLocaleString()}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleRead(m)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-1.5 font-mono text-xs text-slate-200 hover:border-[#00E5FF]"
                  >
                    {m.readStatus ? (
                      <>
                        <Mail className="h-3.5 w-3.5" /> Mark Unread
                      </>
                    ) : (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#22C55E]" /> Mark Read
                      </>
                    )}
                  </button>
                  <a
                    href={`mailto:${m.senderEmail}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#00E5FF]/40 bg-[#00E5FF]/10 px-3 py-1.5 font-mono text-xs text-[#00E5FF]"
                  >
                    <MailOpen className="h-3.5 w-3.5" /> Reply
                  </a>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(m)}
                    className="rounded-lg border border-red-500/30 p-2 text-red-400 hover:bg-red-500/10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <p className="mt-3 whitespace-pre-wrap rounded-xl border border-slate-800/80 bg-[#050816]/75 p-3.5 text-sm text-slate-200">
                {m.message}
              </p>
            </div>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex justify-end gap-2 font-mono text-xs text-slate-300">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="rounded-lg border border-slate-700 px-3 py-1.5 disabled:opacity-40"
          >
            Prev
          </button>
          <span className="py-1.5">
            Page {page} / {totalPages}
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Contact Message"
        message={`Delete message from "${deleteTarget?.senderName}"?`}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
