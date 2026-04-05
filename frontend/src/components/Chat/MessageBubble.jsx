import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { formatMessageTime, getInitials, getAvatarColor } from "../../utils/format";
import { useAuth } from "../../context/AuthContext";

export default function MessageBubble({ message, showAvatar, onEdit, onDelete, onReact, onReply, onSelect }) {
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const longPressTimerRef = useRef(null);

  // Sentiment badge config
  const SENTIMENT_CONFIG = {
    positive: { dot: "bg-green-400",  title: "Positive message"  },
    toxic:    { dot: "bg-red-400",    title: "Flagged as toxic"  },
    neutral:  { dot: null,            title: ""                  },
  };
  const sentCfg = SENTIMENT_CONFIG[message?.sentiment] || SENTIMENT_CONFIG.neutral;

  const isCallSystem =
    message?.messageType === "call" ||
    (typeof message?.content === "string" && /^(📞|📹|📵|📴)\s/.test(message.content));

  if (isCallSystem) {
    return (
      <div className="px-4 sm:px-6 py-2 flex justify-center">
        <div className="px-3 py-1.5 rounded-full bg-surface-800 border border-surface-600 text-[11px] text-gray-400">
          {message?.content || "Call"}
        </div>
      </div>
    );
  }

  const isMine = useMemo(() => {
    const myId = user?._id;
    const senderId = message?.sender?._id;
    if (myId && senderId) return myId === senderId;
    return user?.username && message?.sender?.username ? user.username === message.sender.username : false;
  }, [user?._id, user?.username, message?.sender?._id, message?.sender?.username]);

  const senderUsername = message?.sender?.username;
  const shouldShowSender = Boolean(senderUsername) && senderUsername !== "Unknown";
  const senderName = senderUsername || "";
  const timeLabel = message?.createdAt ? formatMessageTime(message.createdAt) : "";
  const gradient = getAvatarColor(senderName || "User");

  const reactions = Array.isArray(message?.reactions) ? message.reactions : [];

  const handleReply = () => {
    onReply?.(message);
    setMenuOpen(false);
  };

  const handleEdit = () => {
    const next = window.prompt("Edit message", message?.content ?? "");
    if (next == null) return;
    onEdit?.(message?._id, next);
    setMenuOpen(false);
  };

  const handleDelete = () => {
    if (!window.confirm("Delete this message?")) return;
    onDelete?.(message?._id);
    setMenuOpen(false);
  };

  const scrollToOriginal = () => {
    const targetId = message?.replyTo?._id;
    if (!targetId) return;
    const el = document.getElementById(targetId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.classList.add("ring-2", "ring-accent", "ring-offset-2", "ring-offset-surface-900", "transition-all", "duration-500", "rounded-2xl");
      setTimeout(() => el.classList.remove("ring-2", "ring-accent", "ring-offset-2", "ring-offset-surface-900"), 2000);
    }
  };

  const quickReacts = ["👍", "❤️", "😂", "🔥"];

  return (
    <div className={`px-4 sm:px-6 py-1.5 flex ${isMine ? "justify-end" : "justify-start"}`}>
      <div className={`flex items-start gap-2.5 min-w-0 max-w-[86%] sm:max-w-[70%] ${isMine ? "flex-row-reverse" : "flex-row"}`}>
        {/* Avatar */}
        <div className="flex-shrink-0">
          {(isMine || showAvatar) ? (
            <div className={`w-8 h-8 rounded-full bg-gradient-to-br ${gradient} flex items-center justify-center text-white text-[11px] font-bold shadow-sm`}>
              {getInitials(senderName || "?")}
            </div>
          ) : (
            <div className="w-8 h-8" />
          )}
        </div>

        {/* Message Content Area */}
        <div className={`min-w-0 flex-1 flex flex-col gap-1 ${isMine ? "items-end" : "items-start"}`}>
          {/* Sender Name (for direct messages if needed, here just if not mine) */}
          {!isMine && showAvatar && shouldShowSender && (
            <span className="text-[10px] text-gray-500 ml-1 mb-0.5">{senderUsername}</span>
          )}

          <div
            className={`group relative rounded-2xl px-4 py-2.5 shadow-lg transition-all duration-300 transform hover:scale-[1.01] ${
              isMine 
                ? "bg-accent/10 border border-accent/20 backdrop-blur-md rounded-tr-none" 
                : "bg-surface-800/80 border border-white/5 backdrop-blur-md rounded-tl-none"
            }`}
            onClick={() => onSelect?.(message)}
            onDoubleClick={handleReply}
            onTouchStart={() => {
              if (message?.isDeleted) return;
              if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
              longPressTimerRef.current = setTimeout(() => {
                handleReply();
              }, 450);
            }}
            onTouchEnd={() => {
              if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
              longPressTimerRef.current = null;
            }}
            onTouchCancel={() => {
              if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
              longPressTimerRef.current = null;
            }}
            onMouseLeave={() => setMenuOpen(false)}
          >
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                {/* Image */}
                {message?.messageType === "image" && message?.fileUrl && !message?.isDeleted && (
                  <a href={message.fileUrl} target="_blank" rel="noopener noreferrer" className="block mb-1">
                    <img src={message.fileUrl} alt="Shared image" className="max-w-full rounded-xl max-h-64 object-cover border border-surface-500 hover:opacity-90 transition-opacity" />
                  </a>
                )}

                {/* File */}
                {message?.messageType === "file" && message?.fileUrl && !message?.isDeleted && (
                  <a
                    href={message.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 mb-1 px-3 py-2 bg-surface-600 border border-surface-500 rounded-xl hover:bg-surface-500 transition-colors"
                  >
                    <div className="w-9 h-9 rounded-xl bg-surface-700 border border-surface-500 flex items-center justify-center flex-shrink-0">
                      <svg className="w-4.5 h-4.5 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                      </svg>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-gray-100 truncate">{message.content || "Attachment"}</p>
                      <p className="text-[11px] text-gray-500">Click to download</p>
                    </div>
                    <svg className="w-4 h-4 flex-shrink-0 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                  </a>
                )}

                {/* Reply */}
                {message?.replyTo?._id && message?.replyTo?.content && !message?.isDeleted && (
                  <div 
                    onClick={scrollToOriginal}
                    className="mb-2 px-3 py-1.5 bg-surface-800/50 border-l-2 border-accent/50 rounded-lg cursor-pointer hover:bg-surface-800 transition-colors group/reply"
                  >
                    {message.replyTo.sender?.username && message.replyTo.sender.username !== "Unknown" && (
                      <p className="text-[10px] text-accent font-medium group-hover/reply:underline">{message.replyTo.sender.username}</p>
                    )}
                    <p className="text-[10px] text-gray-400 truncate leading-relaxed">{message.replyTo.content}</p>
                  </div>
                )}

                {/* Primary Text */}
                {message?.isDeleted ? (
                  <p className="text-sm text-gray-500 italic">This message was deleted</p>
                ) : message?.messageType === "file" || message?.messageType === "image" ? (
                  null
                ) : message?.content?.includes("/join/") ? (
                  <div className="flex flex-col gap-3">
                    <p className="text-sm leading-relaxed">{message.content.split("/join/")[0]}</p>
                    <Link 
                      to={`/join/${message.content.split("/join/")[1]?.split(" ")[0] || ""}`}
                      className="group/btn relative overflow-hidden flex items-center justify-between gap-4 px-5 py-3.5 bg-gradient-to-br from-indigo-500 via-accent to-purple-600 text-white rounded-2xl shadow-xl shadow-accent/20 hover:shadow-accent/40 active:scale-95 transition-all w-full text-left"
                    >
                      <div className="relative z-10">
                        <p className="text-[10px] font-bold uppercase tracking-widest text-white/70 mb-0.5">Exclusive Invitation</p>
                        <p className="text-sm font-bold">Access Private Room</p>
                      </div>
                      <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center transition-transform group-hover/btn:translate-x-1 relative z-10">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                        </svg>
                      </div>
                      {/* Animated background element */}
                      <div className="absolute inset-0 bg-white/10 translate-y-full group-hover:translate-y-0 transition-transform duration-500" />
                    </Link>
                  </div>
                ) : (
                  <p className="text-[13px] sm:text-sm leading-relaxed tracking-tight">{message?.content}</p>
                )}
              </div>

              {/* Action Menu Trigger */}
              {!message?.isDeleted && (
                <button
                  type="button"
                  onClick={() => setMenuOpen((v) => !v)}
                  className="absolute top-2 right-2 hidden group-hover:block text-gray-500 hover:text-gray-300 transition-colors"
                  aria-label="Actions"
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 7a2 2 0 110-4 2 2 0 010 4zm0 7a2 2 0 110-4 2 2 0 010 4zm0 7a2 2 0 110-4 2 2 0 010 4z" />
                  </svg>
                </button>
              )}
            </div>

            {/* Menu Popover */}
            {menuOpen && (
              <div className={`absolute z-20 mt-2 ${isMine ? "right-0" : "left-0"} w-40 rounded-xl border border-surface-500 bg-surface-800 shadow-xl overflow-hidden animate-slide-up`}>
                <button onClick={handleReply} className="w-full text-left px-3 py-2 text-xs text-gray-200 hover:bg-surface-700">Reply</button>
                {isMine && !message?.isDeleted && (
                  <button onClick={handleEdit} className="w-full text-left px-3 py-2 text-xs text-gray-200 hover:bg-surface-700">Edit</button>
                )}
                {isMine && (
                  <button onClick={handleDelete} className="w-full text-left px-3 py-2 text-xs text-red-300 hover:bg-surface-700">Delete</button>
                )}
                {!message?.isDeleted && (
                  <div className="px-3 py-2 border-t border-surface-600 flex gap-2">
                    {quickReacts.map((e) => (
                      <button key={e} onClick={() => { onReact?.(message?._id, e); setMenuOpen(false); }} className="hover:scale-110 transition-transform">{e}</button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Timestamp and Stats */}
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-[10px] text-gray-600">{timeLabel}</span>
            {message?.edited && !message?.isDeleted && <span className="text-[9px] text-gray-500">· edited</span>}
            {/* Sentiment indicator */}
            {sentCfg.dot && (
              <span
                className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${sentCfg.dot}`}
                title={sentCfg.title}
              />
            )}
            {message?.isFlagged && (
              <span className="text-[9px] text-red-400" title="Flagged for review">⚠️</span>
            )}
            {/* AI Explain shortcut */}
            <button
              onClick={() => onSelect?.(message)}
              className="text-[9px] text-gray-600 hover:text-accent transition-colors ml-1 opacity-0 group-hover:opacity-100"
              title="Use for AI analysis"
            >
              ✨
            </button>
          </div>

          {/* Reactions */}
          {!message?.isDeleted && reactions.length > 0 && (
            <div className="mt-1 flex flex-wrap gap-1">
              {reactions.map((r, idx) => (
                <button
                  key={`${r.emoji}-${idx}`}
                  onClick={() => onReact?.(message?._id, r.emoji)}
                  className="px-1.5 py-0.5 rounded-full bg-surface-700 border border-surface-600 text-[10px] text-gray-300 hover:border-accent/40 transition-colors"
                >
                  {r.emoji} {r.count}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
