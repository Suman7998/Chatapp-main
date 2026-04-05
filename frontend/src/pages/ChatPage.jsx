import { useState, useCallback, useEffect, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import { useRooms } from "../hooks/useRooms";
import { useUsers } from "../hooks/useUsers";
import { useMessages } from "../hooks/useMessages";
import { useCalls } from "../hooks/useCalls";
import { useParams } from "react-router-dom";
import api from "../utils/api";
import toast from "react-hot-toast";
import RoomSidebar       from "../components/Chat/RoomSidebar";
import RoomHeader        from "../components/Chat/RoomHeader";
import MessageList       from "../components/Chat/MessageList";
import MessageInput      from "../components/Chat/MessageInput";
import CallModal         from "../components/Chat/CallModal";
import IncomingCallModal from "../components/Chat/IncomingCallModal";
import UsersSidebar      from "../components/Chat/UsersSidebar";
// ── New feature panels ───────────────────────────────────────────────────────────────
import AIPanel            from "../components/Chat/AIPanel";
import GamificationPanel  from "../components/Chat/GamificationPanel";
import PollsPanel         from "../components/Chat/PollsPanel";
import StudyModePanel     from "../components/Chat/StudyModePanel";
import WhiteboardPanel    from "../components/Chat/WhiteboardPanel";
import ProfilePanel       from "../components/Chat/ProfilePanel";
import CodeEditorPanel    from "../components/Chat/CodeEditorPanel";
import DeveloperPanel     from "../components/Chat/DeveloperPanel";

export default function ChatPage() {
  const { roomId }  = useParams();
  const navigate    = useNavigate();
  const { logout, user }  = useAuth();
  const { socket }        = useSocket();

  const { myRooms, loading: roomsLoading, createRoom, joinRoom, leaveRoom } = useRooms(roomId);
  const {
    messages, loading: msgsLoading, hasMore, typingUsers,
    sendMessage, handleTyping, stopTyping, loadMore,
    editMessage, deleteMessage, reactToMessage,
  } = useMessages(roomId);
  const { startDM } = useUsers();
  const { incomingCall, missedCount, acceptCall, rejectCall, clearMissedCount } = useCalls();

  const [sidebarOpen, setSidebarOpen]   = useState(false);
  const [usersOpen, setUsersOpen]       = useState(false);
  const [replyTo, setReplyTo]           = useState(null);
  const [activeRoom, setActiveRoom]     = useState(null);
  const [showCall, setShowCall]         = useState(false);
  const [callType, setCallType]         = useState("video");
  const [callRoom, setCallRoom]         = useState(null);
  const [callReceiverId, setCallReceiverId] = useState(null);
  const [acceptedIncoming, setAcceptedIncoming] = useState(null);
  // ── New feature panels state ───────────────────────────────────────────────────
  const [showAI, setShowAI]               = useState(false);
  const [showGamify, setShowGamify]       = useState(false);
  const [showPolls, setShowPolls]         = useState(false);
  const [showStudy, setShowStudy]         = useState(false);
  const [showWhiteboard, setShowWhiteboard] = useState(false);
  const [showProfile, setShowProfile]     = useState(false);
  const [showCode, setShowCode]           = useState(false);
  const [showDev, setShowDev]             = useState(false);
  const [aiLastMsg, setAiLastMsg]         = useState(null);
  const [moodTheme, setMoodTheme]         = useState(user?.mood || "classic");
  const [aiDnd, setAiDnd]                 = useState(false);
  const [priorityOnly, setPriorityOnly]   = useState(false);
  const lastNotifiedMsgIdRef              = useRef(null);

  // Synchronize atmosphere with user profile
  useEffect(() => {
    if (user?.mood) setMoodTheme(user.mood);
  }, [user?.mood]);

  // Load room details on roomId change
  useEffect(() => {
    if (!roomId) { setActiveRoom(null); return; }
    
    // Skip fetch if already loaded and IDs match
    if (activeRoom?._id === roomId) return;

    // Check sidebar cache first
    const existing = myRooms.find(r => r._id === roomId);
    if (existing) {
      setActiveRoom(existing);
    }

    api.get(`/rooms/${roomId}`)
      .then(({ data }) => setActiveRoom(data.room))
      .catch((err) => {
        // Only error if we don't have it in our cache either
        if (!existing && activeRoom?._id !== roomId) {
          toast.error(err.response?.data?.error || "Room not found");
          navigate("/chat", { replace: true });
        }
      });
  }, [roomId, navigate, myRooms, activeRoom?._id]);

  // Handle message notifications logic
  // Removed redundant toast at line 91 to prevent UX noise in active room
  useEffect(() => {
    if (!roomId || !Array.isArray(messages) || messages.length === 0) return;
    const last = messages[messages.length - 1];
    if (!last?._id) return;
    lastNotifiedMsgIdRef.current = last._id;
  }, [messages, roomId]);

  const handleSelectRoom = useCallback((id, roomObj = null) => {
    setSidebarOpen(false);
    setReplyTo(null);
    stopTyping?.();
    if (roomObj) setActiveRoom(roomObj);
    navigate(`/chat/${id}`);
  }, [navigate, stopTyping]);

  const handleSend = useCallback((content, replyToId, fileUrl = null, messageType = "text") => {
    // Priority: 1. Passed replyToId (from input) 2. State-based replyTo._id
    const finalReplyId = replyToId || replyTo?._id || null;
    sendMessage(content, finalReplyId, fileUrl, messageType);
    setReplyTo(null);
  }, [sendMessage, replyTo]);

  const handleLeave = async () => {
    if (!roomId || !window.confirm(`Leave "${activeRoom?.name || "this room"}"?`)) return;
    try {
      await leaveRoom(roomId);
      toast.success("Left the room");
      navigate("/chat", { replace: true });
    } catch { toast.error("Failed to leave room"); }
  };

  const handleCreate = useCallback(async (name, desc, type) => {
    const room = await createRoom(name, desc, type);
    handleSelectRoom(room._id, room);
    return room;
  }, [createRoom, handleSelectRoom]);

  const handleJoin = useCallback(async (rid, inviteCode, roomObj) => {
    // If rid is an object (the full room), use that
    const actualId   = (typeof rid === "object") ? (rid._id || rid.id) : rid;
    const actualObj  = (typeof rid === "object") ? rid : roomObj;
    
    const room = await joinRoom(actualId, inviteCode, actualObj);
    handleSelectRoom(room._id, room);
    return room;
  }, [joinRoom, handleSelectRoom]);

  // ── Global Real-time Notifications ───────────────────────────────────────
  useEffect(() => {
    if (!socket || !user) return;

    // Invitation Notification
    const onInvited = ({ room }) => {
      if (!room?._id) return;
      toast((t) => (
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <span className="text-lg">📢</span>
            <div className="text-sm">
              <span className="font-bold text-accent">{room.createdBy}</span> invited you to join 
              <span className="font-bold"> {room.name}</span>
            </div>
          </div>
          <button
            onClick={() => {
              handleJoin(room._id, room.inviteCode);
              toast.dismiss(t.id);
            }}
            className="w-full bg-accent text-white py-1.5 rounded-lg text-xs font-bold hover:bg-accent-hover transition-colors"
          >
            Click to Join Room
          </button>
        </div>
      ), { duration: 8000, position: "top-right" });
    };

    // Global Message Notification (for rooms user isn't currently in)
    const onGlobalMessage = ({ message }) => {
      if (!message?._id || !message?.roomId) return;
      // Skip if it's our own message or we are in that room
      if (message.sender?._id === user._id) return;
      if (message.roomId === roomId) return;

      toast((t) => (
        <div 
          className="flex items-center gap-3 cursor-pointer"
          onClick={() => {
            handleSelectRoom(message.roomId);
            toast.dismiss(t.id);
          }}
        >
          <div className="flex-shrink-0 w-10 h-10 rounded-full bg-accent/20 flex items-center justify-center text-accent font-bold">
            {message.sender?.username?.charAt(0) || "?"}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-gray-100">{message.sender?.username || "Someone"} messaged you</p>
            <p className="text-[10px] text-gray-500 truncate max-w-[150px]">{message.content || "Sent an attachment"}</p>
          </div>
        </div>
      ), { duration: 4000, position: "top-right" });
    };

    socket.on("room:invited", onInvited);
    socket.on("message:new",   onGlobalMessage);

    return () => {
      socket.off("room:invited", onInvited);
      socket.off("message:new",   onGlobalMessage);
    };
  }, [socket, user, roomId, handleJoin, handleSelectRoom]);

  const handleCallOpen = useCallback((type) => {
    setCallType(type || "video");
    setCallRoom(activeRoom);
    setAcceptedIncoming(null);
    if (activeRoom?.isGroup === false && Array.isArray(activeRoom?.members) && user?._id) {
      const other = activeRoom.members.find((m) => m?._id && m._id !== user._id);
      setCallReceiverId(other?._id || null);
    } else {
      setCallReceiverId(null);
    }
    setShowCall(true);
  }, [activeRoom, user?._id]);

  const handleStartDM = useCallback(async (targetUser) => {
    try {
      const room = await startDM(targetUser._id);
      setActiveRoom(room);
      handleSelectRoom(room._id);
    } catch { /* error already toasted */ }
  }, [startDM, handleSelectRoom]);

  const handleUserCall = useCallback(async (targetUser, type) => {
    try {
      const room = await startDM(targetUser._id);
      setActiveRoom(room);
      handleSelectRoom(room._id);
      setCallType(type || "video");
      setCallRoom(room);
      setCallReceiverId(targetUser._id);
      setAcceptedIncoming(null);
      setShowCall(true);
    } catch { /* error already toasted */ }
  }, [startDM, handleSelectRoom]);

  const handleAcceptCall = useCallback(async (callId, call) => {
    await acceptCall(callId);
    setCallType(call?.callType || "video");
    setAcceptedIncoming({
      callerId: call?.callerId,
      callType: call?.callType || "video",
      callId:   callId || call?._id || call?.id,
    });
    if (call?.roomId) {
      try {
        const { data } = await api.get(`/rooms/${call.roomId}`);
        if (data?.room) {
          setActiveRoom(data.room);
          setCallRoom(data.room);
          if (data.room?.isGroup === false && Array.isArray(data.room?.members) && user?._id) {
            const other = data.room.members.find((m) => m?._id && m._id !== user._id);
            setCallReceiverId(other?._id || null);
          } else {
            setCallReceiverId(null);
          }
          navigate(`/chat/${call.roomId}`);
        }
      } catch { /* ignore */ }
    }
    setShowCall(true);
  }, [acceptCall, navigate, user?._id]);

  return (
    <div className={`flex h-screen bg-[#0a0c10] text-gray-100 overflow-hidden mood-${moodTheme} font-sans antialiased selection:bg-accent/30`}>
      {/* Background decoration */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden blur-[120px] opacity-20">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-accent animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[30%] h-[30%] rounded-full bg-brand-teal" />
      </div>

      <RoomSidebar
        myRooms={myRooms}
        activeRoomId={roomId}
        onSelectRoom={handleSelectRoom}
        onCreate={handleCreate}
        onJoin={handleJoin}
        onLogout={logout}
        isVisible={sidebarOpen}
        onOpenUsers={() => setUsersOpen(true)}
        missedCallCount={missedCount}
        onClearMissed={clearMissedCount}
      />

      <main className="flex-1 flex flex-col min-w-0 h-full relative z-10 glass-frost border-l border-white/5 shadow-2xl">
        <RoomHeader
          room={activeRoom}
          onLeave={handleLeave}
          onToggleSidebar={() => setSidebarOpen((v) => !v)}
          onCall={handleCallOpen}
        />

        {roomId ? (
          <div className="flex-1 flex flex-col min-h-0 bg-transparent relative">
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
              onSelectMsg={(msg) => setAiLastMsg(msg)}
            />
            
            {/* ── Feature Desktop Toolbar ── */}
            <div className="px-6 pt-1 pb-3">
              <div className="flex items-center gap-2 p-2 bg-[#0d0f14]/80 backdrop-blur-[32px] border border-white/5 rounded-[1.25rem] overflow-x-auto no-scrollbar shadow-2xl shadow-black/40">
                {[
                  { 
                    icon: (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                    ), 
                    label: "Intelligence", action: () => setShowAI(true), id: "btn-ai", color: "text-blue-400" 
                  },
                  { 
                    icon: (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                      </svg>
                    ), 
                    label: "Analytics", action: () => setShowPolls(true), id: "btn-polls", color: "text-emerald-400" 
                  },
                  { 
                    icon: (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-7.714 2.143L11 21l-2.286-6.857L1 12l7.714-2.143L11 3z" />
                      </svg>
                    ), 
                    label: "Rewards", action: () => setShowGamify(true), id: "btn-xp", color: "text-amber-400" 
                  },
                  { 
                    icon: (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                      </svg>
                    ), 
                    label: "Canvas", action: () => setShowWhiteboard(true), id: "btn-wb", color: "text-rose-400" 
                  },
                  { 
                    icon: (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
                      </svg>
                    ), 
                    label: "Terminal", action: () => setShowCode(true), id: "btn-code", color: "text-indigo-400" 
                  },
                  { 
                    icon: (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                      </svg>
                    ), 
                    label: "Academy", action: () => setShowStudy(true), id: "btn-study", color: "text-sky-400" 
                  },
                  { 
                    icon: (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    ), 
                    label: "System", action: () => setShowDev(true), id: "btn-dev", color: "text-gray-400" 
                  },
                  { 
                    icon: (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                    ), 
                    label: "Account", action: () => setShowProfile(true), id: "btn-profile", color: "text-gray-300" 
                  },
                  { 
                    icon: aiDnd ? (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                      </svg>
                    ), 
                    label: aiDnd ? "Mute" : "Alerts", action: () => { setAiDnd(!aiDnd); toast.success(aiDnd ? "Restored" : "Silenced"); }, id: "btn-dnd", color: aiDnd ? "text-red-400" : "text-gray-400" 
                  },
                ].map(({ icon, label, action, id, color }, idx) => (
                  <button
                    key={id}
                    id={id}
                    onClick={action}
                    className={`flex items-center gap-2.5 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-[0.1em] transition-all duration-300 flex-shrink-0 animate-in fade-in slide-in-from-bottom-2 border border-transparent hover:border-white/10 group ${color} hover:bg-white/[0.04]`}
                    style={{ animationDelay: `${idx * 40}ms` }}
                  >
                    <div className="group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300">
                      {icon}
                    </div>
                    <span className="hidden lg:inline opacity-60 group-hover:opacity-100 transition-opacity font-black">{label}</span>
                  </button>
                ))}
              </div>
            </div>

            <MessageInput
              onSend={handleSend}
              onTyping={handleTyping}
              replyTo={replyTo}
              onCancelReply={() => setReplyTo(null)}
            />
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-transparent">
            <div className="w-24 h-24 rounded-[2.5rem] bg-gradient-to-tr from-accent/20 to-brand-teal/20 border border-white/5 flex items-center justify-center mb-8 shadow-2xl animate-bounce-slow">
              <svg className="w-10 h-10 text-accent/80" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-white mb-3 tracking-tight">
              {roomsLoading ? "Syncing Conversations…" : myRooms.length === 0 ? "You're all set!" : "Pick a Conversation"}
            </h2>
            <p className="text-gray-400 text-sm max-w-[280px] leading-relaxed mb-8">
              {myRooms.length === 0
                ? "Start your incredible journey by creating a room or finding some friends."
                : "Select a room from the sidebar to engage in professional communication."}
            </p>
            <div className="flex gap-4">
              <button onClick={() => setSidebarOpen(true)} className="btn-primary lg:hidden shadow-lg shadow-accent/20 px-8 py-3 rounded-2xl">Open Interface</button>
              <button onClick={() => setUsersOpen(true)} className="px-8 py-3 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all font-semibold text-sm">
                Browse Community
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Users panel */}
      <UsersSidebar
        isOpen={usersOpen}
        onClose={() => setUsersOpen(false)}
        onStartChat={handleStartDM}
        onCall={handleUserCall}
      />

      {/* Call modal */}
      {showCall && (
        <CallModal
          isOpen={showCall}
          onClose={() => { setShowCall(false); setCallRoom(null); setAcceptedIncoming(null); }}
          room={callRoom || activeRoom}
          callType={callType}
          receiverId={callReceiverId}
          acceptedIncoming={acceptedIncoming}
        />
      )}

      {/* Incoming call notification suite — powered by Socket.IO Signaling */}
      {incomingCall && (
        <IncomingCallModal
          incomingCall={incomingCall}
          onAccept={handleAcceptCall}
          onReject={rejectCall}
        />
      )}

      {/* ── New Feature Panels ── */}
      <AIPanel
        isOpen={showAI}
        onClose={() => setShowAI(false)}
        roomId={roomId}
        lastMessage={aiLastMsg}
      />
      <GamificationPanel
        isOpen={showGamify}
        onClose={() => setShowGamify(false)}
      />
      <PollsPanel
        isOpen={showPolls}
        onClose={() => setShowPolls(false)}
        roomId={roomId}
        currentUser={user}
      />
      <StudyModePanel
        isOpen={showStudy}
        onClose={() => setShowStudy(false)}
      />
      <WhiteboardPanel
        isOpen={showWhiteboard}
        onClose={() => setShowWhiteboard(false)}
        roomId={roomId}
      />
      <ProfilePanel
        isOpen={showProfile}
        onClose={() => setShowProfile(false)}
      />
      <CodeEditorPanel
        isOpen={showCode}
        onClose={() => setShowCode(false)}
        roomId={roomId}
      />
      <DeveloperPanel
        isOpen={showDev}
        onClose={() => setShowDev(false)}
      />
    </div>
  );
}
