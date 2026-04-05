import { useCallback, useEffect, useState } from "react";
import api from "../utils/api";
import toast from "react-hot-toast";

export const useFriends = (userId, enabled = true) => {
  const [loading, setLoading] = useState(false);
  const [relationship, setRelationship] = useState({ status: "none" });

  const fetchRelationship = useCallback(async () => {
    if (!enabled || !userId) return;
    setLoading(true);
    try {
      const { data } = await api.get(`/friends/relationship/${userId}`);
      setRelationship(data);
    } catch (err) {
      toast.error(err.response?.data?.error ?? "Failed to load relationship");
    } finally {
      setLoading(false);
    }
  }, [enabled, userId]);

  useEffect(() => {
    fetchRelationship();
  }, [fetchRelationship]);

  const sendRequest = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const { data } = await api.post("/friends/request", { receiverId: userId });
      setRelationship({ status: "outgoing_pending", requestId: data.requestId });
      toast.success("Friend request sent");
    } catch (err) {
      toast.error(err.response?.data?.error ?? "Failed to send request");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  const acceptRequest = useCallback(async () => {
    const requestId = relationship?.requestId;
    if (!requestId) return;
    setLoading(true);
    try {
      await api.post("/friends/accept", { requestId });
      setRelationship({ status: "friends" });
      toast.success("Friend request accepted");
    } catch (err) {
      toast.error(err.response?.data?.error ?? "Failed to accept request");
    } finally {
      setLoading(false);
    }
  }, [relationship?.requestId]);

  const rejectRequest = useCallback(async () => {
    const requestId = relationship?.requestId;
    if (!requestId) return;
    setLoading(true);
    try {
      await api.post("/friends/reject", { requestId });
      setRelationship({ status: "none" });
      toast.success("Friend request rejected");
    } catch (err) {
      toast.error(err.response?.data?.error ?? "Failed to reject request");
    } finally {
      setLoading(false);
    }
  }, [relationship?.requestId]);

  const cancelRequest = useCallback(async () => {
    const requestId = relationship?.requestId;
    if (!requestId) return;
    setLoading(true);
    try {
      await api.post("/friends/cancel", { requestId });
      setRelationship({ status: "none" });
      toast.success("Friend request cancelled");
    } catch (err) {
      toast.error(err.response?.data?.error ?? "Failed to cancel request");
    } finally {
      setLoading(false);
    }
  }, [relationship?.requestId]);

  return {
    loading,
    relationship,
    refetch: fetchRelationship,
    sendRequest,
    acceptRequest,
    rejectRequest,
    cancelRequest,
  };
};
