/**
 * Polls Panel — create polls, vote, see live results
 */
import { useState, useEffect, useCallback } from "react";
import api from "../../utils/api";
import toast from "react-hot-toast";

function PollCard({ poll, onVote, onDelete, currentUserId }) {
  const isExpired = poll.isExpired;
  const totalVotes = poll.totalVotes || 0;

  return (
    <div className="p-4 bg-surface-700 rounded-xl border border-surface-600 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium text-gray-100 leading-snug">{poll.question}</p>
        {poll.creator?._id === currentUserId && (
          <button
            onClick={() => onDelete(poll._id)}
            className="flex-shrink-0 text-gray-600 hover:text-red-400 transition-colors p-1"
            title="Delete poll"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        )}
      </div>

      <div className="space-y-2">
        {poll.options.map((opt) => {
          const pct = totalVotes > 0 ? Math.round((opt.voteCount / totalVotes) * 100) : 0;
          const isMyVote = poll.myVote === opt.idx;
          return (
            <button
              key={opt.idx}
              onClick={() => !isExpired && onVote(poll._id, opt.idx)}
              disabled={isExpired}
              className={`relative w-full text-left rounded-lg overflow-hidden border transition-colors ${
                isMyVote ? "border-accent bg-accent/10" : "border-surface-500 bg-surface-800 hover:border-accent/40"
              } ${isExpired ? "cursor-not-allowed opacity-70" : "cursor-pointer"}`}
            >
              {/* Progress bar behind */}
              <div
                className={`absolute inset-0 transition-all duration-500 ${isMyVote ? "bg-accent/15" : "bg-surface-600/40"}`}
                style={{ width: `${pct}%` }}
              />
              <div className="relative flex items-center justify-between px-3 py-2">
                <span className="text-xs text-gray-200 flex items-center gap-2">
                  {isMyVote && <span className="text-accent">✓</span>}
                  {opt.text}
                </span>
                <span className="text-[10px] text-gray-400 font-medium">{pct}%</span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between pt-1">
        <span className="text-[10px] text-gray-500">{totalVotes} vote{totalVotes !== 1 ? "s" : ""}</span>
        {poll.creator && <span className="text-[10px] text-gray-600">by {poll.creator.username}</span>}
        {isExpired && <span className="text-[10px] text-red-400">Expired</span>}
        {poll.expiresAt && !isExpired && (
          <span className="text-[10px] text-gray-500">
            Expires {new Date(poll.expiresAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </span>
        )}
      </div>
    </div>
  );
}

export default function PollsPanel({ isOpen, onClose, roomId, currentUser }) {
  const [polls, setPolls]       = useState([]);
  const [loading, setLoading]   = useState(false);
  const [creating, setCreating] = useState(false);
  const [question, setQuestion] = useState("");
  const [options, setOptions]   = useState(["", ""]);
  const [expiryMins, setExpiryMins] = useState("");
  const [showForm, setShowForm] = useState(false);

  const loadPolls = useCallback(async () => {
    if (!roomId) return;
    setLoading(true);
    try {
      const { data } = await api.get(`/polls/${roomId}`);
      setPolls(data.polls || []);
    } catch {
      toast.error("Failed to load polls");
    } finally {
      setLoading(false);
    }
  }, [roomId]);

  useEffect(() => {
    if (isOpen) loadPolls();
  }, [isOpen, loadPolls]);

  const handleCreate = async (e) => {
    e.preventDefault();
    const filledOpts = options.filter((o) => o.trim());
    if (!question.trim() || filledOpts.length < 2)
      return toast.error("Need a question and at least 2 options");
    setCreating(true);
    try {
      const { data } = await api.post("/polls", {
        roomId,
        question: question.trim(),
        options: filledOpts,
        expiresInMinutes: expiryMins ? parseInt(expiryMins) : null,
      });
      setPolls((prev) => [data.poll, ...prev]);
      setQuestion(""); setOptions(["", ""]); setExpiryMins(""); setShowForm(false);
      toast.success("Poll created!");
    } catch {
      toast.error("Failed to create poll");
    } finally {
      setCreating(false);
    }
  };

  const handleVote = async (pollId, optionIdx) => {
    try {
      const { data } = await api.post(`/polls/${pollId}/vote`, { optionIdx });
      setPolls((prev) => prev.map((p) => (p._id === pollId ? data.poll : p)));
    } catch {
      toast.error("Failed to record vote");
    }
  };

  const handleDelete = async (pollId) => {
    if (!window.confirm("Delete this poll?")) return;
    try {
      await api.delete(`/polls/${pollId}`);
      setPolls((prev) => prev.filter((p) => p._id !== pollId));
      toast.success("Poll deleted");
    } catch {
      toast.error("Failed to delete poll");
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg bg-surface-800 border border-surface-600 rounded-2xl shadow-2xl overflow-hidden animate-slide-up">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-surface-600 bg-gradient-to-r from-brand-teal/10 to-accent/10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-teal to-accent flex items-center justify-center shadow-lg">
              <span className="text-base">📊</span>
            </div>
            <div>
              <h2 className="font-semibold text-gray-100 text-sm">Room Polls</h2>
              <p className="text-[10px] text-gray-500">Vote on polls in this room</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowForm((v) => !v)}
              className="btn-primary px-3 py-1.5 text-xs gap-1"
            >
              <span>+</span> New Poll
            </button>
            <button onClick={onClose} className="btn-ghost p-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div className="p-5 max-h-[65vh] overflow-y-auto space-y-4">
          {/* Create Poll Form */}
          {showForm && (
            <form onSubmit={handleCreate} className="p-4 bg-surface-700/50 rounded-xl border border-surface-600 space-y-3">
              <p className="text-xs font-medium text-gray-300">Create a new poll</p>
              <input
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask a question…"
                className="input-field text-sm"
                required
              />
              {options.map((opt, i) => (
                <div key={i} className="flex gap-2">
                  <input
                    value={opt}
                    onChange={(e) => {
                      const arr = [...options];
                      arr[i] = e.target.value;
                      setOptions(arr);
                    }}
                    placeholder={`Option ${i + 1}`}
                    className="input-field text-sm flex-1"
                  />
                  {options.length > 2 && (
                    <button type="button" onClick={() => setOptions(options.filter((_, ii) => ii !== i))} className="text-gray-500 hover:text-red-400">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  )}
                </div>
              ))}
              {options.length < 6 && (
                <button type="button" onClick={() => setOptions([...options, ""])} className="text-xs text-accent hover:underline">
                  + Add option
                </button>
              )}
              <input
                value={expiryMins}
                onChange={(e) => setExpiryMins(e.target.value)}
                type="number" min="1" placeholder="Expires in minutes (optional)"
                className="input-field text-sm"
              />
              <div className="flex gap-2">
                <button type="submit" disabled={creating} className="btn-primary flex-1 text-sm">
                  {creating ? "Creating…" : "Create Poll"}
                </button>
                <button type="button" onClick={() => setShowForm(false)} className="btn-ghost text-sm">Cancel</button>
              </div>
            </form>
          )}

          {/* Polls list */}
          {loading && (
            <div className="flex justify-center py-8">
              <div className="w-6 h-6 rounded-full border-2 border-accent border-t-transparent animate-spin" />
            </div>
          )}
          {!loading && polls.length === 0 && (
            <div className="text-center py-10">
              <p className="text-4xl mb-3">📊</p>
              <p className="text-gray-400 text-sm">No polls yet</p>
              <p className="text-gray-600 text-xs mt-1">Create the first poll for this room!</p>
            </div>
          )}
          {!loading && polls.map((poll) => (
            <PollCard
              key={poll._id}
              poll={poll}
              onVote={handleVote}
              onDelete={handleDelete}
              currentUserId={currentUser?._id}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
