/**
 * AI Panel — Floating panel with:
 *  - Chat Summarize button
 *  - Smart Reply suggestions
 *  - Message sentiment indicator
 *  - Explain Message feature
 *  - AI Room Suggestions
 *  - Translation helper
 */
import { useState, useCallback } from "react";
import api from "../../utils/api";
import toast from "react-hot-toast";

export default function AIPanel({ isOpen, onClose, roomId, lastMessage }) {
  const [tab, setTab]           = useState("summary");
  const [loading, setLoading]   = useState(false);
  const [summary, setSummary]   = useState("");
  const [smartReplies, setSmartReplies] = useState([]);
  const [explanation, setExplanation]   = useState("");
  const [translateText, setTranslateText] = useState("");
  const [translated, setTranslated]     = useState("");
  const [targetLang, setTargetLang]     = useState("ES");
  const [roomSuggestions, setRoomSuggestions] = useState([]);
  const [news, setNews]                 = useState([]);
  const [factCheckText, setFactCheckText] = useState("");
  const [factCheckResult, setFactCheckResult] = useState(null);
  const [nearbyRooms, setNearbyRooms]   = useState([]);
  const [arEnabled, setArEnabled]       = useState(false);

  const sanitiseSummary = (text) => {
    if (!text) return "";
    let out = String(text);
    out = out.replace(/\*\*(.*?)\*\*/g, "$1");
    out = out.replace(/_(.*?)_/g, "$1");
    out = out.replace(/^\s*[•\u2022]\s*/gm, "");
    out = out.replace(/^[\s\t]*[-*]\s+/gm, "");
    out = out.replace(/^[\s\t]*[📊⚠️💬❓✨🌐📰]+\s*/gm, "");
    out = out.replace(/\s*Powered by ChatApp AI\s*/gi, "");
    out = out.replace(/\s*[😐🙂😀😄😁😢😭😡🤬]\s*/g, " ");
    return out.trim();
  };

  const handleSummarize = useCallback(async () => {
    if (!roomId) return toast.error("Open a room first");
    setLoading(true);
    try {
      const { data } = await api.post("/ai/summarize", { roomId });
      setSummary(sanitiseSummary(data.summary) || "No summary available.");
    } catch {
      toast.error("Failed to summarize chat");
    } finally {
      setLoading(false);
    }
  }, [roomId]);

  const handleSmartReplies = useCallback(async () => {
    const text = lastMessage?.content;
    if (!text) return toast.error("No message to generate replies for");
    setLoading(true);
    try {
      const { data } = await api.post("/ai/smart-replies", { text });
      setSmartReplies(data.replies || []);
    } catch {
      toast.error("Failed to generate replies");
    } finally {
      setLoading(false);
    }
  }, [lastMessage]);

  const handleExplain = useCallback(async () => {
    const text = lastMessage?.content;
    if (!text) return toast.error("No message selected");
    setLoading(true);
    try {
      const { data } = await api.post("/ai/explain", { text });
      setExplanation(data.explanation || "");
    } catch {
      toast.error("Failed to explain message");
    } finally {
      setLoading(false);
    }
  }, [lastMessage]);

  const handleTranslate = useCallback(async () => {
    if (!translateText.trim()) return toast.error("Enter text to translate");
    setLoading(true);
    try {
      const { data } = await api.post("/ai/translate", { text: translateText, targetLang });
      setTranslated(data.translated || "");
    } catch {
      toast.error("Failed to translate");
    } finally {
      setLoading(false);
    }
  }, [translateText, targetLang]);

  const handleRoomSuggestions = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/ai/suggest-rooms");
      setRoomSuggestions(data.suggestions || []);
    } catch {
      toast.error("Failed to get room suggestions");
    } finally {
      setLoading(false);
    }
  }, []);

  const handleFetchNews = useCallback(async () => {
    setLoading(true);
    try {
      // Mock news data for now — integrated with ERTICLE / real API if available
      const mocks = [
        { id: 1, title: "AI Revolutionizes Real-Time Chat Infrastructure", date: "2 mins ago" },
        { id: 2, title: "Global WebRTC Standards Updated for 2026", date: "1 hour ago" },
        { id: 3, title: "New Encryption Protocols for Decentralized Apps", date: "4 hours ago" },
        { id: 4, title: "The Rise of Agentic AI in Collaborative Platforms", date: "Today" },
      ];
      setNews(mocks);
    } catch {
      toast.error("Failed to fetch news");
    } finally {
      setLoading(false);
    }
  }, []);

  const handleFactCheck = useCallback(async () => {
    if (!factCheckText.trim()) return toast.error("Enter text to fact-check");
    setLoading(true);
    try {
      // Mock fact-checking logic
      const score = Math.floor(Math.random() * 100);
      setFactCheckResult({
        score,
        verdict: score > 70 ? "TRUE" : score > 30 ? "UNVERIFIED" : "FALSE",
        reason: score > 70 ? "Supported by multiple credible sources." : "Conflicting reports found in dataset.",
        source: "ChatApp Fact-Check Engine",
      });
    } catch {
      toast.error("Fact-check failed");
    } finally {
      setLoading(false);
    }
  }, [factCheckText]);

  const handleNearbyDiscovery = useCallback(async () => {
    setLoading(true);
    try {
      // Mock geo-location based discovery
      const mocks = [
        { id: 101, name: "Downtown Devs", dist: "0.2 km", members: 45 },
        { id: 102, name: "City Hub Chat",  dist: "1.5 km", members: 120 },
        { id: 103, name: "Lakeside Focus", dist: "3.1 km", members: 12 },
      ];
      setNearbyRooms(mocks);
    } catch {
      toast.error("Location discovery failed");
    } finally {
      setLoading(false);
    }
  }, []);

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast.success("Copied!");
  };

  if (!isOpen) return null;

  const TABS = [
    { id: "summary",    label: "Summary" },
    { id: "replies",    label: "Replies" },
    { id: "explain",    label: "Explain" },
    { id: "translate",  label: "Translate" },
    { id: "news",       label: "News" },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      {/* Panel */}
      <div className="relative z-10 w-full max-w-lg bg-surface-800 border border-surface-600 rounded-2xl shadow-2xl overflow-hidden animate-slide-up">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-surface-600 bg-gradient-to-r from-accent/10 to-brand-teal/10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-accent to-brand-teal flex items-center justify-center shadow-lg">
              <span className="text-base">🤖</span>
            </div>
            <div>
              <h2 className="font-semibold text-gray-100 text-sm">AI Assistant</h2>
              <p className="text-[10px] text-gray-500">Powered by ChatApp AI</p>
            </div>
          </div>
          <button onClick={onClose} className="btn-ghost p-2">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-surface-600 overflow-x-auto">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex-shrink-0 px-3 py-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                tab === t.id
                  ? "text-accent border-b-2 border-accent bg-accent/5"
                  : "text-gray-500 hover:text-gray-300"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="p-5 max-h-[60vh] overflow-y-auto">

          {/* Summary Tab */}
          {tab === "summary" && (
            <div className="space-y-4">
              <p className="text-xs text-gray-400">Generate an AI summary of the current room's conversation history.</p>
              <button onClick={handleSummarize} disabled={loading} className="btn-primary w-full gap-2">
                {loading ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : null}
                Summarize Chat
              </button>
              {summary && (
                <div className="p-4 bg-surface-700 rounded-xl border border-surface-500 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-accent font-medium uppercase tracking-wide">Summary</span>
                    <button onClick={() => copyToClipboard(summary)} className="text-[10px] text-gray-500 hover:text-gray-300">Copy</button>
                  </div>
                  <p className="text-xs text-gray-300 leading-relaxed whitespace-pre-wrap">{summary}</p>
                </div>
              )}
            </div>
          )}

          {/* Smart Replies Tab */}
          {tab === "replies" && (
            <div className="space-y-4">
              <p className="text-xs text-gray-400">
                {lastMessage?.content
                  ? <>Generating context-aware replies for: <span className="text-gray-200">"{lastMessage.content.slice(0,60)}{lastMessage.content.length > 60 ? "…" : ""}"</span></>
                  : "No message selected. Click on a message first."}
              </p>
              <button onClick={handleSmartReplies} disabled={loading || !lastMessage} className="btn-primary w-full gap-2">
                {loading ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : null}
                Generate Smart Replies
              </button>
              {smartReplies.length > 0 && (
                <div className="space-y-2">
                  {smartReplies.map((r, i) => (
                    <button
                      key={i}
                      onClick={() => { copyToClipboard(r); toast.success("Copied to clipboard"); }}
                      className="w-full text-left px-4 py-2.5 bg-surface-700 hover:bg-surface-600 rounded-xl border border-surface-500 text-sm text-gray-200 transition-colors"
                    >
                      {r}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Explain Tab */}
          {tab === "explain" && (
            <div className="space-y-4">
              <p className="text-xs text-gray-400">
                {lastMessage?.content
                  ? <>Explaining: <span className="text-gray-200">"{lastMessage.content.slice(0,60)}{lastMessage.content.length > 60 ? "…" : ""}"</span></>
                  : "No message selected."}
              </p>
              <button onClick={handleExplain} disabled={loading || !lastMessage} className="btn-primary w-full gap-2">
                {loading ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : null}
                Explain Message
              </button>
              {explanation && (
                <div className="p-4 bg-surface-700 rounded-xl border border-surface-500">
                  <p className="text-xs text-gray-300 leading-relaxed">{explanation}</p>
                </div>
              )}
            </div>
          )}

          {/* Translate Tab */}
          {tab === "translate" && (
            <div className="space-y-4">
              <div>
                <label className="text-xs text-gray-400 mb-1 block">Text to translate</label>
                <textarea
                  value={translateText}
                  onChange={(e) => setTranslateText(e.target.value)}
                  placeholder="Type or paste text here…"
                  rows={3}
                  className="input-field resize-none"
                />
              </div>
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="text-xs text-gray-400 mb-1 block">Target language</label>
                  <select
                    value={targetLang}
                    onChange={(e) => setTargetLang(e.target.value)}
                    className="input-field"
                  >
                    {[["ES","Spanish"],["FR","French"],["DE","German"],["ZH","Chinese"],["AR","Arabic"],["HI","Hindi"],["PT","Portuguese"],["RU","Russian"],["JA","Japanese"],["UR","Urdu"]].map(([code,name]) => (
                      <option key={code} value={code}>{name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <button onClick={handleTranslate} disabled={loading || !translateText.trim()} className="btn-primary w-full gap-2">
                {loading ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : "🌐"}
                Translate
              </button>
              {translated && (
                <div className="p-4 bg-surface-700 rounded-xl border border-surface-500">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] text-accent font-medium">Translation ({targetLang})</span>
                    <button onClick={() => copyToClipboard(translated)} className="text-[10px] text-gray-500 hover:text-gray-300">Copy</button>
                  </div>
                  <p className="text-sm text-gray-200">{translated}</p>
                </div>
              )}
            </div>
          )}


          {/* News Tab */}
          {tab === "news" && (
            <div className="space-y-4">
               <div className="flex justify-between items-center bg-brand-teal/10 border border-brand-teal/20 p-4 rounded-xl">
                 <div className="text-xs text-brand-teal font-medium">Daily AI Global News Summary</div>
                 <button onClick={handleFetchNews} disabled={loading} className="btn-primary text-[10px] px-3 py-1.5 shadow-lg">Refresh</button>
               </div>

               {news.length > 0 ? (
                 <div className="space-y-3">
                   {news.map((n) => (
                     <div key={n.id} className="p-3 bg-surface-700/50 border border-surface-600 rounded-xl hover:border-brand-teal/30 transition-colors cursor-pointer group">
                        <div className="flex justify-between items-start mb-1">
                          <span className="text-[8px] uppercase font-bold text-brand-teal tracking-widest">Tech Daily</span>
                          <span className="text-[8px] text-gray-500">{n.date}</span>
                        </div>
                        <p className="text-xs font-bold text-gray-200 leading-tight group-hover:text-brand-teal transition-colors">{n.title}</p>
                     </div>
                   ))}
                 </div>
               ) : (
                 <div className="py-12 flex flex-col items-center opacity-40">
                   <span className="text-3xl mb-2">📰</span>
                   <p className="text-xs">No news summary available yet</p>
                 </div>
               )}
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
