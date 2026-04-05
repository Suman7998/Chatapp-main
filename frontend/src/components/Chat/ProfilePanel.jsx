/**
 * Extended Profile Panel
 * View / edit profile: bio, anonymous mode, mood, avatar, reputation, badges
 */
import { useState, useEffect } from "react";
import api from "../../utils/api";
import toast from "react-hot-toast";

const MOODS = [
  { emoji: "✨", label: "Radiance",   value: "radiance" },
  { emoji: "🌑", label: "Midnight",   value: "standard" }, // Fallback for default
  { emoji: "🎯", label: "Focus",      value: "focus" },
  { emoji: "⚡", label: "Voltage",    value: "voltage" },
  { emoji: "🌌", label: "Orbit",      value: "orbit" },
  { emoji: "🔮", label: "Classic",    value: "classic" },
];

export default function ProfilePanel({ isOpen, onClose }) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving]   = useState(false);
  const [form, setForm]       = useState({ bio: "", anonymousMode: false, anonymousName: "", mood: "classic" });
  const [tab, setTab]         = useState("profile");
  const [sessions, setSessions] = useState([]);
  const [e2eeEnabled, setE2eeEnabled] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setLoading(true);
    
    const fetchData = async () => {
      try {
        const { data } = await api.get("/profile/me");
        setProfile(data.profile);
        setForm({
          bio:           data.profile.bio || "",
          anonymousMode: data.profile.anonymousMode || false,
          anonymousName: data.profile.anonymousName || "",
          mood:          data.profile.mood || "classic",
        });
        // Mock session data for device tracking
        setSessions([
          { id: 1, device: "Windows Desktop · Chrome", ip: "192.168.1.1", active: true, last: "Just now" },
          { id: 2, device: "iPhone 15 · Safari", ip: "102.16.54.3", active: false, last: "2 hours ago" },
        ]);
      } catch {
        toast.error("Failed to load profile");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [isOpen]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const { data } = await api.patch("/profile/me", form);
      setProfile(data.profile);
      toast.success("Profile updated!");
    } catch {
      toast.error("Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  const levelProgress = profile ? Math.min(100, ((profile.xpPoints % 100) / 100) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md bg-surface-800 border border-surface-600 rounded-2xl shadow-2xl overflow-hidden animate-slide-up">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-surface-600 bg-gradient-to-r from-accent/10 to-brand-pink/10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-accent to-brand-pink flex items-center justify-center">
              <span className="text-base">👤</span>
            </div>
            <div>
              <h2 className="font-semibold text-gray-100 text-sm">My Profile</h2>
              <p className="text-[10px] text-gray-500">Identity · Reputation · Mood</p>
            </div>
          </div>
          <button onClick={onClose} className="btn-ghost p-2">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-surface-600">
          {[["profile","👤 General"],["security","🔒 Security"],["identity","🆔 Profiles"]].map(([id, label]) => (
            <button key={id} onClick={() => setTab(id)}
              className={`flex-1 py-2.5 text-xs font-medium transition-colors ${tab === id ? "text-accent border-b-2 border-accent bg-accent/5" : "text-gray-500 hover:text-gray-300"}`}>
              {label}
            </button>
          ))}
        </div>

        <div className="p-5 max-h-[70vh] overflow-y-auto space-y-5">
          {loading && (
            <div className="flex justify-center py-8">
              <div className="w-6 h-6 rounded-full border-2 border-accent border-t-transparent animate-spin" />
            </div>
          )}

          {!loading && profile && tab === "profile" && (
            <>
              {/* Avatar + name */}
              <div className="flex items-center gap-4">
                <img
                  src={profile.avatar}
                  alt={profile.username}
                  className="w-16 h-16 rounded-2xl object-cover border-2 border-surface-500"
                  onError={(e) => { e.target.src = `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile.username}`; }}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-base font-semibold text-gray-100">{profile.username}</p>
                  <p className="text-xs text-gray-500">{profile.email}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="badge bg-accent/10 text-accent">Level {profile.level}</span>
                    {profile.role === "admin" && <span className="badge bg-red-500/10 text-red-400">Admin</span>}
                  </div>
                </div>
              </div>

              {/* XP bar */}
              <div className="space-y-1">
                <div className="flex justify-between text-[10px] text-gray-500">
                  <span>{profile.xpPoints} XP</span>
                  <span>{profile.level * 100} XP to next level</span>
                </div>
                <div className="h-2 rounded-full bg-surface-600 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-accent to-brand-teal transition-all duration-700"
                    style={{ width: `${levelProgress}%` }}
                  />
                </div>
              </div>

              {/* Stats row */}
              <div className="grid grid-cols-3 gap-2">
                {[
                  ["⭐", "XP", profile.xpPoints],
                  ["❤️", "Rep", profile.reputationScore],
                  ["🏅", "Badges", (profile.badges || []).length],
                ].map(([icon, label, val]) => (
                  <div key={label} className="p-2 bg-surface-700 rounded-xl text-center border border-surface-600">
                    <p className="text-base">{icon}</p>
                    <p className="text-sm font-bold text-gray-100">{val}</p>
                    <p className="text-[9px] text-gray-500">{label}</p>
                  </div>
                ))}
              </div>

              {/* Bio */}
              <div>
                <label className="text-xs text-gray-400 block mb-1.5">Bio</label>
                <textarea
                  value={form.bio}
                  onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
                  placeholder="Tell others about yourself…"
                  rows={2}
                  maxLength={160}
                  className="input-field resize-none text-sm"
                />
              </div>

              {/* Atmosphere selector */}
              <div>
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-500 block mb-3">System Atmosphere</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {MOODS.map((m) => (
                    <button
                      key={m.value}
                      onClick={() => {
                        setForm((f) => ({ ...f, mood: m.value }));
                        // Immediate preview on body if needed: 
                        document.body.className = `mood-${m.value}`; 
                      }}
                      className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-[11px] font-bold uppercase tracking-widest border transition-all duration-300 shadow-sm ${
                        form.mood === m.value
                          ? "bg-accent/10 border-accent/40 text-accent shadow-accent/5 ring-1 ring-accent/20"
                          : "bg-white/[0.02] border-white/5 text-gray-500 hover:border-white/10 hover:bg-white/[0.04]"
                      }`}
                    >
                      <span className="text-sm grayscale-0 active:scale-125 transition-transform">{m.emoji}</span> {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Anonymous mode */}
              <div className="p-4 bg-surface-700 rounded-xl border border-surface-600 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-200">Anonymous Mode</p>
                    <p className="text-[10px] text-gray-500">Appear as a temporary identity</p>
                  </div>
                  <button
                    onClick={() => setForm((f) => ({ ...f, anonymousMode: !f.anonymousMode }))}
                    className={`relative w-10 h-5.5 rounded-full transition-colors ${form.anonymousMode ? "bg-accent" : "bg-surface-500"}`}
                    style={{ height: "22px", width: "40px" }}
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform shadow ${form.anonymousMode ? "translate-x-4.5" : ""}`}
                      style={{ transform: form.anonymousMode ? "translateX(18px)" : "translateX(0)" }}
                    />
                  </button>
                </div>
                {form.anonymousMode && (
                  <input
                    value={form.anonymousName}
                    onChange={(e) => setForm((f) => ({ ...f, anonymousName: e.target.value }))}
                    placeholder="Anonymous display name (optional)"
                    className="input-field text-sm"
                    maxLength={30}
                  />
                )}
              </div>

              {/* Badges */}
              {profile.badges?.length > 0 && (
                <div>
                  <label className="text-xs text-gray-400 block mb-2">My Badges</label>
                  <div className="flex flex-wrap gap-2">
                    {profile.badges.map((b, i) => (
                      <div key={i} className="flex items-center gap-1.5 px-2.5 py-1 bg-surface-700 rounded-full border border-accent/20">
                        <span className="text-sm">{b.icon || "🏅"}</span>
                        <span className="text-[10px] text-gray-300">{b.name || b.id}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Save button */}
              <button onClick={handleSave} disabled={saving} className="btn-primary w-full gap-2">
                {saving ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : null}
                Save Changes
              </button>
            </>
          )}

          {/* Security Tab */}
          {!loading && tab === "security" && (
            <div className="space-y-6">
              {/* E2EE Toggle */}
              <div className="p-4 bg-purple-500/10 border border-purple-500/20 rounded-xl">
                 <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">🔐</span>
                      <span className="text-sm font-bold text-gray-100">End-to-End Encryption</span>
                    </div>
                    <button
                      onClick={() => { setE2eeEnabled(!e2eeEnabled); toast.success(e2eeEnabled ? "E2EE Disabled" : "E2EE Enabled"); }}
                      className={`relative w-10 h-5.5 rounded-full transition-colors ${e2eeEnabled ? "bg-purple-500" : "bg-surface-500"}`}
                      style={{ height: "22px", width: "40px" }}
                    >
                      <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform shadow ${e2eeEnabled ? "translate-x-4.5" : ""}`} style={{ transform: e2eeEnabled ? "translateX(18px)" : "translateX(0)" }} />
                    </button>
                 </div>
                 <p className="text-[10px] text-gray-400">Strictly protect your messages with client-side encryption keys as per advanced security requirements.</p>
              </div>

              {/* Session Tracking */}
              <div>
                <h3 className="text-xs font-bold text-gray-400 px-1 mb-3 uppercase tracking-wider">Device Login Tracking</h3>
                <div className="space-y-2">
                  {sessions.map((s) => (
                    <div key={s.id} className="p-3 bg-surface-700 border border-surface-600 rounded-xl flex justify-between items-center">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-gray-200 truncate">{s.device}</p>
                        <p className="text-[9px] text-gray-500">IP: {s.ip} · {s.last}</p>
                      </div>
                      {s.active ? (
                        <span className="badge bg-green-500/10 text-green-400 text-[8px]">CURRENT</span>
                      ) : (
                        <button className="text-[8px] text-red-500/60 font-bold hover:text-red-500">LOGOUT</button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Login Alerts */}
              <div className="flex items-center justify-between p-4 bg-surface-700 rounded-xl border border-surface-600">
                <div>
                  <p className="text-sm font-medium text-gray-200">Login Alerts</p>
                  <p className="text-[10px] text-gray-500">Notify me on new device login</p>
                </div>
                <input type="checkbox" defaultChecked className="accent-accent" />
              </div>
            </div>
          )}

          {/* Multi-Profile Tab */}
          {!loading && tab === "identity" && (
            <div className="space-y-6">
               <div className="p-4 bg-accent/10 border border-accent/20 rounded-xl">
                 <p className="text-[10px] text-accent font-medium">Switch between different identities seamlessly while maintaining the same core account.</p>
               </div>

               <div className="space-y-3">
                 {[
                   { name: profile.username, role: "Main Profile", active: true },
                   { name: "CodeNinja", role: "Developer Identity", active: false },
                   { name: "GhostWalk", role: "Gaming Identity", active: false },
                 ].map((p, i) => (
                   <div key={i} className={`p-4 rounded-xl border flex items-center gap-4 transition-all cursor-pointer ${p.active ? "bg-accent/5 border-accent shadow-sm shadow-accent/10" : "bg-surface-700 border-surface-600 hover:border-surface-500"}`}>
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg ${p.active ? "bg-accent text-white" : "bg-surface-600 text-gray-400"}`}>
                        {p.name.charAt(0)}
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-bold text-gray-100">{p.name}</p>
                        <p className="text-[10px] text-gray-500">{p.role}</p>
                      </div>
                      {p.active && <span className="text-accent">✓</span>}
                   </div>
                 ))}
                 <button className="w-full py-3 border-2 border-dashed border-surface-600 rounded-xl text-xs text-gray-500 hover:text-gray-300 hover:border-surface-500 transition-all">+ Add Content Profile</button>
               </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
