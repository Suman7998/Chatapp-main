import { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import { useUsers } from "../../hooks/useUsers";
import { formatLastSeen, getInitials, getAvatarColor } from "../../utils/format";
import UserProfileModal from "./UserProfileModal";

export default function UsersSidebar({ isOpen, onClose, onStartChat, onCall }) {
  const { user }   = useAuth();
  const [search, setSearch] = useState("");
  const { users, loading, refetch } = useUsers(search);
  const [selectedUser, setSelectedUser] = useState(null);

  // Refresh on open
  useEffect(() => { if (isOpen) refetch(); }, [isOpen]); // eslint-disable-line

  useEffect(() => {
    if (!isOpen) setSelectedUser(null);
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-30 bg-black/50 lg:hidden" onClick={onClose} />

      {/* Panel */}
      <div className="fixed left-0 top-0 h-full w-72 bg-surface-800 border-r border-surface-600 z-40 flex flex-col animate-slide-in-right shadow-2xl shadow-black/40">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-4 border-b border-surface-600">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-accent to-brand-teal flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/>
              </svg>
            </div>
            <h2 className="font-semibold text-gray-100 text-sm">All Users</h2>
          </div>
          <button onClick={onClose} className="btn-ghost p-1.5">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Search */}
        <div className="px-3 py-3 border-b border-surface-600">
          <div className="relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search users…"
              className="w-full pl-8 pr-3 py-2 bg-surface-700 border border-surface-500 rounded-xl text-sm text-gray-100 placeholder-gray-500 focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-colors"
            />
            {search && (
              <button onClick={() => setSearch("")} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
        </div>

        {/* Users list */}
        <div className="flex-1 overflow-y-auto py-2 px-2">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" />
            </div>
          ) : users.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-3xl mb-2">🔍</div>
              <p className="text-gray-500 text-sm">
                {search ? "No users found" : "No other users yet"}
              </p>
            </div>
          ) : (
            users.map((u) => {
              const gradient = getAvatarColor(u.username);
              return (
                <div
                  key={u._id}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-surface-700 cursor-pointer transition-all duration-150 group"
                  onClick={() => setSelectedUser(u)}
                >
                  {/* Avatar + online dot */}
                  <div className="relative flex-shrink-0">
                    {u.avatar ? (
                      <img src={u.avatar} alt={u.username} className="w-9 h-9 rounded-xl object-cover" onError={(e) => { e.target.style.display = "none"; }} />
                    ) : (
                      <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center text-white text-xs font-bold`}>
                        {getInitials(u.username)}
                      </div>
                    )}
                    <span className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-surface-800 ${u.isOnline ? "bg-brand-teal" : "bg-gray-600"}`} />
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-gray-200 truncate">{u.username}</p>
                      {u.friendshipStatus === "incoming_pending" && (
                        <span className="badge bg-amber-500/20 text-amber-500 text-[10px] px-1.5 py-0.5 rounded">Action Req</span>
                      )}
                      {u.friendshipStatus === "outgoing_pending" && (
                        <span className="badge bg-surface-500 text-gray-400 text-[10px] px-1.5 py-0.5 rounded">Sent</span>
                      )}
                      {u.friendshipStatus === "friends" && (
                        <span className="badge bg-brand-teal/20 text-brand-teal text-[10px] px-1.5 py-0.5 rounded">Friend</span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 truncate">
                      {u.isOnline ? (
                        <span className="text-brand-teal">● Online</span>
                      ) : (
                        `Last seen ${formatLastSeen(u.lastSeen)}`
                      )}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-surface-600 text-xs text-gray-600 text-center">
          {users.length} user{users.length !== 1 ? "s" : ""} · Refreshes every 30s
        </div>
      </div>

      <UserProfileModal
        isOpen={!!selectedUser}
        onClose={() => setSelectedUser(null)}
        user={selectedUser}
        onMessage={(u) => {
          onStartChat?.(u);
          setSelectedUser(null);
          onClose();
        }}
        onCall={(u, type) => {
          onCall?.(u, type);
          setSelectedUser(null);
          onClose();
        }}
      />
    </>
  );
}
