import Avatar from "../UI/Avatar";
import { formatLastSeen } from "../../utils/format";
import { useSocket } from "../../context/SocketContext";
import { useAuth } from "../../context/AuthContext";
import toast from "react-hot-toast";

export default function MembersPanel({ isOpen, onClose, room }) {
  const { onlineUsers } = useSocket();
  const { user: me } = useAuth();

  if (!isOpen) return null;

  // Supabase-normalised: members is flat array of { _id, username, avatar, onlineStatus, lastSeen }
  const members = room?.members ?? [];

  const sorted = [...members].sort((a, b) => {
    const aOnline = onlineUsers[a._id] ?? a.onlineStatus ?? false;
    const bOnline = onlineUsers[b._id] ?? b.onlineStatus ?? false;
    if (aOnline && !bOnline) return -1;
    if (!aOnline && bOnline) return 1;
    return (a.username ?? "").localeCompare(b.username ?? "");
  });

  const onlineCount = sorted.filter((m) => onlineUsers[m._id] ?? m.onlineStatus).length;

  const copyInviteCode = () => {
    if (!room?.inviteCode) return;
    navigator.clipboard.writeText(room.inviteCode);
    toast.success("Invite code copied!");
  };

  const copyInviteLink = () => {
    if (!room?.inviteCode) return;
    const link = `${window.location.origin}/join/${room.inviteCode}`;
    navigator.clipboard.writeText(link);
    toast.success("Invite link copied!");
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-end" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
      <aside
        className="relative w-72 h-full bg-surface-800 border-l border-surface-600 flex flex-col animate-slide-in-right shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-surface-600">
          <div>
            <h3 className="font-semibold text-gray-100">Members</h3>
            <p className="text-xs text-gray-500 mt-0.5">
              {onlineCount} online · {members.length} total
            </p>
          </div>
          <button onClick={onClose} className="btn-ghost p-1.5">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Invite section — show for private rooms OR if room has invite code */}
        {room?.isPrivate && room?.inviteCode && (
          <div className="mx-4 mt-4 p-3 bg-surface-700 rounded-xl border border-surface-500 space-y-2">
            <p className="text-[11px] text-gray-500 uppercase tracking-wider">Invite</p>

            {/* Invite code */}
            <div className="flex items-center gap-2">
              <code className="flex-1 font-mono text-sm text-accent tracking-widest">
                {room.inviteCode}
              </code>
              <button onClick={copyInviteCode} className="btn-ghost p-1.5 text-xs" title="Copy code">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
              </button>
            </div>

            {/* Copy full invite link */}
            <button
              onClick={copyInviteLink}
              className="w-full text-left text-xs text-brand-teal hover:text-teal-300 flex items-center gap-1.5 transition-colors"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
              </svg>
              Copy invite link
            </button>
          </div>
        )}

        {/* Member list */}
        <div className="flex-1 overflow-y-auto py-3 px-2">
          {sorted.map((u) => {
            if (!u?._id) return null;
            const isOnline = onlineUsers[u._id] ?? u.onlineStatus ?? false;
            const isMe = u._id === me?._id;
            return (
              <div
                key={u._id}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-surface-700 transition-colors"
              >
                <Avatar user={{ ...u, isOnline }} size="sm" showStatus />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-medium text-gray-200 truncate">
                      {u.username}{isMe ? " (you)" : ""}
                    </span>
                    {u.role === "admin" && (
                      <span className="badge badge-accent text-[10px]">admin</span>
                    )}
                  </div>
                  <p className="text-[11px] text-gray-500 truncate">
                    {isOnline ? (
                      <span className="text-brand-teal">● Online</span>
                    ) : (
                      `Last seen ${formatLastSeen(u.lastSeen)}`
                    )}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </aside>
    </div>
  );
}
