// Practical 1: UX form design, Practical 2: Usability feedback

import { useState, useMemo } from "react";
import Modal from "../UI/Modal";
import { useUsers } from "../../hooks/useUsers";
import ExploreRoomsModal from "./ExploreRoomsModal";
import toast from "react-hot-toast";

export default function CreateRoomModal({ isOpen, onClose, onCreate, onJoin }) {
  const [tab, setTab]               = useState("create"); // "create" | "join"
  const [name, setName]             = useState("");
  const [description, setDescription] = useState("");
  const [type, setType]             = useState("public");
  const [inviteUsernames, setInviteUsernames] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [roomId, setRoomId]         = useState("");
  const [loading, setLoading]       = useState(false);
  const [errors, setErrors]         = useState({});
  const [inviteSearch, setInviteSearch] = useState("");
  const [showExplore, setShowExplore] = useState(false);

  const { users } = useUsers(inviteSearch);
  const filteredUsers = useMemo(() => 
    (users || []).filter(u => u.username.toLowerCase().includes(inviteSearch.toLowerCase())),
  [users, inviteSearch]);

  const resetForm = () => {
    setName(""); setDescription(""); setType("public");
    setInviteUsernames("");
    setInviteCode(""); setRoomId(""); setErrors({});
    setInviteSearch("");
    setShowExplore(false);
  };

  const validate = () => {
    const e = {};
    if (tab === "create") {
      if (!name.trim()) e.name = "Room name is required";
      else if (name.trim().length < 2) e.name = "At least 2 characters";
      else if (name.trim().length > 50) e.name = "Max 50 characters";

      const parts = inviteUsernames
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      if (parts.length > 2) e.inviteUsernames = "Max 2 invite usernames";
    } else {
      if (!roomId.trim()) e.roomId = "Room ID is required";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      const parts = inviteUsernames
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const room = await onCreate(name.trim(), description.trim(), type, parts);
      toast.success(`Room "${room.name}" created!`);
      resetForm();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.error ?? "Failed to create room");
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      const room = await onJoin(roomId.trim(), inviteCode.trim() || undefined);
      toast.success(`Joined "${room.name}"!`);
      resetForm();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.error ?? "Failed to join room");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={() => { resetForm(); onClose(); }}
        title={tab === "create" ? "Create a Room" : "Join a Room"}
      >
        {/* Tabs */}
        <div className="flex gap-1 bg-surface-700 p-1 rounded-xl mb-5">
          {["create", "join"].map((t) => (
            <button
              key={t}
              onClick={() => { setTab(t); setErrors({}); }}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all capitalize ${
                tab === t
                  ? "bg-accent text-white shadow-sm"
                  : "text-gray-400 hover:text-gray-200"
              }`}
            >
              {t === "create" ? "Create New" : "Join Existing"}
            </button>
          ))}
        </div>

        {tab === "create" ? (
          <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5">
              Room Name <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. General, Design, Dev"
              className={`input-field ${errors.name ? "border-red-500" : ""}`}
              maxLength={50}
              autoFocus
            />
            {errors.name && <p className="text-xs text-red-400 mt-1">{errors.name}</p>}
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5">Description</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What's this room about?"
              className="input-field"
              maxLength={200}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-400 mb-2">Room Type</label>
            <div className="grid grid-cols-2 gap-3">
              {[
                { value: "public",  label: "Public",  desc: "Anyone can join", icon: "🌐" },
                { value: "private", label: "Private", desc: "Invite code only", icon: "🔒" },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setType(opt.value)}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    type === opt.value
                      ? "border-accent bg-accent/10"
                      : "border-surface-500 hover:border-surface-400 bg-surface-700"
                  }`}
                >
                  <div className="text-lg mb-1">{opt.icon}</div>
                  <div className="text-sm font-medium text-gray-200">{opt.label}</div>
                  <div className="text-xs text-gray-500">{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="relative">
            <label className="block text-xs font-medium text-gray-400 mb-1.5">
              Invite users (max 2) — Registered Users
            </label>
            <div className="flex flex-wrap gap-2 mb-2">
              {inviteUsernames.split(",").filter(Boolean).map((u) => (
                <span key={u} className="px-2 py-1 bg-accent/20 text-accent border border-accent/30 rounded-lg text-xs flex items-center gap-1.5 animate-in fade-in zoom-in duration-200">
                  {u.trim()}
                  <button
                    type="button"
                    onClick={() => {
                      const parts = inviteUsernames.split(",").map(p => p.trim()).filter(p => p && p !== u.trim());
                      setInviteUsernames(parts.join(", "));
                    }}
                    className="hover:text-red-400 transition-colors"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <input
              type="text"
              value={inviteSearch}
              onChange={(e) => setInviteSearch(e.target.value)}
              placeholder="Search registered users by username..."
              className={`input-field ${errors.inviteUsernames ? "border-red-500" : ""}`}
              maxLength={50}
            />
            {inviteSearch.trim() && filteredUsers.length > 0 && (
              <div className="absolute z-50 left-0 right-0 mt-1 bg-surface-700 border border-surface-500 rounded-xl shadow-2xl max-h-40 overflow-y-auto overflow-x-hidden scrollbar-thin">
                {filteredUsers.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => {
                      const current = inviteUsernames.split(",").map(p => p.trim()).filter(Boolean);
                      if (current.includes(u.username)) {
                        toast.error("User already added");
                        return;
                      }
                      if (current.length >= 2) {
                        toast.error("Max 2 invites (limit 3 users per room)");
                        return;
                      }
                      setInviteUsernames([...current, u.username].join(", "));
                      setInviteSearch("");
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-gray-200 hover:bg-surface-600 flex items-center gap-2 transition-colors border-b border-surface-600 last:border-0"
                  >
                    <div className="w-6 h-6 rounded-lg bg-accent/10 flex items-center justify-center text-[10px]">👤</div>
                    <span className="flex-1 truncate font-medium">{u.username}</span>
                    <span className="text-[10px] text-gray-500 uppercase font-bold tracking-wider">Select</span>
                  </button>
                ))}
              </div>
            )}
            {errors.inviteUsernames && <p className="text-xs text-red-400 mt-1">{errors.inviteUsernames}</p>}
            <p className="text-[10px] text-gray-500 mt-2 italic px-1">
              * Rooms are limited to 3 users max (Creator + 2 Invites).
            </p>
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full mt-2">
            {loading ? (
              <span className="flex items-center gap-2">
                <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                </svg>
                Creating…
              </span>
            ) : "Create Room"}
          </button>
          </form>
        ) : (
          <form onSubmit={handleJoin} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5">
              Room ID <span className="text-red-400">*</span>
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={roomId}
                onChange={(e) => setRoomId(e.target.value)}
                placeholder="Paste the Room UUID here"
                className={`input-field font-mono text-sm flex-1 ${errors.roomId ? "border-red-500" : ""}`}
                autoFocus
              />
              <button
                type="button"
                onClick={() => setShowExplore(true)}
                className="w-11 h-11 flex items-center justify-center bg-white/5 border border-white/10 rounded-2xl text-gray-400 hover:text-white hover:bg-white/10 transition-all active:scale-95"
                title="Explore Public Rooms"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </button>
            </div>
            {errors.roomId && <p className="text-xs text-red-400 mt-1">{errors.roomId}</p>}
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5">
              Invite Code <span className="text-gray-600">(private rooms only)</span>
            </label>
            <input
              type="text"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              placeholder="e.g. A3F9B2C1"
              className="input-field font-mono tracking-widest uppercase text-sm"
              maxLength={12}
            />
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full mt-2">
            {loading ? "Joining…" : "Join Room"}
          </button>
          </form>
        )}
      </Modal>

      <ExploreRoomsModal
        isOpen={showExplore}
        onClose={() => setShowExplore(false)}
        onJoined={(room) => {
          try {
            onJoin?.(room?._id, undefined, room);
            resetForm();
            onClose();
          } catch { /* ignore */ }
        }}
      />
    </>
  );
}
