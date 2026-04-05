// Practical 4: React component architecture
// Practical 5: Routing — roomId param
// Practical 6: Dynamic rendering via real-time state

import { useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useRooms } from "../hooks/useRooms";
import { useMessages } from "../hooks/useMessages";
import RoomSidebar from "../components/Chat/RoomSidebar";
import RoomHeader from "../components/Chat/RoomHeader";
import MessageList from "../components/Chat/MessageList";
import MessageInput from "../components/Chat/MessageInput";
import api from "../utils/api";
import toast from "react-hot-toast";

export default function ChatPage() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { myRooms, loading: roomsLoading, createRoom, joinRoom, leaveRoom, fetchMyRooms } = useRooms();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [replyTo, setReplyTo] = useState(null);
  const [activeRoom, setActiveRoom] = useState(null);

  const {
    messages, loading: msgsLoading, hasMore, typingUsers,
    sendMessage, handleTyping, stopTyping, loadMore,
    editMessage, deleteMessage, reactToMessage,
  } = useMessages(roomId);

  // Fetch room details whenever roomId changes
  const loadRoom = useCallback(async (id) => {
    if (!id) { setActiveRoom(null); return; }
    try {
      const { data } = await api.get(`/rooms/${id}`);
      setActiveRoom(data.room);
    } catch (err) {
      toast.error(err.response?.data?.error ?? "Failed to load room");
      navigate("/chat", { replace: true });
    }
  }, [navigate]);

  // Keep activeRoom in sync with URL param
  useState(() => { loadRoom(roomId); }, [roomId]); // eslint-disable-line

  // Use useCallback + useEffect pattern cleanly
  const handleSelectRoom = (id) => {
    setSidebarOpen(false);
    navigate(`/chat/${id}`);
    loadRoom(id);
  };

  const handleSend = (content) => {
    sendMessage(content, replyTo?._id ?? null);
    setReplyTo(null);
  };

  const handleLeave = async () => {
    if (!roomId) return;
    if (!window.confirm(`Leave "${activeRoom?.name}"?`)) return;
    try {
      await leaveRoom(roomId);
      toast.success("Left the room");
      navigate("/chat", { replace: true });
      setActiveRoom(null);
    } catch {
      toast.error("Failed to leave room");
    }
  };

  const handleCreate = async (name, description, type) => {
    const room = await createRoom(name, description, type);
    handleSelectRoom(room._id);
    return room;
  };

  const handleJoin = async (rid, inviteCode, roomObj) => {
    if (roomObj) {
      // Already joined via ExploreRoomsModal — just navigate
      fetchMyRooms();
      return roomObj;
    }
    const { data } = await api.post(`/rooms/${rid}/join`, { inviteCode });
    fetchMyRooms();
    return data.room;
  };

  return (
    <div className="h-screen flex bg-surface-900 overflow-hidden">
      {/* ── Sidebar overlay (mobile) ── */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── Sidebar ── */}
      <RoomSidebar
        myRooms={myRooms}
        activeRoomId={roomId}
        onSelectRoom={handleSelectRoom}
        onCreate={handleCreate}
        onJoin={handleJoin}
        onLogout={logout}
        isVisible={sidebarOpen}
      />

      {/* ── Main chat area ── */}
      <main className="flex-1 flex flex-col min-w-0 h-full">
        {/* Header */}
        <RoomHeader
          room={activeRoom}
          onLeave={handleLeave}
          onToggleSidebar={() => setSidebarOpen((v) => !v)}
        />

        {/* Messages */}
        {roomId ? (
          <>
            <MessageList
              messages={messages}
              loading={msgsLoading}
              hasMore={hasMore}
              onLoadMore={loadMore}
              typingUsers={typingUsers}
              onEdit={editMessage}
              onDelete={deleteMessage}
              onReact={reactToMessage}
              onReply={(msg) => setReplyTo(msg)}
            />
            <MessageInput
              onSend={handleSend}
              onTyping={handleTyping}
              replyTo={replyTo}
              onCancelReply={() => setReplyTo(null)}
            />
          </>
        ) : (
          /* Empty state */
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-accent/20 to-brand-teal/20 border border-accent/10 flex items-center justify-center mb-6">
              <svg className="w-9 h-9 text-accent/60" fill="currentColor" viewBox="0 0 24 24">
                <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/>
              </svg>
            </div>
            <h2 className="text-xl font-semibold text-gray-200 mb-2">
              {roomsLoading ? "Loading your rooms…" : myRooms.length === 0 ? "No rooms yet" : "Select a room"}
            </h2>
            <p className="text-gray-500 text-sm max-w-sm">
              {myRooms.length === 0
                ? "Create a new room or explore public rooms to get started."
                : "Choose a room from the sidebar to start chatting."}
            </p>

            {/* Mobile: open sidebar button */}
            <button
              onClick={() => setSidebarOpen(true)}
              className="btn-primary mt-6 lg:hidden"
            >
              Open rooms
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
