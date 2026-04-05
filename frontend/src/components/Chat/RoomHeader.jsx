// Practical 1: Clear information hierarchy in UI

import { useState } from "react";
import Avatar from "../UI/Avatar";
import MembersPanel from "./MembersPanel";
import { useSocket } from "../../context/SocketContext";

export default function RoomHeader({ room, onLeave, onToggleSidebar, onCall }) {
  const [showMembers, setShowMembers] = useState(false);
  const { connected } = useSocket();

  if (!room) {
    return (
      <div className="h-16 flex items-center px-5 border-b border-surface-600 bg-surface-800">
        <span className="text-gray-500 text-sm">Select a room to start chatting</span>
      </div>
    );
  }

  // Members are flat objects: { _id, username, isOnline, onlineStatus, ... }
  const onlineCount = room.members?.filter((m) => m.isOnline || m.onlineStatus).length ?? 0;
  const totalCount  = room.members?.length ?? 0;

  // Use isPrivate (boolean from Supabase normalised shape)
  const typeIcon = room.isPrivate
    ? <svg className="w-3.5 h-3.5 text-brand-amber" fill="currentColor" viewBox="0 0 24 24"><path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/></svg>
    : <svg className="w-3.5 h-3.5 text-brand-teal" fill="currentColor" viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/></svg>;

  return (
    <>
      <div className="h-20 flex items-center justify-between px-8 border-b border-white/5 bg-[#0a0c10]/40 backdrop-blur-3xl z-20 sticky top-0">
        {/* Left: toggle sidebar (mobile) + room info */}
        <div className="flex items-center gap-4 min-w-0">
          <button
            onClick={onToggleSidebar}
            className="w-10 h-10 flex items-center justify-center rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 lg:hidden transition-all duration-300 hover:scale-105"
            aria-label="Toggle sidebar"
          >
            <svg className="w-5 h-5 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-accent/20 to-indigo-500/20 flex items-center justify-center flex-shrink-0 border border-white/10 shadow-inner group overflow-hidden relative">
            <div className="absolute inset-0 bg-accent/10 opacity-0 group-hover:opacity-100 transition-opacity" />
            {typeIcon}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-0.5">
              <h2 className="font-bold text-[17px] text-white truncate tracking-tight">{room.name}</h2>
              {!connected && (
                <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-red-500/10 border border-red-500/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                  <span className="text-[10px] uppercase font-bold tracking-widest text-red-400">Offline</span>
                </div>
              )}
            </div>
            <div className="flex items-center gap-2 text-xs font-medium text-gray-500">
              <span className="truncate max-w-[200px]">{room.description || "Active Workspace"}</span>
              <span className="text-gray-700">|</span>
              <div className="flex items-center gap-1.5">
                <div className="flex -space-x-1.5 overflow-hidden">
                   {room.members?.slice(0, 3).map((m) => (
                     <div key={m._id} className="w-4 h-4 rounded-full border-2 border-[#0a0c10] bg-surface-700 overflow-hidden">
                       <img src={m.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${m.username}`} alt="" className="w-full h-full object-cover" />
                     </div>
                   ))}
                </div>
                <span className="text-accent underline underline-offset-4 decoration-accent/30 hover:decoration-accent transition-all cursor-pointer" onClick={() => setShowMembers(true)}>
                  {totalCount} Total
                </span>
                {onlineCount > 0 && <span className="text-brand-teal">· {onlineCount} active</span>}
              </div>
            </div>
          </div>
        </div>

        {/* Right: actions */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <div className="h-8 w-px bg-white/5 mx-2 hidden sm:block" />
          
          <button
            onClick={() => onCall?.("audio")}
            className="w-10 h-10 rounded-xl flex items-center justify-center text-gray-400 hover:text-brand-teal hover:bg-brand-teal/10 border border-transparent hover:border-brand-teal/20 transition-all duration-300"
            title="Secure Voice Call"
          >
            <svg className="w-4.5 h-4.5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M6.62 10.79c1.44 2.83 3.76 5.15 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.24.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/>
            </svg>
          </button>

          <button
            onClick={() => onCall?.("video")}
            className="w-10 h-10 rounded-xl flex items-center justify-center text-gray-400 hover:text-accent hover:bg-accent/10 border border-transparent hover:border-accent/20 transition-all duration-300"
            title="HD Video Link"
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z"/>
            </svg>
          </button>

          <div className="h-8 w-px bg-white/5 mx-2 hidden sm:block" />

          <button
            onClick={onLeave}
            className="px-4 py-2 rounded-xl bg-red-500/5 text-red-500 border border-red-500/20 hover:bg-red-500 hover:text-white transition-all duration-300 font-bold text-xs uppercase tracking-widest"
          >
            Leave
          </button>
        </div>
      </div>

      <MembersPanel
        isOpen={showMembers}
        onClose={() => setShowMembers(false)}
        room={room}
      />
    </>
  );
}
