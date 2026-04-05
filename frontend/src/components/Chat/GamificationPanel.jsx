/**
 * Gamification Panel — XP, level, badges, leaderboard, achievements
 */
import { useState, useEffect, useCallback } from "react";
import api from "../../utils/api";
import toast from "react-hot-toast";

function XPBar({ xp, level }) {
  const nextLevelXP = level * 100;
  const currentLevelXP = (level - 1) * 100;
  const progress = Math.min(100, Math.round(((xp - currentLevelXP) / (nextLevelXP - currentLevelXP)) * 100));
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-gray-400">Level {level}</span>
        <span className="text-gray-500">{xp} / {nextLevelXP} XP</span>
      </div>
      <div className="w-full h-2 rounded-full bg-surface-600 overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-accent to-brand-teal transition-all duration-700"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}

export default function GamificationPanel({ isOpen, onClose }) {
  const [tab, setTab] = useState("stats");
  const [stats, setStats] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadStats = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, lbRes] = await Promise.all([
        api.get("/gamification/my-stats"),
        api.get("/gamification/leaderboard"),
      ]);
      setStats(statsRes.data);
      setLeaderboard(lbRes.data.leaderboard || []);
    } catch {
      toast.error("Failed to load gamification data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) loadStats();
  }, [isOpen, loadStats]);

  if (!isOpen) return null;

  const RANK_ICONS = ["🥇", "🥈", "🥉"];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg bg-surface-800 border border-surface-600 rounded-2xl shadow-2xl overflow-hidden animate-slide-up">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-surface-600 bg-gradient-to-r from-yellow-500/10 to-orange-500/10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center shadow-lg">
              <span className="text-base">🏆</span>
            </div>
            <div>
              <h2 className="font-semibold text-gray-100 text-sm">Gamification</h2>
              <p className="text-[10px] text-gray-500">XP · Badges · Leaderboard</p>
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
          {[["stats","📊 My Stats"],["leaderboard","🏅 Leaderboard"],["badges","🎖️ Badges"]].map(([id, label]) => (
            <button key={id} onClick={() => setTab(id)}
              className={`flex-1 py-2.5 text-xs font-medium transition-colors ${tab === id ? "text-yellow-400 border-b-2 border-yellow-400 bg-yellow-400/5" : "text-gray-500 hover:text-gray-300"}`}>
              {label}
            </button>
          ))}
        </div>

        <div className="p-5 max-h-[60vh] overflow-y-auto">
          {loading && (
            <div className="flex justify-center py-8">
              <div className="w-6 h-6 rounded-full border-2 border-yellow-400 border-t-transparent animate-spin" />
            </div>
          )}

          {/* My Stats Tab */}
          {!loading && tab === "stats" && stats && (
            <div className="space-y-5">
              <div className="p-4 bg-surface-700 rounded-xl border border-surface-600">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-medium text-gray-300">Experience Points</span>
                  <span className="badge bg-yellow-400/10 text-yellow-400">Level {stats.level}</span>
                </div>
                <XPBar xp={stats.xpPoints} level={stats.level} />
              </div>

              <div className="grid grid-cols-3 gap-3">
                {[
                  { icon: "✉️", label: "Messages",   value: stats.messagesSent || 0 },
                  { icon: "⭐", label: "XP Points",  value: stats.xpPoints || 0 },
                  { icon: "❤️", label: "Reputation", value: stats.reputationScore || 0 },
                ].map(({ icon, label, value }) => (
                  <div key={label} className="p-3 bg-surface-700 rounded-xl border border-surface-600 text-center">
                    <div className="text-lg mb-1">{icon}</div>
                    <div className="text-base font-bold text-gray-100">{value}</div>
                    <div className="text-[10px] text-gray-500">{label}</div>
                  </div>
                ))}
              </div>

              {stats.achievements?.length > 0 && (
                <div>
                  <p className="text-xs text-gray-400 mb-2">Recent Achievements</p>
                  <div className="space-y-2">
                    {stats.achievements.slice(0, 3).map((a) => (
                      <div key={a.id} className="flex items-center gap-3 p-2.5 bg-surface-700 rounded-xl">
                        <span className="text-xl">{a.icon || "🏆"}</span>
                        <div>
                          <p className="text-xs font-medium text-gray-200">{a.name}</p>
                          <p className="text-[10px] text-gray-500">{a.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Leaderboard Tab */}
          {!loading && tab === "leaderboard" && (
            <div className="space-y-2">
              {leaderboard.length === 0 && <p className="text-xs text-gray-600 text-center py-8">No data yet</p>}
              {leaderboard.map((u, i) => (
                <div key={u._id} className={`flex items-center gap-3 p-3 rounded-xl border transition-colors ${i < 3 ? "bg-yellow-400/5 border-yellow-400/20" : "bg-surface-700 border-surface-600"}`}>
                  <span className="text-lg w-7 text-center flex-shrink-0">{RANK_ICONS[i] || `#${i + 1}`}</span>
                  <img
                    src={u.avatar}
                    alt={u.username}
                    className="w-8 h-8 rounded-full object-cover border border-surface-500 flex-shrink-0"
                    onError={(e) => { e.target.src = `https://api.dicebear.com/7.x/avataaars/svg?seed=${u.username}`; }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-gray-200 truncate">{u.username}</p>
                    <p className="text-[10px] text-gray-500">Level {u.level} · {u.xpPoints} XP</p>
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="text-xs font-bold text-yellow-400">{u.xpPoints}</span>
                    <span className="text-[9px] text-gray-600">XP</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Badges Tab */}
          {!loading && tab === "badges" && (
            <div className="space-y-3">
              {[
                { id:"first_message", name:"First Message",      desc:"Sent your first message",    icon:"💬", xpRequired:0 },
                { id:"chatterbox",    name:"Chatterbox",          desc:"Sent 50+ messages",           icon:"🗨️",  xpRequired:100 },
                { id:"xp_100",        name:"Rising Star",         desc:"Earned 100 XP",               icon:"⭐",  xpRequired:100 },
                { id:"xp_500",        name:"Power User",          desc:"Earned 500 XP",               icon:"🌟",  xpRequired:500 },
                { id:"xp_2000",       name:"Legend",              desc:"Earned 2000 XP",              icon:"🏆",  xpRequired:2000 },
                { id:"social",        name:"Social Butterfly",    desc:"Made 5 friends",              icon:"🦋",  xpRequired:50 },
              ].map((badge) => {
                const unlocked = (stats?.badges || []).some((b) => b.id === badge.id || b.name === badge.id);
                return (
                  <div key={badge.id} className={`flex items-center gap-3 p-3 rounded-xl border transition-colors ${unlocked ? "bg-surface-700 border-accent/30" : "bg-surface-800 border-surface-700 opacity-50"}`}>
                    <span className="text-2xl w-10 text-center">{unlocked ? badge.icon : "🔒"}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-gray-200">{badge.name}</p>
                      <p className="text-[10px] text-gray-500">{badge.desc}</p>
                    </div>
                    {unlocked && <span className="text-[10px] text-accent font-medium">Unlocked</span>}
                    {!unlocked && <span className="text-[10px] text-gray-600">{badge.xpRequired} XP</span>}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
