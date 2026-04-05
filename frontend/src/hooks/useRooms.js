import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useCallback } from "react";
import { useSocket } from "../context/SocketContext";
import { useAuth } from "../context/AuthContext";
import api from "../utils/api";
import toast from "react-hot-toast";

export const useRooms = (roomId) => {
  const { socket }    = useSocket();
  const { user }      = useAuth();
  const queryClient   = useQueryClient();

  // ── Fetch my rooms ──────────────────────────────────────────────────────────
  const { data: roomsData, isLoading: loading } = useQuery({
    queryKey: ["rooms", "my"],
    queryFn: async () => {
      const { data } = await api.get("/rooms/my");
      return data.rooms || [];
    },
  });

  const myRooms = roomsData || [];

  // ── Invalidate rooms cache ──────────────────────────────────────────────────
  const fetchMyRooms = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["rooms", "my"] });
  }, [queryClient]);

  // ── Socket: update last-activity and unread status on new message ──────────
  useEffect(() => {
    if (!socket || !user?._id) return;
    const onNewMessage = ({ message }) => {
      if (!message?.roomId) return;
      queryClient.setQueryData(["rooms", "my"], (old) => {
        if (!old) return old;
        return [...old]
          .map((r) =>
            r._id === message.roomId
              ? { 
                  ...r, 
                  _lastActivity: message.createdAt, 
                  // Mark as unread only if message was received while not actively in that room
                  hasUnread: r._id !== roomId && message.sender?._id !== user._id 
                }
              : r
          )
          .sort((a, b) => {
            const ta = a._lastActivity || a.updatedAt || 0;
            const tb = b._lastActivity || b.updatedAt || 0;
            return new Date(tb) - new Date(ta);
          });
      });
    };
    socket.on("message:new", onNewMessage);
    return () => socket.off("message:new", onNewMessage);
  }, [socket, queryClient, user?._id, roomId]);

  // ── Clear unread status when roomId becomes active ──────────────────────────
  useEffect(() => {
    if (!roomId) return;
    queryClient.setQueryData(["rooms", "my"], (old) => {
      if (!old) return old;
      return old.map(r => r._id === roomId ? { ...r, hasUnread: false } : r);
    });
  }, [roomId, queryClient]);

  // ── Socket: room invitations ───────────────────────────────────────────────
  useEffect(() => {
    if (!socket) return;
    const onInvited = ({ room }) => {
      if (room?.name) toast.success(`Invited to "${room.name}"`);
      fetchMyRooms();
    };
    socket.on("room:invited", onInvited);
    return () => socket.off("room:invited", onInvited);
  }, [socket, fetchMyRooms]);

  // ── Create room ─────────────────────────────────────────────────────────────
  const createRoomMutation = useMutation({
    mutationFn: async ({ name, description, type, inviteUsernames }) => {
      const { data } = await api.post("/rooms", {
        name,
        description,
        isPrivate: type === "private",
        type,
        inviteUsernames,
      });
      return data.room;
    },
    onSuccess: (room) => {
      queryClient.setQueryData(["rooms", "my"], (old) => [room, ...(old || [])]);
    },
    onError: (err) => {
      toast.error(err.response?.data?.error ?? "Failed to create room");
    },
  });

  // ── Join room ───────────────────────────────────────────────────────────────
  const joinRoomMutation = useMutation({
    mutationFn: async ({ roomId, inviteCode }) => {
      const body = inviteCode ? { inviteCode } : {};
      const { data } = await api.post(`/rooms/${roomId}/join`, body);
      return data.room;
    },
    onSuccess: (room) => {
      queryClient.setQueryData(["rooms", "my"], (old) => {
        const existing = (old || []).find((r) => r._id === room._id);
        if (existing) return old;
        return [room, ...(old || [])];
      });
    },
    onError: (err) => {
      toast.error(err.response?.data?.error ?? "Failed to join room");
    },
  });

  // ── Leave room ──────────────────────────────────────────────────────────────
  const leaveRoomMutation = useMutation({
    mutationFn: async (roomId) => {
      await api.post(`/rooms/${roomId}/leave`);
      return roomId;
    },
    onSuccess: (roomId) => {
      queryClient.setQueryData(["rooms", "my"], (old) =>
        (old || []).filter((r) => r._id !== roomId)
      );
    },
    onError: () => toast.error("Failed to leave room"),
  });

  // ── Public helpers matching ChatPage call signatures ───────────────────────
  // onCreate(name, description, type) → returns room
  const createRoom = useCallback(
    (name, description, type, inviteUsernames) =>
      createRoomMutation.mutateAsync({ name, description, type, inviteUsernames }),
    [createRoomMutation]
  );

  // onJoin(roomId, inviteCode, roomObj) → returns room
  // When roomObj is provided (from ExploreRoomsModal) we just add it to cache
  const joinRoom = useCallback(
    async (roomId, inviteCode, roomObj) => {
      if (roomObj) {
        // ExploreRoomsModal already called the API — just update cache
        queryClient.setQueryData(["rooms", "my"], (old) => {
          const exists = (old || []).find((r) => r._id === roomObj._id);
          if (exists) return old;
          return [roomObj, ...(old || [])];
        });
        return roomObj;
      }
      return joinRoomMutation.mutateAsync({ roomId, inviteCode });
    },
    [joinRoomMutation, queryClient]
  );

  const leaveRoom = useCallback(
    (roomId) => leaveRoomMutation.mutateAsync(roomId),
    [leaveRoomMutation]
  );

  return {
    myRooms,
    loading,
    fetchMyRooms,
    createRoom,
    joinRoom,
    leaveRoom,
  };
};
