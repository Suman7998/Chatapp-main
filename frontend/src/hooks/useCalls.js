import { useEffect, useState, useCallback, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import api from "../utils/api";
import toast from "react-hot-toast";

export const useCalls = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [incomingCall, setIncomingCall] = useState(null);
  const [callHistory, setCallHistory]   = useState([]);
  const [missedCount, setMissedCount]   = useState(0);
  const missedTimerRef = useRef(null);

  // ── Fetch missed calls count on mount ─────────────────────────────────────
  useEffect(() => {
    if (!user?._id) return;
    api.get("/calls/missed")
      .then(({ data }) => setMissedCount(data.calls?.length || 0))
      .catch(() => {});
  }, [user?._id]);

  // ── Listen to Socket.io — Real-time signaling ─────────────────────────────
  useEffect(() => {
    if (!socket || !user?._id) return;

    const onIncoming = (call) => {
      // Avoid notifying the person who actually started the call
      if (String(call.callerId) === String(user._id)) return;

      setIncomingCall({
        _id:         call.callId || `socket-${Date.now()}`,
        id:          call.callId,
        callerId:    call.callerId,
        callType:    call.callType,
        roomId:      call.roomId,
        caller:      { username: call.callerName || "Someone" },
        isGroup:     !!call.isGroup
      });

      // Auto-miss after 45 seconds if not answered locally
      clearTimeout(missedTimerRef.current);
      missedTimerRef.current = setTimeout(() => {
        setIncomingCall(curr => {
          if (curr?._id === (call.callId || curr?._id)) {
            setMissedCount(prev => prev + 1);
            toast("📵 Missed call", { icon: '📞' });
            return null;
          }
          return curr;
        });
      }, 45000);
    };

    const onCallEnded = ({ callId }) => {
      setIncomingCall(curr => {
        if (curr?.id === callId || curr?._id === callId) {
          clearTimeout(missedTimerRef.current);
          return null;
        }
        return curr;
      });
    };

    socket.on("call:incoming", onIncoming);
    socket.on("call:ended",    onCallEnded);
    socket.on("call:rejected", onCallEnded);

    return () => {
      socket.off("call:incoming", onIncoming);
      socket.off("call:ended",    onCallEnded);
      socket.off("call:rejected", onCallEnded);
      clearTimeout(missedTimerRef.current);
    };
  }, [socket, user?._id]);

  // ── Actions ───────────────────────────────────────────────────────────────
  const acceptCall = useCallback(async (callId) => {
    clearTimeout(missedTimerRef.current);
    if (callId && !String(callId).startsWith("socket-")) {
      await api.patch(`/calls/${callId}`, { status: "accepted" });
    }
    setIncomingCall(null);
  }, []);

  const rejectCall = useCallback(async (callId) => {
    clearTimeout(missedTimerRef.current);
    if (callId && !String(callId).startsWith("socket-")) {
      await api.patch(`/calls/${callId}`, { status: "rejected" });
      // Also notify via socket if needed, but handled by PATCH usually
      if (socket) socket.emit("call:reject", { callId });
    }
    setIncomingCall(null);
  }, [socket]);

  const initiateCall = useCallback(async (receiverId, callType = "video", roomId = null) => {
    try {
      const { data } = await api.post("/calls", { receiverId, callType, roomId });
      return data.call;
    } catch (err) {
      toast.error(err.response?.data?.error ?? "Failed to start call");
      throw err;
    }
  }, []);

  const fetchHistory = useCallback(async () => {
    try {
      const { data } = await api.get("/calls/history");
      setCallHistory(data.calls || []);
    } catch { /* ignore */ }
  }, []);

  const clearMissedCount = useCallback(() => setMissedCount(0), []);

  return { incomingCall, callHistory, missedCount, acceptCall, rejectCall, initiateCall, fetchHistory, clearMissedCount };
};
