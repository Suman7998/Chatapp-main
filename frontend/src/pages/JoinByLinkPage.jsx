import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../utils/api";
import toast from "react-hot-toast";

export default function JoinByLinkPage() {
  const { code }     = useParams();
  const navigate     = useNavigate();
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [status, setStatus] = useState("waiting"); // waiting | joining | error

  useEffect(() => {
    if (authLoading) return; // Wait for auth to resolve

    // Not logged in — redirect to login, come back after
    if (!isAuthenticated) {
      toast("Please sign in to join this room", { icon: "🔒" });
      navigate(`/login?next=/join/${code}`, { replace: true });
      return;
    }

    // Logged in — join the room
    const join = async () => {
      setStatus("joining");
      try {
        const { data } = await api.post("/rooms/by-invite", {
          inviteCode: code.trim().toUpperCase(),
        });
        toast.success(`Joined "${data.room.name}"! 🎉`);
        navigate(`/chat/${data.room._id}`, { replace: true });
      } catch (err) {
        const msg = err.response?.data?.error || "Invalid or expired invite code";
        toast.error(msg);
        setStatus("error");
      }
    };

    join();
  }, [code, isAuthenticated, authLoading]); // eslint-disable-line

  return (
    <div className="min-h-screen bg-surface-900 flex items-center justify-center p-4">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-96 h-96 bg-accent/5 rounded-full blur-3xl" />
      </div>

      <div className="bg-surface-800 border border-surface-600 rounded-3xl p-10 max-w-sm w-full text-center shadow-2xl animate-slide-up">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-accent to-brand-teal flex items-center justify-center text-3xl mx-auto mb-6 shadow-lg shadow-accent/20">
          🔗
        </div>

        {status !== "error" ? (
          <>
            <h2 className="text-xl font-bold text-gray-100 mb-2">
              {authLoading || status === "waiting" ? "Checking invite…" : "Joining Room…"}
            </h2>
            <p className="text-gray-500 text-sm mb-8">
              Invite code: <code className="text-accent font-mono bg-accent/10 px-2 py-0.5 rounded">{code?.toUpperCase()}</code>
            </p>
            <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin mx-auto" />
          </>
        ) : (
          <>
            <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-3xl mx-auto mb-6">
              ❌
            </div>
            <h2 className="text-xl font-bold text-gray-100 mb-2">Invalid Invite</h2>
            <p className="text-gray-500 text-sm mb-8">
              This invite code <code className="text-red-400 font-mono">{code?.toUpperCase()}</code> is invalid or has expired.
            </p>
            <div className="flex flex-col gap-3">
              <button onClick={() => navigate("/chat")} className="btn-primary w-full">
                Go to Chat
              </button>
              <button onClick={() => navigate("/")} className="btn-ghost w-full text-sm text-gray-500">
                Back to Home
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
