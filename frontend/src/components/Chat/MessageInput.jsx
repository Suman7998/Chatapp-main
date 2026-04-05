import { useState, useRef, useEffect } from "react";
import FileUpload from "./FileUpload";

export default function MessageInput({ onSend, onTyping, replyTo, onCancelReply, disabled }) {
  const [text, setText] = useState("");
  const [pendingFile, setPendingFile] = useState(null);
  const [selfDestruct, setSelfDestruct] = useState(null);
  const textareaRef = useRef(null);
  const MAX = 2000;

  useEffect(() => {
    if (replyTo) textareaRef.current?.focus();
  }, [replyTo]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 160) + "px";
  }, [text]);

  const handleChange = (e) => {
    if (e.target.value.length > MAX) return;
    setText(e.target.value);
    onTyping?.();
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const handleSend = () => {
    if (disabled) return;
    
    const replyId = replyTo?._id || replyTo?.id || null;

    if (pendingFile) {
      onSend(pendingFile.fileName || "File", replyId, pendingFile.fileUrl, pendingFile.messageType, selfDestruct);
      setPendingFile(null);
      setSelfDestruct(null);
      onCancelReply?.();
      return;
    }

    const trimmed = text.trim();
    if (!trimmed) return;

    onSend(trimmed, replyId, null, null, selfDestruct);
    setText("");
    setSelfDestruct(null);
    onCancelReply?.();
    textareaRef.current?.focus();
  };

  const remaining = MAX - text.length;
  const nearLimit  = remaining < 100;
  const canSend    = !disabled && (text.trim().length > 0 || !!pendingFile);

  return (
    <div className="px-6 pb-6 pt-2">
      {/* Reply preview - High-Fidelity Floating Bar */}
      {replyTo && (
        <div className="flex items-center gap-4 mb-3 px-6 py-4 bg-accent/15 backdrop-blur-3xl rounded-[1.5rem] border border-accent/30 animate-slide-up shadow-2xl shadow-accent/10 border-l-4 border-l-accent">
          <div className="flex-1 min-w-0">
            <p className="text-[10px] uppercase font-black tracking-[0.2em] text-accent/80 mb-1">Replying to {replyTo.sender?.username}</p>
            <p className="text-[13px] text-gray-100 truncate leading-relaxed font-semibold italic opacity-90">"{replyTo.content}"</p>
          </div>
          <button onClick={onCancelReply} className="w-9 h-9 flex items-center justify-center rounded-xl bg-accent/10 hover:bg-accent/20 text-accent transition-all duration-300">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      {/* Pending file preview - Professional Frost Overlay */}
      {pendingFile && (
        <div className="flex items-center gap-4 mb-3 px-6 py-4 bg-white/[0.03] backdrop-blur-3xl rounded-[1.5rem] border border-white/10 animate-slide-up shadow-2xl">
          <div className="w-12 h-12 rounded-2xl bg-white/[0.05] border border-white/10 flex items-center justify-center shadow-inner group-hover:border-accent/40 transition-colors">
            {pendingFile.messageType === "image" ? (
              <svg className="w-6 h-6 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            ) : (
              <svg className="w-6 h-6 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
              </svg>
            )}
          </div>
          <div className="flex-1 min-w-0">
             <p className="text-[10px] uppercase font-black tracking-[0.2em] text-gray-500 mb-1">Queue for transmission</p>
             <p className="text-sm text-gray-100 truncate font-bold">{pendingFile.fileName}</p>
          </div>
          <button onClick={() => setPendingFile(null)} className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-white/5 text-gray-400 hover:text-white transition-all duration-300">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      <div className="group relative flex items-end gap-3 p-2 bg-[#12141a]/60 backdrop-blur-3xl border border-white/5 rounded-[2.5rem] shadow-2xl focus-within:border-accent/40 focus-within:shadow-[0_0_50px_-12px_rgba(var(--accent-rgb),0.3)] transition-all duration-700 animate-in fade-in slide-in-from-bottom-2">
        <div className="flex items-center pl-2">
           <FileUpload onFileUploaded={(d) => { setPendingFile(d); textareaRef.current?.focus(); }} disabled={disabled || !!pendingFile} />
        </div>
        
        <textarea
          ref={textareaRef}
          value={text}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder={disabled ? "Access Restricted…" : pendingFile ? "Add a caption or send…" : "Compose a message…"}
          disabled={disabled}
          rows={1}
          className="flex-1 bg-transparent text-white placeholder-gray-600 text-[15px] font-medium py-3.5 px-2 resize-none outline-none leading-normal min-h-[48px] max-h-48 focus-visible:ring-0 focus-visible:ring-offset-0 disabled:opacity-50"
        />

        <div className="flex items-center gap-2 pr-2.5">
          {nearLimit && text.length > 0 && (
            <div className={`px-2.5 py-1 rounded-full backdrop-blur-xl bg-white/[0.03] border border-white/10 text-[9px] font-black uppercase tracking-tighter self-center animate-in zoom-in shadow-lg ${remaining < 20 ? "text-red-500" : "text-gray-400"}`}>
              {remaining}
            </div>
          )}

          <button
            type="button"
            onClick={() => setSelfDestruct(selfDestruct ? null : 300)}
            className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-all duration-500 group/destruct ${
              selfDestruct 
                ? "bg-red-500/10 text-red-500 border border-red-500/30 shadow-[0_0_20px_-5px_rgba(239,68,68,0.4)]" 
                : "text-gray-500 hover:text-white hover:bg-white/5 border border-transparent"
            }`}
            title={selfDestruct ? `Ephemeral Mode: ${selfDestruct/60}m` : "Activate Ghost Mode"}
          >
            {selfDestruct ? (
              <svg className="w-5 h-5 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            ) : (
              <svg className="w-5 h-5 opacity-60 group-hover/destruct:opacity-100 transition-opacity" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            )}
          </button>

          <button 
            onClick={handleSend} 
            disabled={!canSend} 
            className="group/send relative w-12 h-12 flex items-center justify-center rounded-[1.5rem] bg-accent hover:bg-accent-hover disabled:bg-gray-800 disabled:opacity-40 transition-all duration-500 shadow-xl shadow-accent/20 hover:shadow-accent/50 active:scale-95 overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/10 to-white/0 translate-x-[-100%] group-hover/send:translate-x-[100%] transition-transform duration-1000" />
            <svg className="w-5 h-5 text-white group-hover/send:translate-x-0.5 group-hover/send:-translate-y-0.5 transition-all duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
