import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import api from "../utils/api";
import { formatLastSeen } from "../utils/format";
import toast from "react-hot-toast";

const STATUS_ICON = { ringing: "📞", accepted: "✅", rejected: "❌", missed: "📵", ended: "🏁" };
const STATUS_COLOR = {
  ringing:  "text-brand-amber",
  accepted: "text-brand-teal",
  rejected: "text-red-400",
  missed:   "text-red-500",
  ended:    "text-gray-500",
};

export default function AdminPage() {
  const { user, logout } = useAuth();
  const { socket }       = useSocket();
  const navigate         = useNavigate();
  const [tab, setTab]    = useState("overview");
  const [stats, setStats]   = useState({ totalUsers: 0, totalRooms: 0, totalMessages: 0, onlineUsers: 0 });
  const [users, setUsers]   = useState([]);
  const [rooms, setRooms]   = useState([]);
  const [calls, setCalls]   = useState([]);
  const [feed, setFeed]     = useState([]);

  const fetchData = useCallback(async () => {
    try {
      const [s, u, r, c] = await Promise.all([
        api.get("/admin/stats"),
        api.get("/admin/users"),
        api.get("/admin/rooms"),
        api.get("/admin/calls"),
      ]);
      setStats(s.data);
      setUsers(u.data.users || []);
      setRooms(r.data.rooms || []);
      setCalls(c.data.calls || []);
    } catch { toast.error("Failed to load dashboard data"); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Live admin socket
  useEffect(() => {
    if (!socket) return;
    socket.emit("admin:join");

    const onActivity = (event) => setFeed((prev) => [event, ...prev].slice(0, 50));
    const onStatus   = ({ userId, isOnline }) => {
      setUsers((prev) => prev.map((u) => u._id === userId ? { ...u, isOnline } : u));
      setStats((prev) => ({
        ...prev,
        onlineUsers: isOnline ? prev.onlineUsers + 1 : Math.max(0, prev.onlineUsers - 1),
      }));
    };

    socket.on("admin:activity", onActivity);
    socket.on("user:status",    onStatus);
    return () => { socket.off("admin:activity", onActivity); socket.off("user:status", onStatus); };
  }, [socket]);

  const handleDeleteUser = async (id) => {
    if (!window.confirm("Delete this user? This cannot be undone.")) return;
    try { await api.delete(`/admin/users/${id}`); setUsers((p) => p.filter((u) => u._id !== id)); toast.success("User deleted"); }
    catch { toast.error("Failed to delete user"); }
  };

  const handleDeleteRoom = async (id) => {
    if (!window.confirm("Delete this room?")) return;
    try { await api.delete(`/admin/rooms/${id}`); setRooms((p) => p.filter((r) => r._id !== id)); toast.success("Room deleted"); }
    catch { toast.error("Failed to delete room"); }
  };

  const missedCallsCount = calls.filter((c) => c.status === "missed").length;
  const TABS = ["overview", "users", "rooms", "calls", "activity"];

  return (
    <div className="min-h-screen bg-surface-900 flex flex-col">
      {/* Header */}
      <header className="bg-surface-800 border-b border-surface-600 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-amber to-orange-500 flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9l6 4.5-6 4.5z"/></svg>
          </div>
          <div>
            <h1 className="font-bold text-gray-100">Admin Dashboard</h1>
            <p className="text-xs text-gray-500">Welcome back, {user?.username}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => navigate("/chat")} className="btn-ghost text-sm">← Go to Chat</button>
          <button onClick={() => logout()} className="btn-ghost text-red-400 hover:text-red-300 text-sm">Logout</button>
        </div>
      </header>

      {/* Tabs */}
      <nav className="bg-surface-800 border-b border-surface-600 px-6">
        <div className="flex gap-1">
          {TABS.map((t) => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-4 py-3 text-sm font-medium capitalize transition-colors border-b-2 relative ${tab === t ? "border-accent text-accent" : "border-transparent text-gray-400 hover:text-gray-200"}`}>
              {t}
              {t === "calls" && missedCallsCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[9px] flex items-center justify-center">
                  {missedCallsCount}
                </span>
              )}
            </button>
          ))}
        </div>
      </nav>

      <main className="flex-1 p-6 max-w-7xl mx-auto w-full">

        {/* ── Overview ── */}
        {tab === "overview" && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: "Total Users",    value: stats.totalUsers,    icon: "👤", color: "from-blue-500 to-indigo-600" },
                { label: "Total Rooms",    value: stats.totalRooms,    icon: "🏠", color: "from-violet-500 to-purple-600" },
                { label: "Total Messages", value: stats.totalMessages, icon: "💬", color: "from-teal-400 to-cyan-500" },
                { label: "Online Now",     value: stats.onlineUsers,   icon: "🟢", color: "from-emerald-400 to-green-500" },
              ].map((card) => (
                <div key={card.label} className="bg-surface-800 border border-surface-600 rounded-2xl p-5">
                  <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${card.color} flex items-center justify-center text-lg mb-3`}>{card.icon}</div>
                  <p className="text-3xl font-bold text-gray-100">{card.value.toLocaleString()}</p>
                  <p className="text-sm text-gray-500 mt-1">{card.label}</p>
                </div>
              ))}
            </div>
            {/* Missed calls alert */}
            {missedCallsCount > 0 && (
              <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-4 flex items-center gap-3">
                <span className="text-2xl">📵</span>
                <div>
                  <p className="text-red-400 font-semibold">{missedCallsCount} missed call{missedCallsCount !== 1 ? "s" : ""}</p>
                  <p className="text-gray-500 text-sm">View in the Calls tab</p>
                </div>
                <button onClick={() => setTab("calls")} className="ml-auto text-red-400 hover:text-red-300 text-sm">View →</button>
              </div>
            )}
            <div className="bg-surface-800 border border-surface-600 rounded-2xl p-5">
              <h2 className="font-semibold text-gray-200 mb-4 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-brand-teal animate-pulse" />Live Activity
              </h2>
              {feed.length === 0 ? <p className="text-gray-500 text-sm">No activity yet. Events appear here in real-time.</p> : (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {feed.map((item, i) => (
                    <div key={i} className="flex items-center gap-3 text-sm py-2 border-b border-surface-700 last:border-0">
                      <span className="text-lg">{item.type === "online" ? "🟢" : item.type === "offline" ? "⚫" : item.type === "message" ? "💬" : "📋"}</span>
                      <span className="text-gray-300">{item.message}</span>
                      <span className="ml-auto text-gray-600 text-xs">{new Date(item.at).toLocaleTimeString()}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── Users ── */}
        {tab === "users" && (
          <div className="bg-surface-800 border border-surface-600 rounded-2xl overflow-hidden">
            <div className="p-5 border-b border-surface-600 flex items-center justify-between">
              <h2 className="font-semibold text-gray-200">All Users ({users.length})</h2>
              <button onClick={fetchData} className="btn-ghost text-sm">↻ Refresh</button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-surface-700">
                  <tr>{["User","Email","Role","Status","Last Seen","Actions"].map((h) => <th key={h} className="text-left px-4 py-3 text-gray-400 font-medium">{h}</th>)}</tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u._id} className="border-t border-surface-700 hover:bg-surface-700/50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <img src={u.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${u.username}`} alt="" className="w-8 h-8 rounded-xl" />
                          <span className="font-medium text-gray-200">{u.username}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-400">{u.email}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${u.role === "admin" ? "bg-brand-amber/20 text-brand-amber" : "bg-surface-600 text-gray-400"}`}>{u.role}</span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className={`w-2 h-2 rounded-full ${u.isOnline ? "bg-brand-teal" : "bg-gray-600"}`} />
                          <span className={u.isOnline ? "text-brand-teal" : "text-gray-500"}>{u.isOnline ? "Online" : "Offline"}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-500">{formatLastSeen(u.lastSeen)}</td>
                      <td className="px-4 py-3">
                        {u._id !== user?._id && u.role !== "admin" && (
                          <button onClick={() => handleDeleteUser(u._id)} className="text-red-400 hover:text-red-300 text-xs px-2 py-1 rounded-lg hover:bg-red-500/10 transition-colors">Delete</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── Rooms ── */}
        {tab === "rooms" && (
          <div className="bg-surface-800 border border-surface-600 rounded-2xl overflow-hidden">
            <div className="p-5 border-b border-surface-600 flex items-center justify-between">
              <h2 className="font-semibold text-gray-200">All Rooms ({rooms.length})</h2>
              <button onClick={fetchData} className="btn-ghost text-sm">↻ Refresh</button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-surface-700">
                  <tr>{["Room","Type","Members","Created By","Actions"].map((h) => <th key={h} className="text-left px-4 py-3 text-gray-400 font-medium">{h}</th>)}</tr>
                </thead>
                <tbody>
                  {rooms.map((r) => (
                    <tr key={r._id} className="border-t border-surface-700 hover:bg-surface-700/50">
                      <td className="px-4 py-3 font-medium text-gray-200">{r.name}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${r.isPrivate ? "bg-brand-amber/20 text-brand-amber" : "bg-teal-500/20 text-teal-400"}`}>
                          {r.isGroup ? (r.isPrivate ? "🔒 Private" : "🌐 Public") : "💬 DM"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-400">{r.memberCount}</td>
                      <td className="px-4 py-3 text-gray-400">{r.createdBy?.username || "—"}</td>
                      <td className="px-4 py-3">
                        <button onClick={() => handleDeleteRoom(r._id)} className="text-red-400 hover:text-red-300 text-xs px-2 py-1 rounded-lg hover:bg-red-500/10 transition-colors">Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── Calls ── */}
        {tab === "calls" && (
          <div className="bg-surface-800 border border-surface-600 rounded-2xl overflow-hidden">
            <div className="p-5 border-b border-surface-600 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <h2 className="font-semibold text-gray-200">Call Logs ({calls.length})</h2>
                {missedCallsCount > 0 && (
                  <span className="badge bg-red-500/20 text-red-400">{missedCallsCount} missed</span>
                )}
              </div>
              <button onClick={fetchData} className="btn-ghost text-sm">↻ Refresh</button>
            </div>
            {calls.length === 0 ? (
              <div className="text-center py-16"><div className="text-4xl mb-3">📞</div><p className="text-gray-500">No calls yet</p></div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-surface-700">
                    <tr>{["Caller","Receiver","Type","Status","Started","Duration"].map((h) => <th key={h} className="text-left px-4 py-3 text-gray-400 font-medium">{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    {calls.map((c) => {
                      const duration = c.endedAt && c.startedAt
                        ? Math.round((new Date(c.endedAt) - new Date(c.startedAt)) / 1000)
                        : null;
                      return (
                        <tr key={c._id} className={`border-t border-surface-700 hover:bg-surface-700/50 ${c.status === "missed" ? "bg-red-500/5" : ""}`}>
                          <td className="px-4 py-3 font-medium text-gray-200">{c.caller?.username || "—"}</td>
                          <td className="px-4 py-3 text-gray-300">{c.receiver?.username || "—"}</td>
                          <td className="px-4 py-3">
                            <span className="text-xs">{c.callType === "video" ? "📹 Video" : "📞 Audio"}</span>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`text-xs font-medium ${STATUS_COLOR[c.status] || "text-gray-500"}`}>
                              {STATUS_ICON[c.status]} {c.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-gray-500 text-xs">{new Date(c.startedAt).toLocaleString()}</td>
                          <td className="px-4 py-3 text-gray-500 text-xs">
                            {duration !== null ? `${duration}s` : c.status === "ringing" ? "Ringing…" : "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ── Activity ── */}
        {tab === "activity" && (
          <div className="bg-surface-800 border border-surface-600 rounded-2xl p-5">
            <h2 className="font-semibold text-gray-200 mb-4">Live Activity Feed</h2>
            {feed.length === 0 ? (
              <div className="text-center py-16"><div className="text-4xl mb-3">📡</div><p className="text-gray-500">Waiting for live events…</p></div>
            ) : (
              <div className="space-y-1">
                {feed.map((item, i) => (
                  <div key={i} className="flex items-start gap-3 p-3 rounded-xl hover:bg-surface-700 transition-colors">
                    <span className="text-lg flex-shrink-0 mt-0.5">
                      {item.type === "online" ? "🟢" : item.type === "offline" ? "⚫" : item.type === "message" ? "💬" : "📋"}
                    </span>
                    <div className="flex-1">
                      <p className="text-gray-300 text-sm">{item.message}</p>
                      <p className="text-gray-600 text-xs mt-0.5">{new Date(item.at).toLocaleString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
