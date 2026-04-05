import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import toast from "react-hot-toast";

export default function RegisterPage() {
  const { register, isAuthenticated } = useAuth();
  const navigate  = useNavigate();
  const location  = useLocation();

  const params    = new URLSearchParams(location.search);
  const nextParam = params.get("next");
  const from      = nextParam || "/chat";

  const [form, setForm]       = useState({ username: "", email: "", password: "", confirm: "" });
  const [errors, setErrors]   = useState({});
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw]   = useState(false);

  if (isAuthenticated) { navigate(from, { replace: true }); return null; }

  // ── Password strength ────────────────────────────────────────────────────
  const getPwStrength = (pw) => {
    if (!pw) return { score: 0, label: "", color: "" };
    let s = 0;
    if (pw.length >= 6)  s++;
    if (pw.length >= 10) s++;
    if (/[A-Z]/.test(pw)) s++;
    if (/[0-9]/.test(pw)) s++;
    if (/[^A-Za-z0-9]/.test(pw)) s++;
    const lvl = ["", { l: "Weak", c: "bg-red-500" }, { l: "Fair", c: "bg-brand-amber" }, { l: "Good", c: "bg-yellow-400" }, { l: "Strong", c: "bg-brand-teal" }, { l: "Very strong", c: "bg-emerald-400" }];
    return { score: s, label: lvl[s]?.l || "", color: lvl[s]?.c || "" };
  };
  const strength = getPwStrength(form.password);

  const validate = () => {
    const e = {};
    if (!form.username.trim()) e.username = "Username is required";
    else if (form.username.length < 3) e.username = "At least 3 characters";
    else if (!/^[a-zA-Z0-9_]+$/.test(form.username)) e.username = "Letters, numbers, underscores only";
    if (!form.email.trim()) e.email = "Email is required";
    else if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = "Enter a valid email";
    if (!form.password) e.password = "Password is required";
    else if (form.password.length < 6) e.password = "At least 6 characters";
    if (form.password !== form.confirm) e.confirm = "Passwords do not match";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await register(form.username.trim(), form.email.trim().toLowerCase(), form.password);
      toast.success("Account created successfully!");
      navigate(from, { replace: true });
    } catch (err) {
      const msg = err.response?.data?.error ?? "Registration failed";
      toast.error(msg);
      setErrors({ general: msg });
    } finally {
      setLoading(false);
    }
  };

  const set = (field) => (e) => {
    setForm((p) => ({ ...p, [field]: e.target.value }));
    setErrors((p) => ({ ...p, [field]: undefined, general: undefined }));
  };

  // ── Registration form ─────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-surface-900 flex items-center justify-center p-4">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-96 h-96 bg-brand-teal/5 rounded-full blur-3xl" />
      </div>
      <div className="w-full max-w-md animate-fade-in">
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-accent to-brand-teal flex items-center justify-center mb-4 shadow-lg shadow-accent/20">
            <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/></svg>
          </div>
          <h1 className="text-2xl font-bold text-gray-100">Create your account</h1>
          <p className="text-gray-500 text-sm mt-1">Join ChatApp for free</p>
          {nextParam && <p className="text-xs text-accent mt-2 bg-accent/10 px-3 py-1 rounded-full">Register to join room via invite link</p>}
        </div>

        <div className="card p-8">
          {errors.general && (
            <div role="alert" className="mb-4 px-4 py-3 bg-red-500/10 border border-red-500/20 rounded-xl text-sm text-red-400">{errors.general}</div>
          )}
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {/* Username */}
            <div>
              <label htmlFor="username" className="block text-xs font-medium text-gray-400 mb-1.5">Username</label>
              <input id="username" type="text" autoComplete="username" value={form.username} onChange={set("username")} placeholder="cooluser_42" aria-invalid={!!errors.username} className={`input-field ${errors.username ? "border-red-500" : ""}`} maxLength={20} />
              {errors.username ? <p className="text-xs text-red-400 mt-1">{errors.username}</p> : <p className="text-xs text-gray-600 mt-1">Letters, numbers, underscores only</p>}
            </div>
            {/* Email */}
            <div>
              <label htmlFor="reg-email" className="block text-xs font-medium text-gray-400 mb-1.5">Email address</label>
              <input id="reg-email" type="email" autoComplete="email" value={form.email} onChange={set("email")} placeholder="you@example.com" aria-invalid={!!errors.email} className={`input-field ${errors.email ? "border-red-500" : ""}`} />
              {errors.email && <p className="text-xs text-red-400 mt-1">{errors.email}</p>}
            </div>
            {/* Password */}
            <div>
              <label htmlFor="reg-password" className="block text-xs font-medium text-gray-400 mb-1.5">Password</label>
              <div className="relative">
                <input id="reg-password" type={showPw ? "text" : "password"} autoComplete="new-password" value={form.password} onChange={set("password")} placeholder="Min 6 characters" aria-invalid={!!errors.password} className={`input-field pr-10 ${errors.password ? "border-red-500" : ""}`} />
                <button type="button" onClick={() => setShowPw((v) => !v)} aria-label={showPw ? "Hide" : "Show"} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    {showPw ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /> : <><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></>}
                  </svg>
                </button>
              </div>
              {form.password && (
                <div className="mt-2">
                  <div className="flex gap-1">{[1,2,3,4,5].map((i) => <div key={i} className={`h-1 flex-1 rounded-full transition-all ${i <= strength.score ? strength.color : "bg-surface-600"}`} />)}</div>
                  <p className="text-xs mt-1 text-gray-500">{strength.label}</p>
                </div>
              )}
              {errors.password && <p className="text-xs text-red-400 mt-1">{errors.password}</p>}
            </div>
            {/* Confirm */}
            <div>
              <label htmlFor="confirm" className="block text-xs font-medium text-gray-400 mb-1.5">Confirm password</label>
              <input id="confirm" type="password" autoComplete="new-password" value={form.confirm} onChange={set("confirm")} placeholder="••••••••" aria-invalid={!!errors.confirm} className={`input-field ${errors.confirm ? "border-red-500" : ""}`} />
              {errors.confirm && <p className="text-xs text-red-400 mt-1">{errors.confirm}</p>}
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full py-3 mt-2">
              {loading ? <span className="flex items-center gap-2"><svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/></svg>Creating account…</span> : "Create account"}
            </button>
          </form>
        </div>
        <p className="text-center text-sm text-gray-500 mt-6">
          Already have an account?{" "}
          <Link to={`/login${nextParam ? `?next=${encodeURIComponent(nextParam)}` : ""}`} className="text-accent hover:text-accent-hover font-medium transition-colors">Sign in</Link>
        </p>
        <p className="text-center mt-3"><Link to="/" className="text-xs text-gray-600 hover:text-gray-400 transition-colors">← Back to home</Link></p>
      </div>
    </div>
  );
}
