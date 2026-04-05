import { useEffect, useRef, useState } from "react";
import { useSocket } from "../../context/SocketContext";
import { useAuth } from "../../context/AuthContext";
import { getAvatarColor, getInitials } from "../../utils/format";

export default function IncomingCallModal({ incomingCall, onAccept, onReject }) {
  const { socket } = useSocket();
  const { user }   = useAuth();
  const [timer, setTimer]   = useState(30);
  const intervalRef = useRef(null);
  const audioRef    = useRef(null);

  const callerName = incomingCall?.caller?.username || "Unknown";
  const callType   = incomingCall?.callType || "video";
  const gradient   = getAvatarColor(callerName);

  // ── Countdown timer ────────────────────────────────────────────────────────
  useEffect(() => {
    setTimer(30);
    intervalRef.current = setInterval(() => {
      setTimer((t) => {
        if (t <= 1) { clearInterval(intervalRef.current); return 0; }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(intervalRef.current);
  }, [incomingCall?._id]);

  // ── Ringtone ───────────────────────────────────────────────────────────────
  useEffect(() => {
    // Use Web Audio API to generate a ringtone without an audio file
    try {
      const ctx  = new (window.AudioContext || window.webkitAudioContext)();
      audioRef.current = ctx;
      let count = 0;
      const ring = () => {
        if (count >= 10) return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.value = 880;
        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.4);
        count++;
        setTimeout(ring, 1200);
      };
      ring();
    } catch { /* ignore — audio not available */ }
    return () => { try { audioRef.current?.close(); } catch { /* */ } };
  }, [incomingCall?._id]);

  if (!incomingCall) return null;

  const handleAccept = () => {
    clearInterval(intervalRef.current);
    // Notify caller via socket that call was accepted
    socket?.emit("call:accept", {
      callId: incomingCall._id || incomingCall.id,
      callerId: incomingCall.callerId,
    });
    onAccept(incomingCall._id || incomingCall.id, incomingCall);
  };

  const handleReject = () => {
    clearInterval(intervalRef.current);
    socket?.emit("call:reject", {
      callId: incomingCall._id || incomingCall.id,
      callerId: incomingCall.callerId,
    });
    onReject(incomingCall._id || incomingCall.id);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Blurred overlay */}
      <div className="absolute inset-0 bg-black/70 backdrop-blur-md animate-fade-in" />

      <div className="relative w-80 bg-surface-800 border border-surface-500 rounded-3xl p-8 shadow-2xl text-center animate-slide-up">
        {/* Pulse ring */}
        <div className="relative mx-auto mb-6 w-20 h-20">
          <div className="absolute inset-0 rounded-full bg-brand-teal/20 animate-ping" />
          <div className={`w-20 h-20 rounded-full bg-gradient-to-br ${gradient} flex items-center justify-center text-white text-2xl font-bold shadow-lg`}>
            {getInitials(callerName)}
          </div>
        </div>

        {/* Call info */}
        <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">
          Incoming {callType === "video" ? "📹 Video" : "📞 Voice"} Call
        </p>
        <h2 className="text-xl font-bold text-gray-100 mb-1">{callerName}</h2>
        <p className="text-sm text-gray-500 mb-8">
          Auto-declining in <span className="text-brand-amber font-semibold">{timer}s</span>
        </p>

        {/* Timer ring */}
        <div className="absolute top-4 right-4">
          <svg viewBox="0 0 36 36" className="w-10 h-10 -rotate-90">
            <circle cx="18" cy="18" r="15.9" fill="none" stroke="#222739" strokeWidth="3" />
            <circle
              cx="18" cy="18" r="15.9" fill="none"
              stroke="#fbbf24" strokeWidth="3"
              strokeDasharray="100"
              strokeDashoffset={100 - (timer / 30) * 100}
              strokeLinecap="round"
              className="transition-all duration-1000"
            />
          </svg>
        </div>

        {/* Action buttons */}
        <div className="flex items-center justify-center gap-6">
          {/* Reject */}
          <button
            onClick={handleReject}
            className="w-14 h-14 rounded-full bg-red-500 hover:bg-red-600 active:scale-90 flex items-center justify-center transition-all shadow-lg shadow-red-500/30"
            aria-label="Reject call"
          >
            <svg className="w-6 h-6 text-white rotate-135" fill="currentColor" viewBox="0 0 24 24">
              <path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.28-.28.67-.36 1.02-.25 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/>
            </svg>
          </button>

          {/* Accept */}
          <button
            onClick={handleAccept}
            className="w-14 h-14 rounded-full bg-brand-teal hover:bg-teal-400 active:scale-90 flex items-center justify-center transition-all shadow-lg shadow-teal-500/30"
            aria-label="Accept call"
          >
            <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.28-.28.67-.36 1.02-.25 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/>
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
