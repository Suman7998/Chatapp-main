/**
 * Developer Panel — Bot creation, API access, and Webhooks
 * Features: Bot management, Webhook registration, Mini App Store preview
 */
import { useState, useEffect, useCallback } from "react";
import api from "../../utils/api";
import toast from "react-hot-toast";

export default function DeveloperPanel({ isOpen, onClose }) {
  const [tab, setTab]           = useState("bots");
  const [loading, setLoading]   = useState(false);
  const [bots, setBots]         = useState([]);
  const [webhooks, setWebhooks] = useState([]);

  // Mock bot generation for now (real logic in backend `bots` table)
  const createBot = async () => {
    const name = prompt("Enter bot name:");
    if (!name) return;
    const apiKey = "cb_" + Math.random().toString(36).substring(2, 15);
    setBots((prev) => [...prev, { name, apiKey, status: "Active", created: new Date().toLocaleDateString() }]);
    toast.success("Bot created! Save your API key: " + apiKey);
  };

  const createWebhook = () => {
    const url = prompt("Enter webhook URL:");
    if (!url) return;
    setWebhooks((prev) => [...prev, { url, event: "message:new", id: Math.random().toString(36).substring(7) }]);
    toast.success("Webhook registered!");
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg bg-surface-800 border border-surface-600 rounded-2xl shadow-2xl overflow-hidden animate-slide-up">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-surface-600 bg-gradient-to-r from-blue-500/10 to-accent/10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-400 to-accent flex items-center justify-center">
              <span className="text-base">🛠️</span>
            </div>
            <div>
              <h2 className="font-semibold text-gray-100 text-sm">Developer Tools</h2>
              <p className="text-[10px] text-gray-500">Bots · Webhooks · Public API</p>
            </div>
          </div>
          <button onClick={onClose} className="btn-ghost p-2">✕</button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-surface-600">
          {[["bots","🤖 My Bots"],["webhooks","🔗 Webhooks"]].map(([id, label]) => (
            <button key={id} onClick={() => setTab(id)}
              className={`flex-1 py-2.5 text-xs font-medium transition-colors ${tab === id ? "text-blue-400 border-b-2 border-blue-400 bg-blue-400/5" : "text-gray-500 hover:text-gray-300"}`}>
              {label}
            </button>
          ))}
        </div>

        <div className="p-5 max-h-[60vh] overflow-y-auto">
          {tab === "bots" && (
            <div className="space-y-4">
               <div className="flex justify-between items-center bg-blue-500/10 border border-blue-500/20 p-4 rounded-xl">
                 <div className="text-xs text-blue-300">Build custom bots to automate your workspace.</div>
                 <button onClick={createBot} className="btn-primary text-xs px-4 py-2">Create Bot</button>
               </div>

               {bots.length > 0 ? (
                 <div className="space-y-2">
                   {bots.map((b, i) => (
                     <div key={i} className="bg-surface-700 border border-surface-600 p-3 rounded-xl flex justify-between items-center">
                       <div>
                         <p className="text-sm font-bold text-gray-200">{b.name}</p>
                         <p className="text-[9px] text-gray-500 font-mono">Key: {b.apiKey}</p>
                       </div>
                       <span className="badge bg-green-500/10 text-green-400">Active</span>
                     </div>
                   ))}
                 </div>
               ) : (
                 <div className="py-12 flex flex-col items-center opacity-40">
                   <span className="text-3xl mb-2">🤖</span>
                   <p className="text-xs">No bots registered yet</p>
                 </div>
               )}
            </div>
          )}

          {tab === "webhooks" && (
            <div className="space-y-4">
               <button onClick={createWebhook} className="btn-primary w-full text-xs py-3 mb-4">+ Add Incoming Webhook</button>
               {webhooks.length > 0 ? (
                 <div className="space-y-2">
                   {webhooks.map((w, i) => (
                     <div key={i} className="bg-surface-700 border border-surface-600 p-3 rounded-xl">
                       <p className="text-[10px] text-gray-400 font-mono truncate">{w.url}</p>
                       <div className="flex justify-between mt-2">
                         <span className="badge bg-blue-500/10 text-blue-400 text-[8px] uppercase">{w.event}</span>
                         <button className="text-[8px] text-red-500/60 uppercase hover:text-red-500">Deactivate</button>
                       </div>
                     </div>
                   ))}
                 </div>
               ) : (
                 <div className="py-12 flex flex-col items-center opacity-40">
                   <span className="text-3xl mb-2">🔗</span>
                   <p className="text-xs">No webhooks registered yet</p>
                 </div>
               )}
            </div>
          )}

        </div>

        <div className="px-5 py-3 bg-surface-700/50 border-t border-surface-600">
           <div className="flex justify-between items-center text-[10px] text-gray-500">
             <span>API Status: 🟢 Stable</span>
             <a href="#" className="hover:text-blue-400 underline">Read API Docs</a>
           </div>
        </div>
      </div>
    </div>
  );
}
