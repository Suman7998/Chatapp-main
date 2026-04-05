import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import api from "../utils/api";
import toast from "react-hot-toast";

export const useUsers = (search = "") => {
  const queryClient = useQueryClient();

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["users", search],
    queryFn: async () => {
      const params = search.trim() ? { search: search.trim() } : {};
      const { data } = await api.get("/users", { params });
      return data.users || [];
    },
    staleTime: 30_000,
    refetchInterval: 30_000,
  });

  // Start a DM — creates or finds existing DM room, updates sidebar cache
  const startDM = useCallback(async (targetUserId) => {
    try {
      const { data } = await api.post("/rooms/dm", { targetUserId });
      const room = data.room;
      // Instantly inject into sidebar rooms list
      queryClient.setQueryData(["rooms", "my"], (old) => {
        if (!Array.isArray(old)) return [room];
        if (old.find((r) => r._id === room._id)) return old;
        return [room, ...old];
      });
      return room;
    } catch (err) {
      toast.error(err.response?.data?.error ?? "Failed to start chat");
      throw err;
    }
  }, [queryClient]);

  return { users: data || [], loading: isLoading, refetch, startDM };
};
