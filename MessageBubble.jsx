// Practical 2: User Testing feedback applied — clear, accessible message display

import { useState, useRef } from "react";
import { useAuth } from "../../context/AuthContext";
import Avatar from "../UI/Avatar";
import { formatMessageTime } from "../../utils/format";

const QUICK_REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🔥"];

export default function MessageBubble({ message, onEdit, onDelete, onReact, onReply, showAvatar = true }) {
  const { user } = useAuth();
  const [showActions, setShowActions] = useState(false);
  const [showReactions, setShowReactions] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editContent, setEditContent] = useState(message.content);
  const editRef = useRef(null);

  const isMine = message.sender?._id === user?._id || message.sender === user?._id;
  const isSystem = message.type === "system";
  const isDeleted = message.isDeleted;

  const handleEditSubmit = (e) => {
    e.preventDefault();
    if (editContent.trim() && editContent !== message.content) {
      onEdit(message._id, editContent.trim());
    }
    setEditing(false);
  };

  const handleEditKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleEditSubmit(e); }
    if (e.key === "Escape") setEditing(false);
  };

  // System message
  if (isSystem) {
    return (
      <div className="flex justify-center my-2">
        <span className="text-xs text-gray-500 bg-surface-700 px-3 py-1 rounded-full">
          {message.content}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`group flex gap-3 px-4 py-1 hover:bg-surface-800/40 transition-colors ${isMine ? "flex-row-reverse" : ""}`}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => { setShowActions(false); setShowReactions(false); }}
    >
      {/* Avatar */}
      <div className="flex-shrink-0 self-end mb-1">
        {showAvatar ? (
          <Avatar user={message.sender} size="sm" />
        ) : (
          <div className="w-8" />
        )}
      </div>

      <div className={`flex flex-col max-w-[70%] ${isMine ? "items-end" : "items-start"}`}>
        {/* Sender name + time */}
        {showAvatar && (
          <div className={`flex items-center gap-2 mb-1 ${isMine ? "flex-row-reverse" : ""}`}>
            <span className="text-xs font-medium text-gray-300">
              {isMine ? "You" : message.sender?.username}
            </span>
            <span className="text-[11px] text-gray-600">{formatMessageTime(message.createdAt)}</span>
            {message.editedAt && (
              <span className="text-[10px] text-gray-600 italic">(edited)</span>
            )}
          </div>
        )}

        {/* Reply preview */}
        {message.replyTo && (
          <div className={`mb-1 px-3 py-1.5 rounded-xl border-l-2 border-accent bg-surface-700 max-w-full ${isMine ? "border-r-2 border-l-0" : ""}`}>
            <p className="text-xs text-accent font-medium truncate">
              {message.replyTo.sender?.username || "Unknown"}
            </p>
            <p className="text-xs text-gray-400 truncate">{message.replyTo.content}</p>
          </div>
        )}

        {/* Message bubble */}
        <div className="relative">
          {editing ? (
            <form onSubmit={handleEditSubmit}>
              <textarea
                ref={editRef}
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                onKeyDown={handleEditKey}
                className="input-field text-sm resize-none min-w-[200px]"
                rows={2}
                autoFocus
              />
              <div className="flex gap-2 mt-1 justify-end">
                <button type="button" onClick={() => setEditing(false)} className="btn-ghost text-xs py-1 px-2">Cancel</button>
                <button type="submit" className="btn-primary text-xs py-1 px-3">Save</button>
              </div>
            </form>
          ) : (
            <div
              className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed break-words whitespace-pre-wrap ${
                isDeleted
                  ? "bg-surface-700 text-gray-500 italic"
                  : isMine
                  ? "bg-accent text-white rounded-br-sm"
                  : "bg-surface-700 text-gray-100 rounded-bl-sm"
              }`}
            >
              {message.content}
            </div>
          )}

          {/* Reactions display */}
          {message.reactions?.length > 0 && !isDeleted && (
            <div className={`flex flex-wrap gap-1 mt-1 ${isMine ? "justify-end" : ""}`}>
              {message.reactions.map((r) => (
                <button
                  key={r.emoji}
                  onClick={() => onReact(message._id, r.emoji)}
                  className="flex items-center gap-1 bg-surface-700 hover:bg-surface-600 border border-surface-500 rounded-full px-2 py-0.5 text-xs transition-colors"
                >
                  <span>{r.emoji}</span>
                  <span className="text-gray-400">{r.users.length}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Time (no avatar rows) */}
        {!showAvatar && (
          <span className="text-[10px] text-gray-600 mt-0.5 px-1">{formatMessageTime(message.createdAt)}</span>
        )}
      </div>

      {/* Action buttons */}
      {!isDeleted && !editing && (
        <div className={`flex items-center gap-1 self-center transition-opacity ${showActions ? "opacity-100" : "opacity-0"} ${isMine ? "flex-row-reverse" : ""}`}>
          {/* Quick react */}
          <div className="relative">
            <button
              onClick={() => setShowReactions((v) => !v)}
              className="btn-ghost p-1.5 rounded-lg text-gray-500"
              title="React"
            >
              <span className="text-base">😊</span>
            </button>
            {showReactions && (
              <div className={`absolute bottom-full mb-2 ${isMine ? "right-0" : "left-0"} flex gap-1 bg-surface-700 border border-surface-500 rounded-xl p-1.5 shadow-xl z-20 animate-slide-up`}>
                {QUICK_REACTIONS.map((emoji) => (
                  <button
                    key={emoji}
                    onClick={() => { onReact(message._id, emoji); setShowReactions(false); }}
                    className="text-xl hover:scale-125 transition-transform p-0.5"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Reply */}
          <button onClick={() => onReply(message)} className="btn-ghost p-1.5 text-gray-500" title="Reply">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
            </svg>
          </button>

          {/* Edit & Delete (own messages only) */}
          {isMine && (
            <>
              <button onClick={() => setEditing(true)} className="btn-ghost p-1.5 text-gray-500" title="Edit">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
              </button>
              <button onClick={() => onDelete(message._id)} className="btn-ghost p-1.5 text-red-500/70 hover:text-red-400" title="Delete">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
