/**
 * Real-time Collaborative Code Editor
 * Features: Socket sync, language selection, auto-save
 */
import { useState, useEffect, useRef, useCallback } from "react";
import { useSocket } from "../../context/SocketContext";
import toast from "react-hot-toast";

const LANGUAGES = [
  { id: "javascript", name: "JavaScript", icon: "js" },
  { id: "python",     name: "Python",     icon: "py" },
  { id: "html",       name: "HTML",       icon: "html" },
  { id: "css",        name: "CSS",        icon: "css" },
  { id: "sql",        name: "SQL",        icon: "sql" },
];

export default function CodeEditorPanel({ isOpen, onClose, roomId }) {
  const [code, setCode]         = useState("// Start coding here...\n\nfunction hello() {\n  return 'world';\n}");
  const [lang, setLang]         = useState("javascript");
  const [isTyping, setIsTyping] = useState(false);
  const { socket } = useSocket();
  const textareaRef = useRef(null);

  // Sync code with others
  useEffect(() => {
    if (!socket || !isOpen) return;

    const onCodeUpdate = ({ content, language }) => {
      if (!isTyping) {
        setCode(content);
        if (language) setLang(language);
      }
    };

    socket.on("code:update", onCodeUpdate);
    return () => socket.off("code:update", onCodeUpdate);
  }, [socket, isOpen, isTyping]);

  const handleChange = (e) => {
    const val = e.target.value;
    setCode(val);
    setIsTyping(true);
    socket?.emit("code:update", { roomId, content: val, language: lang });

    // Reset typing status after a delay
    setTimeout(() => setIsTyping(false), 2000);
  };

  const handleLangChange = (newLang) => {
    setLang(newLang);
    socket?.emit("code:update", { roomId, content: code, language: newLang });
  };

  const copyCode = () => {
    navigator.clipboard.writeText(code);
    toast.success("Code copied to clipboard");
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-surface-900/95 backdrop-blur-md animate-fade-in">
      {/* Toolbar */}
      <div className="flex items-center gap-4 px-6 py-4 bg-surface-800 border-b border-surface-600 flex-wrap">
        <div className="flex items-center gap-3 mr-4">
          <div className="p-2 bg-accent/20 rounded-xl">
            <span className="text-xl">💻</span>
          </div>
          <div>
            <h2 className="text-sm font-bold text-gray-100">Live Code Editor</h2>
            <p className="text-[10px] text-gray-500">Real-time collaborative editing</p>
          </div>
        </div>

        {/* Language selector */}
        <div className="flex gap-1.5 p-1 bg-surface-700/50 rounded-xl border border-surface-600">
          {LANGUAGES.map((l) => (
            <button
              key={l.id}
              onClick={() => handleLangChange(l.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                lang === l.id ? "bg-accent text-white shadow-lg" : "text-gray-400 hover:text-gray-200"
              }`}
            >
              {l.name}
            </button>
          ))}
        </div>

        <div className="ml-auto flex items-center gap-3">
          <button onClick={copyCode} className="btn-ghost text-xs gap-2 border border-surface-600 px-4 py-2">
            <span>📋</span> Copy
          </button>
          <button onClick={onClose} className="btn-ghost text-xs bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/20 px-4 py-2">
            ✕ Exit Editor
          </button>
        </div>
      </div>

      {/* Editor Body */}
      <div className="flex-1 relative font-mono text-sm">
         {/* Line Numbers Mock */}
         <div className="absolute left-0 top-0 bottom-0 w-12 bg-surface-800/50 border-r border-surface-700 flex flex-col items-center pt-4 text-[10px] text-gray-600 select-none">
           {Array.from({ length: 40 }).map((_, i) => (
             <div key={i} className="h-[21px]">{i + 1}</div>
           ))}
         </div>

         <textarea
            ref={textareaRef}
            value={code}
            onChange={handleChange}
            spellCheck="false"
            className="absolute inset-0 left-12 w-[calc(100%-48px)] h-full bg-transparent text-gray-300 p-4 resize-none outline-none leading-[21px] whitespace-pre overflow-auto scrollbar-thin"
            autoFocus
            style={{ tabSize: 2 }}
            onKeyDown={(e) => {
              if (e.key === "Tab") {
                e.preventDefault();
                const start = e.target.selectionStart;
                const end = e.target.selectionEnd;
                const newVal = code.substring(0, start) + "  " + code.substring(end);
                setCode(newVal);
                setTimeout(() => {
                  e.target.selectionStart = e.target.selectionEnd = start + 2;
                }, 0);
              }
            }}
         />

         {/* Presence Toast (Heuristic) */}
         {isTyping && (
           <div className="absolute bottom-6 right-6 px-3 py-1.5 bg-accent/90 rounded-full text-[10px] text-white shadow-xl animate-bounce">
             Editing live...
           </div>
         )}
      </div>

      {/* Footer Info */}
      <div className="bg-surface-800 border-t border-surface-700 px-6 py-2 flex items-center justify-between">
        <div className="flex gap-4 text-[10px] text-gray-500 uppercase tracking-widest">
          <span>UTF-8</span>
          <span>{lang}</span>
          <span>Tab Size: 2</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
          <span className="text-[10px] text-gray-500">Connected to Cloud Sync</span>
        </div>
      </div>
    </div>
  );
}
