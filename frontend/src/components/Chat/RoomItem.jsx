import { useAuth } from "../../context/AuthContext";
import { useSocket } from "../../context/SocketContext";
import { truncate, formatRoomActivity, getInitials, getAvatarColor } from "../../utils/format";

export default function RoomItem({ room, isActive, onClick }) {
  const { user } = useAuth();

  // ── DM rooms: show the OTHER person's username ────────────────────────────
  const isDM = room.isGroup === false;
  let displayName = room.name;

  if (isDM || !displayName) {
    // Find the other member (not the current user)
    const otherMember = (room.members || []).find((m) => m._id !== user?._id);
    displayName = otherMember?.username || "Direct Message";
  }

  const gradient = getAvatarColor(displayName);
  const lastMsg  = room.lastMessage;

  const preview = lastMsg
    ? lastMsg.isDeleted
      ? "Message deleted"
      : `${lastMsg.sender?.username ?? ""}: ${truncate(lastMsg.content, 40)}`
    : room.description
    ? truncate(room.description, 45)
    : isDM ? "Click to chat" : "No messages yet";

  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-150 text-left group ${
        isActive
          ? "bg-accent/15 border border-accent/30"
          : "hover:bg-surface-700 border border-transparent"
      }`}
    >
      {/* Room avatar */}
      <div className={`w-10 h-10 rounded-xl flex-shrink-0 flex items-center justify-center bg-gradient-to-br ${gradient} text-white text-sm font-bold no-select shadow-sm relative`}>
        {getInitials(displayName)}
        {/* DM: show online status dot */}
        {isDM && (() => {
          const other = (room.members || []).find((m) => m._id !== user?._id);
          return other ? (
            <span className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-surface-800 ${other.isOnline ? "bg-brand-teal" : "bg-gray-600"}`} />
          ) : null;
        })()}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className={`text-sm font-medium truncate ${isActive ? "text-white" : "text-gray-200"}`}>
            {isDM ? (
              <span className="flex items-center gap-1.5">
                <span className="text-xs text-brand-teal">💬</span>
                {displayName}
              </span>
            ) : displayName}
          </span>
          <span className="text-[11px] text-gray-600 flex-shrink-0">
            {formatRoomActivity(room.lastActivity || room.createdAt)}
          </span>
        </div>
        <p className="text-xs text-gray-500 truncate mt-0.5">{preview}</p>
      </div>

      {/* Unread indicator */}
      {!isActive && room.hasUnread && (
        <div className="w-2.5 h-2.5 rounded-full bg-brand-amber shadow-lg shadow-brand-amber/40 animate-pulse flex-shrink-0" />
      )}

      {/* Private group lock icon */}
      {room.isPrivate && room.isGroup !== false && (
        <svg className="w-3.5 h-3.5 text-gray-600 flex-shrink-0" fill="currentColor" viewBox="0 0 24 24">
          <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/>
        </svg>
      )}
    </button>
  );
}
