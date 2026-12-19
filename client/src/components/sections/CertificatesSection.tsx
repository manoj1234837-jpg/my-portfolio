import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Award,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Image as ImageIcon,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import type { Certificate } from '../../types/portfolio';
import { apiUrl } from '../../services/api';

function CertificatePreviewModal({
  certificate,
  onClose,
}: {
  certificate: Certificate | null;
  onClose: () => void;
}) {
  if (!certificate) return null;
  const isPdf = certificate.mimeType === 'application/pdf';
  const previewSrc = apiUrl(certificate.previewUrl);

  return (
    <div
      className="fixed inset-0 z-[85] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cert-preview-title"
      onClick={onClose}
    >
      <div
        className="glass-panel flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-[#00E5FF]/40"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-6 py-4">
          <div className="min-w-0">
            <h3 id="cert-preview-title" className="truncate font-display text-lg font-semibold text-white">
              {certificate.title}
            </h3>
            <p className="truncate font-mono text-xs text-slate-400">
              {certificate.organization}
              {certificate.issueDate ? ` • Issued ${certificate.issueDate}` : ''}
              {certificate.credentialId ? ` • ID: ${certificate.credentialId}` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {certificate.verificationUrl && (
              <a
                href={certificate.verificationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#22C55E]/40 bg-[#22C55E]/10 px-3 py-1.5 font-mono text-xs text-[#22C55E] hover:bg-[#22C55E]/20"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Verify</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
            <a
              href={apiUrl(certificate.downloadUrl)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#00E5FF] px-3 py-1.5 font-mono text-xs font-semibold text-[#050816] hover:brightness-110"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close certificate preview"
              className="rounded-xl border border-slate-800 p-2 text-slate-400 hover:bg-white/5 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto bg-[#050816] p-4">
          {isPdf ? (
            <div className="flex h-[70vh] w-full flex-col gap-3">
              <iframe
                src={`${previewSrc}#toolbar=1&navpanes=0`}
                title={certificate.title}
                className="h-full w-full rounded-xl border border-slate-800 bg-white"
              />
              <p className="text-center font-mono text-[11px] text-slate-400">
                On mobile browsers that do not render inline PDF frames,{' '}
                <a
                  href={previewSrc}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#00E5FF] underline"
                >
                  open PDF in a new tab
                </a>{' '}
                or use the Download button above.
              </p>
            </div>
          ) : (
            <div className="flex min-h-[45vh] items-center justify-center">
              <img
                src={previewSrc}
                alt={certificate.title}
                className="max-h-[72vh] rounded-xl border border-slate-800 object-contain"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function CertificatesSection() {
  const { data } = usePortfolio();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [previewCert, setPreviewCert] = useState<Certificate | null>(null);

  const certificates = data?.certificates || [];

  const categories = useMemo(() => {
    const cats = Array.from(new Set(certificates.map((c) => c.category)));
    return ['All', ...cats];
  }, [certificates]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return certificates.filter((c) => {
      if (category !== 'All' && c.category !== category) return false;
      if (!q) return true;
      return `${c.title} ${c.organization} ${c.description} ${c.category} ${c.credentialId || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [certificates, search, category]);

  return (
    <section id="certifications" className="relative py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <div className="font-mono text-xs tracking-[0.22em] text-[#00E5FF]">
              05 // DIGITAL CERTIFICATE VAULT
            </div>
            <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              CERTIFICATIONS &amp; CREDENTIALS
            </h2>
          </div>

          {certificates.length > 0 && (
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search certificates..."
                aria-label="Search certificates"
                className="w-full rounded-xl border border-slate-700/80 bg-[#0B1220]/85 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-400 focus:border-[#00E5FF] focus:outline-none"
              />
            </div>
          )}
        </div>

        {categories.length > 1 && (
          <div className="mb-8 flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-xl border px-3.5 py-1.5 font-mono text-xs transition-all ${
                  category === cat
                    ? 'border-[#00E5FF] bg-[#00E5FF]/15 text-[#00E5FF]'
                    : 'border-slate-800 bg-[#0B1220]/70 text-slate-300 hover:border-slate-600'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {certificates.length === 0 ? (
          <div className="glass-panel rounded-3xl border border-dashed border-slate-700/80 p-10 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#00E5FF]/30 bg-[#00E5FF]/10 text-[#00E5FF]">
              <Award className="h-6 w-6" />
            </div>
            <h3 className="font-display text-lg font-semibold text-white">
              Digital Certificate Vault Ready
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
              No published certificates are currently displayed. Verified PDF, PNG, and JPG
              certificates uploaded and published from the Admin Dashboard appear here automatically.
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="glass-panel rounded-2xl p-8 text-center text-sm text-slate-400">
            No published certificates match your filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((cert, idx) => {
              const isPdf = cert.mimeType === 'application/pdf';
              return (
                <motion.article
                  key={cert.id}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ delay: idx * 0.04 }}
                  className="glass-panel glass-panel-hover flex flex-col justify-between overflow-hidden rounded-2xl p-5"
                >
                  <div>
                    {/* Visual Thumbnail / File Preview */}
                    <div
                      onClick={() => setPreviewCert(cert)}
                      className="group relative mb-4 flex h-44 cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-slate-800 bg-[#050816]"
                    >
                      {isPdf ? (
                        <div className="flex flex-col items-center gap-2 text-center p-4">
                          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#00E5FF]/35 bg-[#00E5FF]/10 text-[#00E5FF]">
                            <FileText className="h-6 w-6" />
                          </div>
                          <span className="font-mono text-xs text-slate-300">PDF CREDENTIAL</span>
                          <span className="max-w-[200px] truncate font-mono text-[10px] text-slate-500">
                            {cert.originalFilename}
                          </span>
                        </div>
                      ) : (
                        <img
                          src={apiUrl(cert.previewUrl)}
                          alt={cert.title}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          loading="lazy"
                        />
                      )}
                      <div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
                        <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#00E5FF] px-3 py-1.5 font-mono text-xs font-semibold text-[#050816]">
                          <Eye className="h-3.5 w-3.5" />
                          PREVIEW
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full border border-[#8B5CF6]/35 bg-[#8B5CF6]/10 px-2.5 py-0.5 font-mono text-[10px] text-[#8B5CF6]">
                        {cert.category}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-400">
                        {isPdf ? <FileText className="h-3 w-3" /> : <ImageIcon className="h-3 w-3" />}
                        {isPdf ? 'PDF' : 'IMAGE'}
                      </span>
                    </div>

                    <h3 className="mt-2.5 font-display text-lg font-semibold text-white">
                      {cert.title}
                    </h3>
                    <p className="text-sm font-medium text-[#00E5FF]">{cert.organization}</p>

                    {cert.description && (
                      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-300">
                        {cert.description}
                      </p>
                    )}

                    <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[11px] text-slate-400">
                      {cert.issueDate && <span>Issued: {cert.issueDate}</span>}
                      {cert.credentialId && <span>ID: {cert.credentialId}</span>}
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-800/80 pt-3.5">
                    <button
                      type="button"
                      onClick={() => setPreviewCert(cert)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 font-mono text-xs text-slate-200 hover:border-[#00E5FF] hover:text-[#00E5FF]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Preview</span>
                    </button>

                    <a
                      href={apiUrl(cert.downloadUrl)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#00E5FF]/20 to-[#2563EB]/20 border border-[#00E5FF]/40 px-3 py-2 font-mono text-xs text-[#00E5FF] hover:bg-[#00E5FF]/25"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Download</span>
                    </a>

                    {cert.verificationUrl && (
                      <a
                        href={cert.verificationUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Verify Credential"
                        aria-label={`Verify ${cert.title}`}
                        className="rounded-xl border border-[#22C55E]/40 bg-[#22C55E]/10 p-2 text-[#22C55E] hover:bg-[#22C55E]/20"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </div>

      <CertificatePreviewModal
        certificate={previewCert}
        onClose={() => setPreviewCert(null)}
      />
    </section>
  );
}
