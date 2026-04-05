import { useState, useEffect, useRef, useCallback } from "react";
import { useSocket } from "../../context/SocketContext";
import { useAuth } from "../../context/AuthContext";
import toast from "react-hot-toast";
import api from "../../utils/api";
import WhiteboardPanel from "./WhiteboardPanel";
import CodeEditorPanel from "./CodeEditorPanel";

const ICE_SERVERS = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
};

export default function CallModal({ isOpen, onClose, room, callType: initialCallType, receiverId = null, acceptedIncoming = null }) {
  const { socket }      = useSocket();
  const { user }        = useAuth();
  const [showCanvas, setShowCanvas]     = useState(false);
  const [showTerminal, setShowTerminal] = useState(false);
  const [callType, setCallType]       = useState(initialCallType || "video");
  const [callState, setCallState]     = useState("idle"); // idle|calling|ringing|connected|ended
  const [incomingCall, setIncomingCall] = useState(null);
  const [isMuted, setIsMuted]         = useState(false);
  const [isCamOff, setIsCamOff]       = useState(false);
  const [isSharing, setIsSharing]     = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [participants, setParticipants] = useState([]);
  // ── Voice Intelligence State ──
  const [sttEnabled, setSttEnabled]   = useState(false);
  const [subtitles, setSubtitles]     = useState("");
  const [isEnhanced, setIsEnhanced]   = useState(false);
  const [isNoiseSuppressed, setIsNoiseSuppressed] = useState(false);
  const [translateVoice, setTranslateVoice] = useState(false);
  const [targetLang, setTargetLang]   = useState("ES");
  const recognitionRef = useRef(null);

  const localVideoRef  = useRef(null);
  const videoContainerRef = useRef(null);
  const localStreamRef = useRef(null);
  const screenStreamRef = useRef(null);
  const peersRef       = useRef({}); // peerId → RTCPeerConnection
  const callIdRef       = useRef(null);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const toggleFullscreen = useCallback(async (elOverride = null) => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen?.();
        return;
      }
      const el = elOverride || videoContainerRef.current || localVideoRef.current;
      await el?.requestFullscreen?.();
    } catch {
      toast.error("Fullscreen not available");
    }
  }, []);

  const ensureLocalVideoTrack = useCallback(async () => {
    if (!localStreamRef.current) return null;

    const existing = localStreamRef.current.getVideoTracks?.()[0];
    if (existing) return existing;

    try {
      const camStream = await navigator.mediaDevices.getUserMedia({ video: true });
      const videoTrack = camStream.getVideoTracks?.()[0];
      if (!videoTrack) return null;

      localStreamRef.current.addTrack(videoTrack);
      if (localVideoRef.current) localVideoRef.current.srcObject = localStreamRef.current;

      // Replace/add video track on all peers
      Object.values(peersRef.current).forEach((pc) => {
        try {
          const sender = pc.getSenders?.().find((s) => s.track?.kind === "video");
          if (sender) sender.replaceTrack?.(videoTrack);
          else pc.addTrack?.(videoTrack, localStreamRef.current);
        } catch { /* ignore */ }
      });

      return videoTrack;
    } catch {
      toast.error("Could not access camera. Check browser permissions.");
      return null;
    }
  }, []);

  // ── Get local media ────────────────────────────────────────────────────────
  const getUserMedia = useCallback(async (type) => {
    try {
      const constraints = type === "video"
        ? { audio: true, video: { width: 1280, height: 720 } }
        : { audio: true, video: false };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      localStreamRef.current = stream;
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;
      return stream;
    } catch (err) {
      toast.error("Could not access camera/microphone. Check browser permissions.");
      return null;
    }
  }, []);

  // ── Sync local video when container rendered ─────────────────────────────
  useEffect(() => {
    if (callState === "connected" && localStreamRef.current && localVideoRef.current) {
      if (localVideoRef.current.srcObject !== localStreamRef.current) {
        localVideoRef.current.srcObject = localStreamRef.current;
      }
    }
  }, [callState]);

  // ── Create peer connection ─────────────────────────────────────────────────
  const createPeerConnection = useCallback((peerId) => {
    if (peersRef.current[peerId]) return peersRef.current[peerId];

    const pc = new RTCPeerConnection(ICE_SERVERS);

    // Add local tracks
    localStreamRef.current?.getTracks().forEach((track) => {
      pc.addTrack(track, localStreamRef.current);
    });

    // ICE candidates
    pc.onicecandidate = ({ candidate }) => {
      if (candidate && socket) {
        socket.emit("call:ice-candidate", { target: peerId, candidate, senderId: user?._id });
      }
    };

    // Remote stream
    pc.ontrack = ({ streams }) => {
      setParticipants((prev) => {
        const existing = prev.find((p) => p.id === peerId);
        if (existing) {
          if (existing.videoRef?.current) existing.videoRef.current.srcObject = streams[0];
          return prev;
        }
        const videoRef = { current: null };
        setTimeout(() => {
          if (videoRef.current) videoRef.current.srcObject = streams[0];
        }, 100);
        return [...prev, { id: peerId, stream: streams[0], videoRef, isCamOff: false, isSharing: false }];
      });
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "connected") setCallState("connected");
      if (["disconnected", "failed", "closed"].includes(pc.connectionState)) {
        setParticipants((prev) => prev.filter((p) => p.id !== peerId));
      }
    };

    peersRef.current[peerId] = pc;
    return pc;
  }, [socket, user?._id]);

  // ── Initiate call ──────────────────────────────────────────────────────────
  const startCall = useCallback(async (type) => {
    if (!room || !socket) return;
    setCallType(type);
    setCallState("calling");

    const stream = await getUserMedia(type);
    if (!stream) { setCallState("idle"); return; }

    // Create calls row for DM calls so receiver gets IncomingCallModal (Supabase Realtime)
    if (receiverId) {
      try {
        const { data } = await api.post("/calls", {
          receiverId,
          callType: type,
          roomId: room._id,
        });
        callIdRef.current = data?.call?._id || null;
      } catch {
        cleanup();
        onClose();
        return;
      }
    }

    socket.emit("call:initiate", {
      roomId:     room._id,
      receiverId: receiverId || null,
      callType:   type,
      callId:     callIdRef.current || null,
      callerId:   user?._id,
      callerName: user?.username,
    });
    socket.emit("call:user-join-room", { roomId: room._id, targetId: receiverId || null });
  }, [room, socket, user?._id, user?.username, getUserMedia, receiverId, onClose]);

  // ── Accept incoming call ───────────────────────────────────────────────────
  const acceptCall = useCallback(async () => {
    if (!incomingCall) return;
    setCallState("connected");
    setCallType(incomingCall.callType);

    const stream = await getUserMedia(incomingCall.callType);
    if (!stream) return;

    const pc = createPeerConnection(incomingCall.callerId);
    if (socket && room) socket.emit("call:user-join-room", { roomId: room._id, targetId: incomingCall.callerId });
    // Offer will arrive via socket — handled in effect below
    setIncomingCall(null);
  }, [incomingCall, getUserMedia, createPeerConnection, socket, room]);

  // Auto-answer path (receiver accepted from IncomingCallModal)
  useEffect(() => {
    if (!isOpen || !room) return;
    if (!acceptedIncoming?.callerId || !acceptedIncoming?.callType) return;
    if (callState !== "idle") return;

    (async () => {
      setCallState("connected");
      setCallType(acceptedIncoming.callType);
      callIdRef.current = acceptedIncoming.callId || null;

      const stream = await getUserMedia(acceptedIncoming.callType);
      if (!stream) {
        cleanup();
        onClose();
        return;
      }

      createPeerConnection(acceptedIncoming.callerId);
      if (socket) {
        socket.emit("call:user-join-room", { roomId: room._id, targetId: acceptedIncoming.callerId });
      }
    })();
  }, [isOpen, room?._id, acceptedIncoming?.callerId, acceptedIncoming?.callType, acceptedIncoming?.callId, callState, getUserMedia, createPeerConnection, socket]);

  // ── End call ──────────────────────────────────────────────────────────────
  const endCall = useCallback(() => {
    if (socket && room) socket.emit("call:end", { roomId: room._id, callId: callIdRef.current, targetId: receiverId || null });
    if (callIdRef.current) {
      api.patch(`/calls/${callIdRef.current}`, { status: "ended" }).catch(() => {});
    }
    cleanup();
    onClose();
  }, [socket, room, receiverId, onClose]);

  const cleanup = () => {
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    screenStreamRef.current?.getTracks().forEach((t) => t.stop());
    Object.values(peersRef.current).forEach((pc) => pc.close());
    peersRef.current = {};
    localStreamRef.current  = null;
    screenStreamRef.current = null;
    setCallState("idle");
    setParticipants([]);
    setIsSharing(false);
    setIsMuted(false);
    setIsCamOff(false);
    callIdRef.current = null;
    setShowCanvas(false);
    setShowTerminal(false);
  };

  // ── Toggle mute ────────────────────────────────────────────────────────────
  const toggleMute = () => {
    const track = localStreamRef.current?.getAudioTracks()[0];
    if (track) { track.enabled = !track.enabled; setIsMuted(!track.enabled); }
    if (socket) {
      socket.emit("call:media-toggle", {
        roomId: room?._id,
        targetId: receiverId || null,
        type: "audio",
        enabled: track ? track.enabled : true
      });
    }
  };

  // ── Voice Intelligence Logic ─────────────────────────────────────────────
  const toggleSTT = useCallback(() => {
    if (sttEnabled) {
      recognitionRef.current?.stop();
      setSttEnabled(false);
      setSubtitles("");
    } else {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechRecognition) return toast.error("Speech Recognition not supported in this browser");

      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = "en-US";

      rec.onresult = (event) => {
        let result = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          result += event.results[i][0].transcript;
        }
        if (translateVoice) {
          setSubtitles(`[${targetLang}] Translating: ${result}...`);
        } else {
          setSubtitles(result);
        }
      };

      rec.onerror = () => setSttEnabled(false);
      rec.onend   = () => { if (sttEnabled) rec.start(); };
      rec.start();
      recognitionRef.current = rec;
      setSttEnabled(true);
    }
  }, [sttEnabled, translateVoice, targetLang]);

  const toggleEnhancement = () => {
    setIsEnhanced(!isEnhanced);
    toast.success(isEnhanced ? "Voice enhancement disabled" : "Voice enhancement enabled");
  };

  const toggleNoiseSuppression = () => {
    setIsNoiseSuppressed(!isNoiseSuppressed);
    toast.success(isNoiseSuppressed ? "Noise cancellation disabled" : "Noise cancellation enabled");
  };

  // ── Toggle camera ──────────────────────────────────────────────────────────
  const toggleCamera = () => {
    (async () => {
      const track = await ensureLocalVideoTrack();
      if (!track) return;
      track.enabled = !track.enabled;
      setIsCamOff(!track.enabled);
      
      if (socket) {
        socket.emit("call:media-toggle", {
          roomId: room?._id,
          targetId: receiverId || null,
          type: "video",
          enabled: track.enabled
        });
      }
    })();
  };

  // ── Screen share ───────────────────────────────────────────────────────────
  const toggleScreenShare = async () => {
    if (isSharing) {
      screenStreamRef.current?.getTracks().forEach((t) => t.stop());
      // Restore camera track to all peers
      const camTrack = localStreamRef.current?.getVideoTracks()[0];
      if (camTrack) {
        Object.values(peersRef.current).forEach((pc) => {
          const sender = pc.getSenders().find((s) => s.track?.kind === "video");
          sender?.replaceTrack(camTrack);
        });
      }
      setIsSharing(false);
      if (socket) {
        socket.emit("call:screenshare-toggle", { roomId: room?._id, targetId: receiverId || null, isSharing: false });
      }
    } else {
      try {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        screenStreamRef.current = screenStream;
        const screenTrack = screenStream.getVideoTracks()[0];

        Object.values(peersRef.current).forEach((pc) => {
          const sender = pc.getSenders().find((s) => s.track?.kind === "video");
          sender?.replaceTrack(screenTrack);
        });

        if (localVideoRef.current) localVideoRef.current.srcObject = screenStream;
        screenTrack.onended = () => toggleScreenShare();
        setIsSharing(true);
        if (socket) {
          socket.emit("call:screenshare-toggle", { roomId: room?._id, targetId: receiverId || null, isSharing: true });
        }
      } catch {
        toast.error("Screen sharing cancelled or not supported");
      }
    }
  };

  // ── Socket event handlers ──────────────────────────────────────────────────
  useEffect(() => {
    if (!socket || !room) return;

    const onIncoming = ({ callerId, callerName, callType }) => {
      if (callState === "idle") {
        setIncomingCall({ callerId, callerName, callType });
        setCallState("ringing");
      }
    };

    const onUserJoined = async ({ socketId, userId }) => {
      if (!localStreamRef.current) return;
      const pc    = createPeerConnection(userId);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      socket.emit("call:offer", { target: userId, offer, callerId: user?._id });
    };

    const onOffer = async ({ offer, callerId }) => {
      const pc     = createPeerConnection(callerId);
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit("call:answer", { target: callerId, answer, callerId: user?._id });
    };

    const onAnswer = async ({ answer, callerId }) => {
      const pc = peersRef.current[callerId];
      if (pc) await pc.setRemoteDescription(new RTCSessionDescription(answer));
    };

    const onIce = async ({ candidate, senderId }) => {
      const pc = peersRef.current[senderId];
      if (pc && candidate) await pc.addIceCandidate(new RTCIceCandidate(candidate));
    };

    const onMediaToggle = ({ userId, type, enabled }) => {
      if (type === "video") {
        setParticipants(prev => prev.map(p => p.id === userId ? { ...p, isCamOff: !enabled } : p));
      }
    };

    const onScreenToggle = ({ userId, isSharing }) => {
      setParticipants(prev => prev.map(p => p.id === userId ? { ...p, isSharing } : p));
    };

    const onRejected = () => { toast("Call rejected"); cleanup(); };
    const onEnded    = () => { toast("Call ended"); cleanup(); onClose(); };

    socket.on("call:incoming",      onIncoming);
    socket.on("call:user-joined",   onUserJoined);
    socket.on("call:offer",         onOffer);
    socket.on("call:answer",        onAnswer);
    socket.on("call:ice-candidate", onIce);
    socket.on("call:media-toggle",  onMediaToggle);
    socket.on("call:screenshare-toggle", onScreenToggle);
    socket.on("call:rejected",      onRejected);
    socket.on("call:ended",         onEnded);

    return () => {
      socket.off("call:incoming",      onIncoming);
      socket.off("call:user-joined",   onUserJoined);
      socket.off("call:offer",         onOffer);
      socket.off("call:answer",        onAnswer);
      socket.off("call:ice-candidate", onIce);
      socket.off("call:media-toggle",  onMediaToggle);
      socket.off("call:screenshare-toggle", onScreenToggle);
      socket.off("call:rejected",      onRejected);
      socket.off("call:ended",         onEnded);
    };
  }, [socket, room, callState, createPeerConnection, user?._id, onClose]);

  // Cleanup on unmount
  useEffect(() => () => cleanup(), []);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-surface-800 rounded-3xl border border-surface-600 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-surface-600">
          <div>
            <h2 className="font-bold text-gray-100 text-lg">
              {callState === "ringing" ? "📞 Incoming Call" : callType === "video" ? "📹 Video Call" : "📞 Voice Call"}
            </h2>
            <p className="text-gray-500 text-sm">{room?.name}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${callState === "connected" ? "bg-green-400 animate-pulse" : "bg-gray-500"}`} />
            <span className="text-xs text-gray-500 capitalize">{callState}</span>
          </div>
        </div>

        {/* ── Idle state: Start call ── */}
        {callState === "idle" && (
          <div className="flex-1 flex flex-col items-center justify-center gap-6 p-8">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-accent to-brand-teal flex items-center justify-center text-3xl shadow-lg">
              📞
            </div>
            <div className="text-center">
              <h3 className="text-xl font-semibold text-gray-100 mb-1">Start a Call</h3>
              <p className="text-gray-500">Connect with people in {room?.name}</p>
            </div>
            <div className="flex gap-4">
              <button
                onClick={() => startCall("audio")}
                className="flex items-center gap-2 bg-surface-700 hover:bg-surface-600 border border-surface-500 text-gray-200 px-6 py-3 rounded-2xl font-medium transition-all"
              >
                <svg className="w-5 h-5 text-brand-teal" fill="currentColor" viewBox="0 0 24 24"><path d="M6.62 10.79c1.44 2.83 3.76 5.15 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.24.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/></svg>
                Voice Call
              </button>
              <button
                onClick={() => startCall("video")}
                className="flex items-center gap-2 bg-accent hover:bg-accent-hover text-white px-6 py-3 rounded-2xl font-medium transition-all shadow-lg shadow-accent/20"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z"/></svg>
                Video Call
              </button>
            </div>
          </div>
        )}

        {/* ── Ringing state: Incoming call ── */}
        {callState === "ringing" && incomingCall && (
          <div className="flex-1 flex flex-col items-center justify-center gap-6 p-8">
            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-brand-teal to-accent flex items-center justify-center text-4xl animate-pulse shadow-xl">
              📞
            </div>
            <div className="text-center">
              <h3 className="text-2xl font-bold text-gray-100 mb-1">{incomingCall.callerName}</h3>
              <p className="text-gray-400">{incomingCall.callType === "video" ? "Video Call" : "Voice Call"} incoming...</p>
            </div>
            <div className="flex gap-6">
              <button
                onClick={() => { setCallState("idle"); setIncomingCall(null); socket?.emit("call:reject", { roomId: room._id, callerId: incomingCall.callerId, callId: callIdRef.current || null }); }}
                className="w-16 h-16 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center transition-colors shadow-lg"
              >
                <svg className="w-7 h-7 text-white rotate-135" fill="currentColor" viewBox="0 0 24 24"><path d="M6.62 10.79c1.44 2.83 3.76 5.15 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.24.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/></svg>
              </button>
              <button
                onClick={acceptCall}
                className="w-16 h-16 rounded-full bg-green-500 hover:bg-green-600 flex items-center justify-center transition-colors shadow-lg"
              >
                <svg className="w-7 h-7 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M6.62 10.79c1.44 2.83 3.76 5.15 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.24.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/></svg>
              </button>
            </div>
            <div className="flex gap-3 mt-2">
              <span className="text-red-400 text-sm">✕ Decline</span>
              <span className="text-gray-500 text-sm">·</span>
              <span className="text-green-400 text-sm">✓ Accept</span>
            </div>
          </div>
        )}

        {/* ── Calling: connecting... ── */}
        {callState === "calling" && (
          <div className="flex-1 flex flex-col items-center justify-center gap-6 p-8">
            <div className="w-20 h-20 rounded-full border-4 border-accent border-t-transparent animate-spin" />
            <p className="text-gray-300 text-lg">Calling {room?.name}...</p>
            <button onClick={endCall} className="bg-red-500 hover:bg-red-600 text-white px-6 py-3 rounded-2xl font-medium transition-colors">
              Cancel
            </button>
          </div>
        )}

        {/* ── Connected: Video grid ── */}
        {callState === "connected" && (
          <div className="flex-1 flex flex-col min-h-0 bg-black">
            <div 
              ref={videoContainerRef} 
              className={`flex-1 grid gap-2 p-2 relative transition-all duration-500 overflow-y-auto no-scrollbar ${
                participants.some(p => p.isSharing) || isSharing
                  ? "grid-cols-1" 
                  : participants.length > 2 ? "grid-cols-2" : "grid-cols-1 sm:grid-cols-2"
              }`}
            >
              {/* Local video */}
              <div className={`relative bg-surface-900 rounded-2xl overflow-hidden group transition-all duration-500 ${isSharing ? "h-[60vh] z-10" : "aspect-video"}`}>
                <video 
                  ref={(el) => {
                    localVideoRef.current = el;
                    if (el && localStreamRef.current) {
                      el.srcObject = localStreamRef.current;
                    }
                  }} 
                  autoPlay muted playsInline className="w-full h-full object-cover" 
                />
                <button
                  type="button"
                  onClick={() => toggleFullscreen(localVideoRef.current)}
                  className="absolute top-3 right-3 bg-black/60 hover:bg-black/80 text-white w-8 h-8 flex items-center justify-center rounded-xl backdrop-blur-md opacity-0 group-hover:opacity-100 transition-all z-20"
                  title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
                >
                  {isFullscreen ? "🗗" : "🗖"}
                </button>
                <div className="absolute bottom-3 left-3 flex items-center gap-2 bg-black/60 text-white text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-lg backdrop-blur-md z-20 border border-white/5">
                  <span className={`w-1.5 h-1.5 rounded-full ${isCamOff ? "bg-red-500" : "bg-brand-teal"}`} />
                  You {isSharing ? "· 🖥 Sharing Screen" : ""}
                </div>
                {isCamOff && !isSharing && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-surface-800 gap-3">
                    <div className="w-16 h-16 rounded-full bg-surface-700 flex items-center justify-center text-2xl shadow-xl">👤</div>
                    <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Camera Off</span>
                  </div>
                )}
              </div>

              {/* Remote participants */}
              {participants.map((p) => (
                <div 
                  key={p.id} 
                  className={`relative bg-surface-900 rounded-2xl overflow-hidden group transition-all duration-500 ${p.isSharing ? "h-[60vh] z-10" : "aspect-video"}`}
                >
                  <video
                    ref={(el) => { p.videoRef.current = el; if (el && p.stream) el.srcObject = p.stream; }}
                    autoPlay playsInline className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => toggleFullscreen(p.videoRef.current)}
                    className="absolute top-3 right-3 bg-black/60 hover:bg-black/80 text-white w-8 h-8 flex items-center justify-center rounded-xl backdrop-blur-md opacity-0 group-hover:opacity-100 transition-all z-20"
                    title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
                  >
                    {isFullscreen ? "🗗" : "🗖"}
                  </button>
                  <div className="absolute bottom-3 left-3 flex items-center gap-2 bg-black/60 text-white text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-lg backdrop-blur-md z-20 border border-white/5">
                    <span className={`w-1.5 h-1.5 rounded-full ${p.isCamOff ? "bg-red-500" : "bg-accent"}`} />
                    Participant {p.isSharing ? "· 🖥 Sharing Screen" : ""}
                  </div>
                  {p.isCamOff && !p.isSharing && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-surface-800 gap-3">
                      <div className="w-16 h-16 rounded-full bg-surface-700 flex items-center justify-center text-2xl shadow-xl">👤</div>
                      <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Cam Off</span>
                    </div>
                  )}
                </div>
              ))}

              {participants.length === 0 && !isSharing && (
                <div className="flex flex-col items-center justify-center bg-surface-900/40 border border-dashed border-white/5 rounded-2xl aspect-video gap-3">
                  <div className="w-10 h-10 rounded-full border-2 border-white/5 border-t-white/20 animate-spin" />
                  <p className="text-gray-500 text-[11px] font-bold uppercase tracking-widest">Waiting for remote orbit...</p>
                </div>
              )}
            </div>

            {/* Subtitles Overlay */}
            {(sttEnabled || subtitles) && (
              <div className="absolute bottom-32 left-1/2 -translate-x-1/2 w-full max-w-2xl px-4 z-20">
                <div className="bg-black/60 backdrop-blur-md border border-white/10 rounded-xl p-3 text-center">
                  <p className="text-white text-sm font-medium animate-pulse-slow">
                    {subtitles || "Listening..."}
                  </p>
                </div>
              </div>
            )}

            {/* AI Call Controls */}
            <div className="flex items-center justify-center gap-2 px-6 py-2 bg-surface-900 border-t border-surface-800">
               <button
                onClick={toggleSTT}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${sttEnabled ? "bg-accent/20 text-accent border border-accent/30" : "text-gray-500 hover:text-gray-300"}`}
              >
                <span>🎙️</span> {sttEnabled ? "Subtitles ON" : "Subtitles"}
              </button>
              <button
                onClick={() => setTranslateVoice(!translateVoice)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${translateVoice ? "bg-brand-teal/20 text-brand-teal border border-brand-teal/30" : "text-gray-500 hover:text-gray-300"}`}
              >
                <span>🌐</span> {translateVoice ? `Translating to ${targetLang}` : "Auto-Translate"}
              </button>
              <button
                onClick={toggleNoiseSuppression}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${isNoiseSuppressed ? "bg-yellow-500/20 text-yellow-500 border border-yellow-500/30" : "text-gray-500 hover:text-gray-300"}`}
              >
                <span>🔇</span> Noise Cancel
              </button>
              <button
                onClick={toggleEnhancement}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${isEnhanced ? "bg-purple-500/20 text-purple-500 border border-purple-500/30" : "text-gray-500 hover:text-gray-300"}`}
              >
                <span>🔉</span> Enhance
              </button>
            </div>

            {/* Controls */}
            <div className="flex items-center justify-center gap-4 px-6 py-5 bg-surface-900/80 border-t border-surface-700">
              <button
                onClick={toggleMute}
                className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${isMuted ? "bg-red-500 text-white" : "bg-surface-700 text-gray-200 hover:bg-surface-600"}`}
                title={isMuted ? "Unmute" : "Mute"}
              >
                {isMuted ? (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                    <line x1="3" y1="3" x2="21" y2="21" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                  </svg>
                )}
              </button>

              {callType === "video" && (
                <button
                  onClick={toggleCamera}
                  className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${isCamOff ? "bg-red-500 text-white" : "bg-surface-700 text-gray-200 hover:bg-surface-600"}`}
                  title={isCamOff ? "Camera on" : "Camera off"}
                >
                  {isCamOff ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      <line x1="3" y1="3" x2="21" y2="21" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                  )}
                </button>
              )}

              <button
                onClick={toggleScreenShare}
                className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${isSharing ? "bg-accent text-white" : "bg-surface-700 text-gray-200 hover:bg-surface-600"}`}
                title={isSharing ? "Stop sharing" : "Share screen"}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </button>

              {isSharing && (
                <button
                  onClick={() => toggleFullscreen(videoContainerRef.current)}
                  className="w-12 h-12 rounded-full flex items-center justify-center transition-all bg-surface-700 text-gray-200 hover:bg-surface-600"
                  title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
                >
                  {isFullscreen ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 9L4 4m0 0l5 0m-5 0l0 5m11 0l5-5m0 0l-5 0m5 0l0 5m-5 11l5 5m0 0l-5 0m5 0l0-5m-11 0l-5 5m0 0l5 0m-5 0l0-5" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                    </svg>
                  )}
                </button>
              )}

              <button
                onClick={() => setShowCanvas(true)}
                className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${showCanvas ? "bg-rose-500 text-white" : "bg-surface-700 text-gray-200 hover:bg-surface-600"}`}
                title="Open Canvas"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                </svg>
              </button>

              <button
                onClick={() => setShowTerminal(true)}
                className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${showTerminal ? "bg-indigo-500 text-white" : "bg-surface-700 text-gray-200 hover:bg-surface-600"}`}
                title="Open Terminal"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
                </svg>
              </button>

              <button
                onClick={endCall}
                className="w-14 h-14 rounded-full bg-red-500 hover:bg-red-600 text-white flex items-center justify-center transition-all shadow-lg shadow-red-500/20"
                title="End call"
              >
                <svg className="w-7 h-7" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M6.62 10.79c1.44 2.83 3.76 5.15 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.24.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z" transform="rotate(135 12 12)" />
                </svg>
              </button>
            </div>
          </div>
        )}

        {/* Close button (when idle or after call) */}
        {(callState === "idle" || callState === "ended") && (
          <div className="px-6 pb-5 flex justify-center">
            <button onClick={onClose} className="btn-ghost border border-surface-500 px-6 py-2">Close</button>
          </div>
        )}
      </div>

      <WhiteboardPanel
        isOpen={showCanvas}
        onClose={() => setShowCanvas(false)}
        roomId={room?._id}
      />
      <CodeEditorPanel
        isOpen={showTerminal}
        onClose={() => setShowTerminal(false)}
        roomId={room?._id}
      />
    </div>
  );
}
