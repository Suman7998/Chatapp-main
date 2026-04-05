import { useState, useEffect } from "react";
import Modal from "../UI/Modal";
import api from "../../utils/api";
import toast from "react-hot-toast";
import { getInitials, getAvatarColor } from "../../utils/format";

export default function ExploreRoomsModal({ isOpen, onClose, onJoin, onJoined, myRoomIds = [] }) {
  // Accept either prop name for backwards compatibility
  const notifyJoined = onJoin || onJoined;

  const [rooms, setRooms]   = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch]  = useState("");
  const [joining, setJoining] = useState(null);

  const fetchRooms = async (q = "") => {
    setLoading(true);
    try {
      const params = q ? { search: q } : {};
      const { data } = await api.get("/rooms", { params });
      setRooms(data.rooms || []);
    } catch {
      toast.error("Failed to load rooms");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) { setSearch(""); fetchRooms(""); }
  }, [isOpen]);

  const handleSearch = (e) => {
    const q = e.target.value;
    setSearch(q);
    const id = setTimeout(() => fetchRooms(q), 400);
    return () => clearTimeout(id);
  };

  const handleJoin = async (roomId, name) => {
    setJoining(roomId);
    try {
      const { data } = await api.post(`/rooms/${roomId}/join`);
      notifyJoined?.(data.room);
      toast.success(`Joined "${name}"! 🎉`);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.error ?? "Failed to join room");
    } finally {
      setJoining(null);
    }
  };

  if (!isOpen) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Explore Public Rooms" size="lg">
      {/* Search */}
      <input
        type="text"
        value={search}
        onChange={handleSearch}
        placeholder="Search rooms by name…"
        className="input-field mb-4"
        autoFocus
      />

      <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
        {loading ? (
          <div className="flex justify-center py-8">
            <div className="w-6 h-6 rounded-full border-2 border-accent border-t-transparent animate-spin" />
          </div>
        ) : rooms.length === 0 ? (
          <div className="text-center py-8 text-gray-500 text-sm">
            {search ? "No rooms match your search" : "No public rooms yet. Create one!"}
          </div>
        ) : (
          rooms.map((room) => {
            const alreadyIn = (myRoomIds || []).includes(room._id);
            const gradient  = getAvatarColor(room.name || "");
            return (
              <div
                key={room._id}
                className="flex items-center gap-3 px-3 py-3 rounded-xl hover:bg-surface-700 transition-colors"
              >
                <div className={`w-10 h-10 rounded-xl flex-shrink-0 flex items-center justify-center bg-gradient-to-br ${gradient} text-white text-sm font-bold`}>
                  {getInitials(room.name || "R")}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm text-gray-100 truncate">{room.name}</p>
                  <p className="text-xs text-gray-500 truncate">
                    {room.description || "No description"} · {room.members?.length ?? 0} members
                  </p>
                </div>
                <button
                  onClick={() => !alreadyIn && handleJoin(room._id, room.name)}
                  disabled={alreadyIn || joining === room._id}
                  className={`flex-shrink-0 text-xs px-3 py-1.5 rounded-lg font-medium transition-all ${
                    alreadyIn
                      ? "bg-surface-600 text-gray-500 cursor-default"
                      : joining === room._id
                      ? "bg-surface-600 text-gray-400 cursor-wait"
                      : "bg-accent/20 text-accent hover:bg-accent/30 border border-accent/30"
                  }`}
                >
                  {joining === room._id ? "Joining…" : alreadyIn ? "✓ Joined" : "Join"}
                </button>
              </div>
            );
          })
        )}
      </div>
    </Modal>
  );
}
