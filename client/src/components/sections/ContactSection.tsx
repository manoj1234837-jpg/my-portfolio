import { useState } from 'react';
import {
  Mail,
  Phone,
  MapPin,
  Copy,
  Check,
  Send,
  Linkedin,
  Github,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { apiRequest } from '../../services/api';
import { useToast } from '../common/ToastContext';

export function ContactSection() {
  const { data } = usePortfolio();
  const { addToast } = useToast();
  const profile = data?.profile;
  const socialLinks = data?.socialLinks || [];

  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    sender_name: '',
    sender_email: '',
    subject: '',
    message: '',
    website: '', // Honeypot
  });

  const email = profile?.email || 'manocr39@gmail.com';
  const phone = profile?.phone || '+91 6381240197';
  const location = profile?.location || 'Erode, Tamil Nadu, India';

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      addToast('success', `Copied ${email} to clipboard.`);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      addToast('error', 'Unable to copy email automatically.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.sender_name.trim() || !form.sender_email.trim() || !form.subject.trim() || !form.message.trim()) {
      addToast('error', 'Please fill out all required fields.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ success: boolean; message: string }>('/api/contact', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      addToast('success', res.message);
      setForm({ sender_name: '', sender_email: '', subject: '', message: '', website: '' });
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to send message.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="contact" className="relative py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-12 space-y-2">
          <div className="font-mono text-xs tracking-[0.22em] text-[#00E5FF]">
            10 // PROFESSIONAL COMMUNICATION CENTER
          </div>
          <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            LET&apos;S BUILD SOMETHING INTELLIGENT TOGETHER.
          </h2>
          <p className="max-w-2xl text-sm text-slate-300 sm:text-base">
            Have an interesting project, internship opportunity, collaboration idea, or technical
            discussion? Feel free to connect with me.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Direct Channels */}
          <div className="space-y-4 lg:col-span-5">
            <div className="glass-panel rounded-2xl p-5 space-y-4">
              {/* Email */}
              <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#050816]/75 p-4">
                <a href={`mailto:${email}`} className="flex items-center gap-3.5 min-w-0 group">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#00E5FF]/35 bg-[#00E5FF]/10 text-[#00E5FF]">
                    <Mail className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-mono text-[11px] text-slate-400">DIRECT EMAIL</div>
                    <div className="truncate text-sm font-medium text-white group-hover:text-[#00E5FF]">
                      {email}
                    </div>
                  </div>
                </a>
                <button
                  type="button"
                  onClick={copyEmail}
                  aria-label="Copy email address"
                  className="shrink-0 rounded-lg border border-slate-700 bg-[#0B1220] p-2 text-slate-300 hover:border-[#00E5FF] hover:text-[#00E5FF]"
                >
                  {copied ? <Check className="h-4 w-4 text-[#22C55E]" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>

              {/* Phone */}
              <a
                href={`tel:${phone.replace(/\s+/g, '')}`}
                className="flex items-center gap-3.5 rounded-xl border border-slate-800 bg-[#050816]/75 p-4 hover:border-[#8B5CF6]/50 transition-colors"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#8B5CF6]/35 bg-[#8B5CF6]/10 text-[#8B5CF6]">
                  <Phone className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-mono text-[11px] text-slate-400">PHONE</div>
                  <div className="text-sm font-medium text-white">{phone}</div>
                </div>
              </a>

              {/* Location */}
              <div className="flex items-center gap-3.5 rounded-xl border border-slate-800 bg-[#050816]/75 p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#22C55E]/35 bg-[#22C55E]/10 text-[#22C55E]">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-mono text-[11px] text-slate-400">LOCATION</div>
                  <div className="text-sm font-medium text-white">{location}</div>
                </div>
              </div>
            </div>

            {/* Social Profiles */}
            <div className="glass-panel rounded-2xl p-5">
              <div className="mb-3 font-mono text-xs uppercase tracking-wider text-slate-400">
                External Profiles
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
                {socialLinks.map((link) => {
                  const isLinkedIn = link.platform.toLowerCase().includes('linkedin');
                  const isGitHub = link.platform.toLowerCase().includes('github');
                  return (
                    <a
                      key={link.id}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#050816]/75 px-4 py-3 text-sm font-medium text-slate-200 hover:border-[#00E5FF]/50 hover:text-[#00E5FF] transition-colors"
                    >
                      <span className="flex items-center gap-3">
                        {isLinkedIn ? (
                          <Linkedin className="h-4 w-4 text-[#00E5FF]" />
                        ) : isGitHub ? (
                          <Github className="h-4 w-4 text-[#8B5CF6]" />
                        ) : (
                          <ExternalLink className="h-4 w-4 text-[#22C55E]" />
                        )}
                        <span>{link.platform}</span>
                      </span>
                      <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
                    </a>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Functional Contact Form */}
          <form
            onSubmit={handleSubmit}
            className="glass-panel rounded-3xl p-6 sm:p-8 lg:col-span-7 space-y-5"
          >
            {/* Hidden honeypot field */}
            <div className="hidden" aria-hidden="true">
              <label>
                Website
                <input
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={form.website}
                  onChange={(e) => setForm({ ...form, website: e.target.value })}
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="contact-name"
                  className="mb-1.5 block font-mono text-xs text-slate-300"
                >
                  FULL NAME *
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={form.sender_name}
                  onChange={(e) => setForm({ ...form, sender_name: e.target.value })}
                  placeholder="Enter your full name"
                  className="w-full rounded-xl border border-slate-700/80 bg-[#050816]/85 px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-[#00E5FF] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="contact-email"
                  className="mb-1.5 block font-mono text-xs text-slate-300"
                >
                  EMAIL ADDRESS *
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  maxLength={200}
                  value={form.sender_email}
                  onChange={(e) => setForm({ ...form, sender_email: e.target.value })}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-700/80 bg-[#050816]/85 px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-[#00E5FF] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="contact-subject"
                className="mb-1.5 block font-mono text-xs text-slate-300"
              >
                SUBJECT *
              </label>
              <input
                id="contact-subject"
                type="text"
                required
                minLength={2}
                maxLength={180}
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                placeholder="Internship inquiry, collaboration, or project discussion"
                className="w-full rounded-xl border border-slate-700/80 bg-[#050816]/85 px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-[#00E5FF] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="contact-message"
                className="mb-1.5 block font-mono text-xs text-slate-300"
              >
                MESSAGE *
              </label>
              <textarea
                id="contact-message"
                required
                minLength={10}
                maxLength={4000}
                rows={5}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="Share details about your opportunity or idea..."
                className="w-full rounded-xl border border-slate-700/80 bg-[#050816]/85 px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-[#00E5FF] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#00E5FF] to-[#2563EB] px-6 py-3.5 text-sm font-semibold text-[#050816] shadow-glow-cyan transition-all hover:brightness-110 disabled:opacity-60 sm:w-auto"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>TRANSMITTING...</span>
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  <span>SEND MESSAGE</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
