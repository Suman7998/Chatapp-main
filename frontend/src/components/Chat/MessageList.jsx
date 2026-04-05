import { useEffect, useRef, useCallback } from "react";
import MessageBubble from "./MessageBubble";
import TypingIndicator from "./TypingIndicator";
import { groupMessagesByDate } from "../../utils/format";

export default function MessageList({ messages, loading, hasMore, onLoadMore, typingUsers, onEdit, onDelete, onReact, onReply, onSelectMsg }) {
  const bottomRef = useRef(null);
  const topRef = useRef(null);
  const containerRef = useRef(null);
  const isFirstLoad = useRef(true);
  const prevScrollHeight = useRef(0);

  // Scroll to bottom on new message
  useEffect(() => {
    if (!messages.length) return;
    if (isFirstLoad.current) {
      bottomRef.current?.scrollIntoView({ behavior: "instant" });
      isFirstLoad.current = false;
    } else {
      const el = containerRef.current;
      if (!el) return;
      const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
      if (distFromBottom < 150) {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
      }
    }
  }, [messages]);

  // Keep typing indicator visible when user is already near bottom
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    if (!typingUsers || typingUsers.length === 0) return;
    const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (distFromBottom < 150) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [typingUsers]);

  // Preserve scroll position on load-more
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    if (prevScrollHeight.current) {
      el.scrollTop = el.scrollHeight - prevScrollHeight.current;
      prevScrollHeight.current = 0;
    }
  });

  const handleScroll = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    if (el.scrollTop < 80 && !loading && hasMore) {
      prevScrollHeight.current = el.scrollHeight;
      onLoadMore();
    }
  }, [loading, hasMore, onLoadMore]);

  const grouped = groupMessagesByDate(messages);

  // Determine if avatar should show (consecutive messages from same sender within 5 min)
  const shouldShowAvatar = (i, items) => {
    if (i === items.length - 1) return true;
    const curr = items[i];
    const next = items[i + 1];
    if (curr.msgType === "date" || next.msgType === "date") return true;
    const currSenderId = curr.sender?._id ?? curr.sender;
    const nextSenderId = next.sender?._id ?? next.sender;
    if (currSenderId !== nextSenderId) return true;
    const timeDiff = new Date(next.createdAt) - new Date(curr.createdAt);
    return timeDiff > 5 * 60 * 1000;
  };


  return (
    <div
      ref={containerRef}
      onScroll={handleScroll}
      className="flex-1 overflow-y-auto py-4 flex flex-col"
    >
      {/* Load more spinner */}
      {loading && (
        <div className="flex justify-center py-4">
          <div className="w-5 h-5 rounded-full border-2 border-accent border-t-transparent animate-spin" />
        </div>
      )}

      {/* Messages */}
      {grouped.map((item, i) =>
        item.msgType === "date" ? (
          <div key={item.key} className="flex items-center gap-3 px-6 my-3">
            <div className="flex-1 h-px bg-surface-600" />
            <span className="text-xs text-gray-500 font-medium">{item.date}</span>
            <div className="flex-1 h-px bg-surface-600" />
          </div>
        ) : (
          <div key={item._id} id={item._id} className="msg-enter">
            <MessageBubble
              message={item}
              showAvatar={shouldShowAvatar(i, grouped)}
              onEdit={onEdit}
              onDelete={onDelete}
              onReact={onReact}
              onReply={onReply}
              onSelect={onSelectMsg}
            />
          </div>
        )
      )}

      {/* Empty state */}
      {!loading && messages.length === 0 && (
        <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
          <div className="w-16 h-16 rounded-2xl bg-surface-700 flex items-center justify-center mb-4">
            <svg className="w-7 h-7 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          </div>
          <p className="text-gray-400 font-medium">No messages yet</p>
          <p className="text-gray-600 text-sm mt-1">Be the first to say something!</p>
        </div>
      )}

      {/* Typing indicator */}
      <TypingIndicator users={typingUsers} />

      {/* Scroll anchor */}
      <div ref={bottomRef} />
    </div>
  );
}
