// Practical 1: UX — clear navigation hierarchy
// Practical 5: Routing via room selection

import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useSocket } from "../../context/SocketContext";
import Avatar from "../UI/Avatar";
import RoomItem from "./RoomItem";
import CreateRoomModal from "./CreateRoomModal";
import toast from "react-hot-toast";

export default function RoomSidebar({
  myRooms, activeRoomId, onSelectRoom, onCreate, onJoin, onLogout, isVisible,
  onOpenUsers, missedCallCount, onClearMissed,
}) {
  const { user } = useAuth();
  const { connected } = useSocket();
  const [showCreate, setShowCreate] = useState(false);
  const [search, setSearch] = useState("");

  const filtered = (myRooms || []).filter((r) =>
    r.name?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <>
      <aside
        className={`
          fixed lg:static inset-y-0 left-0 z-30
          w-72 flex flex-col flex-shrink-0
          bg-[#0a0c10] border-r border-white/5
          transition-all duration-500 ease-[cubic-bezier(0.23,1,0.32,1)]
          ${isVisible ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
          glass shadow-2xl
        `}
      >
        {/* ── Brand / Status ───────────────────────────────────────────────── */}
        <div className="flex items-center justify-between px-6 py-6 h-20 border-b border-white/5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-accent to-indigo-600 flex items-center justify-center shadow-2xl shadow-accent/20 rotate-3 transform group hover:rotate-0 transition-all">
              <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/>
              </svg>
            </div>
            <div>
              <h1 className="font-black text-lg tracking-tighter text-white">GRAVITY</h1>
              <div className="flex items-center gap-1.5 mt-[-2px]">
                <span className={`w-1.5 h-1.5 rounded-full ${connected ? "bg-brand-teal animate-pulse" : "bg-red-500"}`} />
                <span className="text-[9px] uppercase font-bold tracking-[0.2em] text-gray-500 leading-none">{connected ? "Connected" : "Disconnected"}</span>
              </div>
            </div>
          </div>
        </div>

        {/* ── Action buttons & Search ──────────────────────────────────────── */}
        <div className="px-5 py-5 space-y-4">
          <div className="flex gap-2">
            <button 
              onClick={() => setShowCreate(true)} 
              className="flex-1 bg-accent/10 hover:bg-accent text-accent hover:text-white border border-accent/20 hover:border-accent px-4 py-2.5 rounded-2xl text-[11px] font-bold uppercase tracking-widest transition-all duration-300 active:scale-95 shadow-lg shadow-accent/5 hover:shadow-accent/20"
            >
              Create Room
            </button>
          </div>

          <div className="relative group">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search conversations…"
              className="w-full px-5 py-3 bg-white/[0.03] border border-white/5 rounded-2xl text-[13px] text-gray-100 placeholder-gray-600 focus:bg-white/[0.05] focus:border-accent/40 outline-none transition-all duration-300"
            />
            <div className="absolute right-4 top-3.5 text-gray-600 group-focus-within:text-accent transition-colors">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          </div>
        </div>

        {/* ── Rooms list ───────────────────────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-1.5 no-scrollbar">
          <div className="flex items-center justify-between px-2 mb-2">
            <span className="text-[10px] font-bold uppercase tracking-widest text-gray-600">Your Spaces</span>
            <span className="text-[10px] font-bold text-accent bg-accent/10 px-2 py-0.5 rounded-full">{filtered.length}</span>
          </div>
          {filtered.length === 0 ? (
            <div className="text-center py-10 opacity-40">
              <p className="text-gray-500 text-[11px] font-medium italic">
                {(myRooms || []).length === 0
                  ? "Silence is golden, but rooms are better."
                  : "No matches found in your orbit."}
              </p>
            </div>
          ) : (
            filtered.map((room) => (
              <RoomItem
                key={room._id}
                room={room}
                isActive={room._id === activeRoomId}
                onClick={() => onSelectRoom(room._id)}
              />
            ))
          )}
        </div>

        {/* ── Footer: User Context ─────────────────────────────────────────── */}
        <div className="p-5 border-t border-white/5 bg-white/[0.02]">
          <div className="card-premium p-3 flex items-center gap-3">
             <Avatar user={user} size="sm" showStatus />
             <div className="flex-1 min-w-0">
               <p className="text-sm font-bold text-white truncate leading-tight tracking-tight">{user?.username}</p>
               <div className="flex items-center gap-2">
                 <span className="text-[9px] font-bold uppercase tracking-widest text-accent">{user?.role}</span>
                 {!!missedCallCount && <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping" />}
               </div>
             </div>
             <div className="flex items-center gap-1">
                <button
                  onClick={() => { onOpenUsers?.(); onClearMissed?.(); }}
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-gray-500 hover:text-white hover:bg-white/5 transition-all relative"
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                  </svg>
                  {!!missedCallCount && <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-red-500 border-2 border-surface-800 text-[7px] flex items-center justify-center font-black">!</span>}
                </button>
                <button
                  onClick={() => onLogout?.()}
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-gray-500 hover:text-red-400 hover:bg-red-500/10 transition-all"
                  title="Secure Logout"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                  </svg>
                </button>
             </div>
          </div>
        </div>
      </aside>

      <CreateRoomModal
        isOpen={showCreate}
        onClose={() => setShowCreate(false)}
        onCreate={async (name, desc, type, inviteUsernames) => {
          try {
            const room = await onCreate(name, desc, type, inviteUsernames);
            setShowCreate(false);
            return room;
          }
          catch { /* error toasted in hook */ }
        }}
        onJoin={async (roomId, inviteCode, roomObj) => {
          try {
            const room = await onJoin(roomId, inviteCode, roomObj);
            setShowCreate(false);
            return room;
          }
          catch { /* error toasted in hook */ }
        }}
      />
    </>
  );
}
