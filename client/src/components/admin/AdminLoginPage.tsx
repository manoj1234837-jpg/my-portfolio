import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Loader2,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../services/api';
import { useToast } from '../common/ToastContext';
import { GMLogo } from '../common/GMLogo';

export function AdminLoginPage() {
  const { user, initialized, loading, login, setupInitialAdmin } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const resetTokenParam = searchParams.get('resetToken') || '';

  const [mode, setMode] = useState<'login' | 'forgot' | 'reset'>(
    resetTokenParam ? 'reset' : 'login'
  );
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Login fields
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  // First-time setup fields
  const [setupUsername, setSetupUsername] = useState('');
  const [setupEmail, setSetupEmail] = useState('');
  const [setupPassword, setSetupPassword] = useState('');
  const [setupConfirm, setSetupConfirm] = useState('');

  // Forgot/Reset fields
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotInfo, setForgotInfo] = useState<string | null>(null);
  const [resetToken, setResetToken] = useState(resetTokenParam);
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    if (!loading && user) {
      navigate('/admin', { replace: true });
    }
  }, [loading, user, navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await login(identifier, password);
      addToast('success', 'Authentication successful. Welcome to Neural Nexus Admin.');
      navigate('/admin', { replace: true });
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (setupPassword !== setupConfirm) {
      addToast('error', 'Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await setupInitialAdmin(setupUsername, setupEmail, setupPassword);
      addToast('success', 'Administrator account initialized successfully.');
      navigate('/admin', { replace: true });
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Setup failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setForgotInfo(null);
    try {
      const res = await apiRequest<{ message: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: forgotEmail }),
      });
      setForgotInfo(res.message);
      addToast('info', 'Password recovery request processed.');
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token: resetToken, newPassword }),
      });
      addToast('success', res.message);
      setMode('login');
      setPassword('');
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Reset failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#050816] text-slate-300">
        <Loader2 className="h-6 w-6 animate-spin text-[#00E5FF]" />
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#050816] px-4 py-12">
      <div className="bg-cyber-grid pointer-events-none absolute inset-0 opacity-60" />

      <div className="glass-panel relative z-10 w-full max-w-md rounded-3xl border border-[#00E5FF]/30 p-7 sm:p-8">
        <div className="mb-6 flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-400 hover:text-[#00E5FF]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Portfolio</span>
          </Link>
          <GMLogo size={36} />
        </div>

        {!initialized ? (
          <>
            <div className="mb-6 space-y-1.5">
              <div className="inline-flex items-center gap-1.5 font-mono text-xs text-[#22C55E]">
                <UserPlus className="h-3.5 w-3.5" />
                <span>FIRST-TIME INITIALIZATION</span>
              </div>
              <h1 className="font-display text-2xl font-bold text-white">
                Create Administrator Account
              </h1>
              <p className="text-xs text-slate-400">
                No owner account exists yet. Set up your private admin credentials to unlock the
                content management dashboard.
              </p>
            </div>

            <form onSubmit={handleSetup} className="space-y-4">
              <div>
                <label className="mb-1 block font-mono text-xs text-slate-300">USERNAME</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={setupUsername}
                  onChange={(e) => setSetupUsername(e.target.value)}
                  placeholder="Choose an admin username"
                  className="w-full rounded-xl border border-slate-700 bg-[#050816] px-3.5 py-2.5 text-sm text-white focus:border-[#00E5FF] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-xs text-slate-300">ADMIN EMAIL</label>
                <input
                  type="email"
                  required
                  value={setupEmail}
                  onChange={(e) => setSetupEmail(e.target.value)}
                  placeholder="Enter admin email"
                  className="w-full rounded-xl border border-slate-700 bg-[#050816] px-3.5 py-2.5 text-sm text-white focus:border-[#00E5FF] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-xs text-slate-300">
                  PASSWORD (MIN 8 CHARS)
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={setupPassword}
                  onChange={(e) => setSetupPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-[#050816] px-3.5 py-2.5 text-sm text-white focus:border-[#00E5FF] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-xs text-slate-300">
                  CONFIRM PASSWORD
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={setupConfirm}
                  onChange={(e) => setSetupConfirm(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-[#050816] px-3.5 py-2.5 text-sm text-white focus:border-[#00E5FF] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#00E5FF] to-[#2563EB] py-3 text-sm font-semibold text-[#050816] shadow-glow-cyan disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Initialize Admin Account</span>
              </button>
            </form>
          </>
        ) : mode === 'login' ? (
          <>
            <div className="mb-6 space-y-1.5">
              <div className="inline-flex items-center gap-1.5 font-mono text-xs text-[#00E5FF]">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>SECURE COMMAND CENTER</span>
              </div>
              <h1 className="font-display text-2xl font-bold text-white">Administrator Sign In</h1>
              <p className="text-xs text-slate-400">
                Authorized portfolio owner access only.
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label
                  htmlFor="admin-identifier"
                  className="mb-1.5 block font-mono text-xs text-slate-300"
                >
                  ADMIN EMAIL
                </label>
                <input
                  id="admin-identifier"
                  type="email"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Enter admin email"
                  className="w-full rounded-xl border border-slate-700 bg-[#050816] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-[#00E5FF] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="mb-1.5 block font-mono text-xs text-slate-300"
                >
                  PASSWORD
                </label>
                <div className="relative">
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-slate-700 bg-[#050816] py-2.5 pl-3.5 pr-10 text-sm text-white placeholder-slate-500 focus:border-[#00E5FF] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => setMode('forgot')}
                  className="font-mono text-xs text-[#00E5FF] hover:underline"
                >
                  Forgot password?
                </button>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#00E5FF] to-[#2563EB] py-3 text-sm font-semibold text-[#050816] shadow-glow-cyan hover:brightness-110 disabled:opacity-60"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
                <span>AUTHENTICATE</span>
              </button>
            </form>
          </>
        ) : mode === 'forgot' ? (
          <>
            <div className="mb-6 space-y-1.5">
              <div className="inline-flex items-center gap-1.5 font-mono text-xs text-[#8B5CF6]">
                <KeyRound className="h-3.5 w-3.5" />
                <span>PASSWORD RECOVERY</span>
              </div>
              <h1 className="font-display text-2xl font-bold text-white">Reset Access</h1>
              <p className="text-xs text-slate-400">
                Enter your administrator email address to receive a recovery link if email
                delivery is configured.
              </p>
            </div>

            <form onSubmit={handleForgot} className="space-y-4">
              <div>
                <label className="mb-1.5 block font-mono text-xs text-slate-300">
                  ADMIN EMAIL ADDRESS
                </label>
                <input
                  type="email"
                  required
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-[#050816] px-3.5 py-2.5 text-sm text-white focus:border-[#00E5FF] focus:outline-none"
                />
              </div>

              {forgotInfo && (
                <div className="rounded-xl border border-[#00E5FF]/35 bg-[#00E5FF]/10 p-3 text-xs leading-relaxed text-slate-200">
                  {forgotInfo}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#2563EB] py-3 text-sm font-semibold text-white disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Send Recovery Link</span>
              </button>

              <div className="flex justify-between pt-2 font-mono text-xs">
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="text-slate-400 hover:text-white"
                >
                  ← Back to Sign In
                </button>
                <button
                  type="button"
                  onClick={() => setMode('reset')}
                  className="text-[#00E5FF] hover:underline"
                >
                  Have a reset token?
                </button>
              </div>
            </form>
          </>
        ) : (
          <>
            <div className="mb-6 space-y-1.5">
              <h1 className="font-display text-2xl font-bold text-white">Set New Password</h1>
              <p className="text-xs text-slate-400">
                Paste your recovery token and choose a strong new password.
              </p>
            </div>
            <form onSubmit={handleReset} className="space-y-4">
              <div>
                <label className="mb-1 block font-mono text-xs text-slate-300">RESET TOKEN</label>
                <input
                  type="text"
                  required
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-[#050816] px-3.5 py-2.5 font-mono text-xs text-white focus:border-[#00E5FF] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-xs text-slate-300">
                  NEW PASSWORD (MIN 8 CHARS)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-[#050816] px-3.5 py-2.5 text-sm text-white focus:border-[#00E5FF] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#00E5FF] py-3 text-sm font-semibold text-[#050816] disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Update Password</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('login')}
                className="block w-full text-center font-mono text-xs text-slate-400 hover:text-white"
              >
                ← Back to Sign In
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
