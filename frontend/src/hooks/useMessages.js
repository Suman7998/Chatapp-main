import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, useCallback, useRef } from "react";
import { useSocket } from "../context/SocketContext";
import { useAuth } from "../context/AuthContext";
import api from "../utils/api";

export const useMessages = (roomId) => {
  const { socket } = useSocket();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [typingUsers, setTypingUsers] = useState([]);
  const typingTimerRef = useRef(null);
  const isTypingRef = useRef(false);

  // ── Fetch messages (infinite scroll) ─────────────────────────────────────
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isLoading: loading,
  } = useInfiniteQuery({
    queryKey: ["messages", roomId],
    queryFn: async ({ pageParam = null }) => {
      if (!roomId) return { messages: [], hasMore: false };
      const params = pageParam ? { before: pageParam } : {};
      const { data } = await api.get(`/messages/${roomId}`, { params });
      return data; // { messages, hasMore }
    },
    getNextPageParam: (lastPage) => {
      if (!lastPage.hasMore || !lastPage.messages?.length) return undefined;
      return lastPage.messages[0].createdAt; // oldest message timestamp
    },
    enabled: !!roomId,
  });

  // Flat list of messages in chronological order (old → new)
  const messages = data?.pages.flatMap((p) => p.messages) ?? [];

  // ── Socket listeners ──────────────────────────────────────────────────────
  useEffect(() => {
    if (!socket || !roomId) return;

    socket.emit("room:join", { roomId });

    // New incoming message — append to last page in cache
    const onNewMessage = ({ message }) => {
      if (!message?._id) return;
      queryClient.setQueryData(["messages", roomId], (old) => {
        if (!old?.pages) {
          // No cache yet — create initial structure
          return { pages: [{ messages: [message], hasMore: false }], pageParams: [null] };
        }
        // Skip duplicate
        const allIds = old.pages.flatMap((p) => p.messages.map((m) => m._id));
        if (allIds.includes(message._id)) return old;

        const pages = [...old.pages];
        const lastPage = { ...pages[pages.length - 1] };
        lastPage.messages = [...lastPage.messages, message];
        pages[pages.length - 1] = lastPage;
        return { ...old, pages };
      });
    };

    // Edited message — update in all pages
    const onEdited = ({ message }) => {
      queryClient.setQueryData(["messages", roomId], (old) => {
        if (!old?.pages) return old;
        return {
          ...old,
          pages: old.pages.map((page) => ({
            ...page,
            messages: page.messages.map((m) => (m._id === message._id ? message : m)),
          })),
        };
      });
    };

    // Deleted message — soft delete in cache
    const onDeleted = ({ messageId }) => {
      queryClient.setQueryData(["messages", roomId], (old) => {
        if (!old?.pages) return old;
        return {
          ...old,
          pages: old.pages.map((page) => ({
            ...page,
            messages: page.messages.map((m) =>
              m._id === messageId
                ? { ...m, deleted: true, isDeleted: true, content: "This message was deleted" }
                : m
            ),
          })),
        };
      });
    };

    // Reactions updated
    const onReacted = ({ messageId, reactions }) => {
      queryClient.setQueryData(["messages", roomId], (old) => {
        if (!old?.pages) return old;
        return {
          ...old,
          pages: old.pages.map((page) => ({
            ...page,
            messages: page.messages.map((m) =>
              m._id === messageId ? { ...m, reactions } : m
            ),
          })),
        };
      });
    };

    // Typing updates — exclude self
    const onTyping = ({ users }) => {
      const myUsername = user?.username;
      setTypingUsers(
        Array.isArray(users) ? users.filter((u) => u !== myUsername) : []
      );
    };

    socket.on("message:new",     onNewMessage);
    socket.on("message:edited",  onEdited);
    socket.on("message:deleted", onDeleted);
    socket.on("message:reacted", onReacted);
    socket.on("typing:update",   onTyping);

    return () => {
      socket.off("message:new",     onNewMessage);
      socket.off("message:edited",  onEdited);
      socket.off("message:deleted", onDeleted);
      socket.off("message:reacted", onReacted);
      socket.off("typing:update",   onTyping);
      socket.emit("room:leave", { roomId });
      // Clear typing when leaving room
      setTypingUsers([]);
      clearTimeout(typingTimerRef.current);
      isTypingRef.current = false;
    };
  }, [socket, roomId, user?.username, queryClient]);

  // ── Actions ───────────────────────────────────────────────────────────────
  const sendMessage = useCallback(
    (content, replyTo = null, fileUrl = null, messageType = "text") => {
      if (!socket || !roomId) return;
      if (!content?.trim() && !fileUrl) return;
      const replyToId =
        replyTo && typeof replyTo === "object"
          ? (replyTo._id ?? replyTo.id ?? null)
          : replyTo;
      socket.emit("message:send", {
        roomId,
        content: content?.trim() || "",
        replyTo: replyToId,
        fileUrl,
        messageType: fileUrl ? messageType : "text",
      });
    },
    [socket, roomId]
  );

  const startTyping = useCallback(() => {
    if (!socket || isTypingRef.current) return;
    isTypingRef.current = true;
    socket.emit("typing:start", { roomId });
  }, [socket, roomId]);

  const stopTyping = useCallback(() => {
    if (!socket || !isTypingRef.current) return;
    isTypingRef.current = false;
    clearTimeout(typingTimerRef.current);
    socket.emit("typing:stop", { roomId });
  }, [socket, roomId]);

  const handleTyping = useCallback(() => {
    startTyping();
    clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(stopTyping, 2500);
  }, [startTyping, stopTyping]);

  const editMessage = useCallback(
    (messageId, content) => socket?.emit("message:edit", { messageId, content }),
    [socket]
  );

  const deleteMessage = useCallback(
    (messageId) => socket?.emit("message:delete", { messageId }),
    [socket]
  );

  const reactToMessage = useCallback(
    (messageId, emoji) => socket?.emit("message:react", { messageId, emoji }),
    [socket]
  );

  const loadMore = useCallback(() => {
    if (!loading && hasNextPage) fetchNextPage();
  }, [loading, hasNextPage, fetchNextPage]);

  return {
    messages,
    loading,
    hasMore: !!hasNextPage,
    typingUsers,
    sendMessage,
    handleTyping,
    stopTyping,
    loadMore,
    editMessage,
    deleteMessage,
    reactToMessage,
  };
};
