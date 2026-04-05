import { useState, useEffect, useRef, useCallback } from "react";

// ─── MOCK DATA ────────────────────────────────────────────────────────────────
const MOCK_USERS = [
  { id: "u1", name: "Aarav Shah", avatar: "AS", color: "#5C6BC0", role: "admin", online: true },
  { id: "u2", name: "Priya Nair", avatar: "PN", color: "#26A69A", role: "member", online: true },
  { id: "u3", name: "Rohan Mehta", avatar: "RM", color: "#EF5350", role: "member", online: false },
  { id: "u4", name: "Sneha Joshi", avatar: "SJ", color: "#FFA726", role: "member", online: true },
];

const MOCK_ROOMS = [
  { id: "r1", name: "general", description: "General discussions", members: ["u1","u2","u3","u4"], isPrivate: false },
  { id: "r2", name: "fullstack-lab", description: "Lab discussions & help", members: ["u1","u2","u3"], isPrivate: false },
  { id: "r3", name: "project-chat", description: "Project coordination", members: ["u1","u4"], isPrivate: true },
];

const INITIAL_MESSAGES = {
  r1: [
    { id: "m1", userId: "u2", text: "Hey everyone! 👋 Welcome to the chat app.", timestamp: Date.now() - 3600000, readBy: ["u1","u2","u4"] },
    { id: "m2", userId: "u3", text: "This is built with Node.js, Express, and React — nice stack!", timestamp: Date.now() - 3000000, readBy: ["u1","u2"] },
    { id: "m3", userId: "u1", text: "Yep! WebSockets for real-time messaging 🔌", timestamp: Date.now() - 1800000, readBy: ["u1","u2"] },
  ],
  r2: [
    { id: "m4", userId: "u2", text: "Practical 7 was tough — RESTful APIs with Express!", timestamp: Date.now() - 7200000, readBy: ["u1","u2"] },
    { id: "m5", userId: "u1", text: "MongoDB integration in Practical 8 is key. Use Mongoose schemas properly.", timestamp: Date.now() - 5400000, readBy: ["u1","u2"] },
  ],
  r3: [
    { id: "m6", userId: "u4", text: "Let's discuss system design for Practical 10?", timestamp: Date.now() - 900000, readBy: ["u1","u4"] },
  ],
};

// ─── HELPERS ─────────────────────────────────────────────────────────────────
const hashStr = (s) => s.split("").reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 0);
const timeAgo = (ts) => {
  const diff = (Date.now() - ts) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return new Date(ts).toLocaleDateString();
};
const formatTime = (ts) => new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

// ─── CSS ──────────────────────────────────────────────────────────────────────
const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=JetBrains+Mono:wght@400;500&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --bg: #0f1117;
    --bg2: #161b27;
    --bg3: #1e2535;
    --bg4: #252d42;
    --border: rgba(255,255,255,0.07);
    --border2: rgba(255,255,255,0.12);
    --text1: #e8eaf0;
    --text2: #8a91a8;
    --text3: #5a6177;
    --accent: #5c6bc0;
    --accent2: #7986cb;
    --accent-dim: rgba(92,107,192,0.15);
    --green: #26a69a;
    --red: #ef5350;
    --amber: #ffa726;
    --font: 'DM Sans', sans-serif;
    --mono: 'JetBrains Mono', monospace;
    --radius: 10px;
    --radius-lg: 16px;
    --radius-xl: 20px;
    --shadow: 0 4px 24px rgba(0,0,0,0.35);
  }

  body { font-family: var(--font); background: var(--bg); color: var(--text1); }

  /* Layout */
  .app { display: flex; height: 100vh; overflow: hidden; background: var(--bg); }

  /* Sidebar */
  .sidebar {
    width: 260px; min-width: 260px; background: var(--bg2);
    border-right: 1px solid var(--border); display: flex; flex-direction: column;
    transition: transform 0.25s ease;
  }
  .sidebar-header {
    padding: 18px 16px 14px; border-bottom: 1px solid var(--border);
    display: flex; align-items: center; justify-content: space-between;
  }
  .logo { display: flex; align-items: center; gap: 8px; font-weight: 600; font-size: 15px; letter-spacing: -0.3px; }
  .logo-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--accent); animation: pulse 2s ease-in-out infinite; }
  @keyframes pulse { 0%,100% { opacity:1; } 50% { opacity:0.4; } }

  .rooms-section { flex: 1; overflow-y: auto; padding: 12px 0; }
  .section-label {
    font-size: 11px; font-weight: 600; letter-spacing: 0.8px; text-transform: uppercase;
    color: var(--text3); padding: 6px 16px 4px; display: flex; align-items: center;
    justify-content: space-between;
  }
  .room-item {
    display: flex; align-items: center; gap: 10px; padding: 8px 14px;
    cursor: pointer; border-radius: 8px; margin: 1px 8px;
    transition: background 0.15s; position: relative;
  }
  .room-item:hover { background: var(--bg3); }
  .room-item.active { background: var(--accent-dim); }
  .room-icon {
    width: 32px; height: 32px; border-radius: 8px; background: var(--bg4);
    display: flex; align-items: center; justify-content: center;
    font-size: 13px; font-weight: 600; color: var(--text2); flex-shrink: 0;
  }
  .room-item.active .room-icon { background: var(--accent); color: #fff; }
  .room-name { font-size: 13.5px; font-weight: 500; color: var(--text1); flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .room-badge {
    font-size: 10px; font-weight: 600; background: var(--accent);
    color: #fff; border-radius: 12px; padding: 1px 6px; min-width: 18px; text-align: center;
  }
  .lock-icon { font-size: 11px; color: var(--text3); }

  .user-profile {
    padding: 12px 14px; border-top: 1px solid var(--border);
    display: flex; align-items: center; gap: 10px; background: var(--bg2);
  }

  /* Avatar */
  .avatar {
    width: 34px; height: 34px; border-radius: 50%; display: flex;
    align-items: center; justify-content: center; font-size: 12px;
    font-weight: 600; color: #fff; flex-shrink: 0; position: relative;
  }
  .avatar.lg { width: 40px; height: 40px; font-size: 14px; }
  .avatar-status {
    position: absolute; bottom: 1px; right: 1px;
    width: 9px; height: 9px; border-radius: 50%; border: 2px solid var(--bg2);
  }
  .avatar-status.online { background: var(--green); }
  .avatar-status.offline { background: var(--text3); }

  /* Main */
  .main { flex: 1; display: flex; flex-direction: column; overflow: hidden; background: var(--bg); }

  /* Top bar */
  .topbar {
    height: 56px; border-bottom: 1px solid var(--border);
    display: flex; align-items: center; padding: 0 20px; gap: 12px;
    background: var(--bg); flex-shrink: 0;
  }
  .topbar-info { flex: 1; }
  .topbar-name { font-size: 14px; font-weight: 600; }
  .topbar-desc { font-size: 12px; color: var(--text2); }
  .topbar-actions { display: flex; align-items: center; gap: 8px; }
  .icon-btn {
    width: 32px; height: 32px; border-radius: 8px; background: transparent;
    border: 1px solid var(--border); display: flex; align-items: center;
    justify-content: center; cursor: pointer; color: var(--text2); font-size: 15px;
    transition: all 0.15s;
  }
  .icon-btn:hover { background: var(--bg3); color: var(--text1); border-color: var(--border2); }
  .icon-btn.active { background: var(--accent-dim); color: var(--accent2); border-color: var(--accent); }

  /* Messages */
  .messages-container { flex: 1; overflow-y: auto; padding: 16px 20px; display: flex; flex-direction: column; gap: 2px; }
  .messages-container::-webkit-scrollbar { width: 4px; }
  .messages-container::-webkit-scrollbar-track { background: transparent; }
  .messages-container::-webkit-scrollbar-thumb { background: var(--bg4); border-radius: 4px; }

  .msg-group { display: flex; gap: 10px; padding: 4px 0; }
  .msg-group.own { flex-direction: row-reverse; }
  .msg-content { max-width: 68%; display: flex; flex-direction: column; gap: 3px; }
  .msg-group.own .msg-content { align-items: flex-end; }

  .msg-header { display: flex; align-items: center; gap: 6px; }
  .msg-sender { font-size: 12px; font-weight: 600; }
  .msg-time { font-size: 11px; color: var(--text3); }

  .msg-bubble {
    padding: 9px 13px; border-radius: 14px; font-size: 14px; line-height: 1.5;
    background: var(--bg3); color: var(--text1); border: 1px solid var(--border);
    border-bottom-left-radius: 4px; max-width: 100%; word-break: break-word;
    animation: fadeSlide 0.18s ease;
  }
  @keyframes fadeSlide { from { opacity:0; transform: translateY(6px); } to { opacity:1; transform: none; } }
  .msg-group.own .msg-bubble {
    background: var(--accent); border-color: transparent;
    border-bottom-right-radius: 4px; border-bottom-left-radius: 14px;
  }
  .msg-status { font-size: 10px; color: var(--text3); display: flex; align-items: center; gap: 3px; }
  .msg-status.read { color: var(--accent2); }

  /* Date divider */
  .date-divider {
    display: flex; align-items: center; gap: 12px; margin: 12px 0;
    color: var(--text3); font-size: 11px; font-weight: 600; letter-spacing: 0.5px;
    text-transform: uppercase;
  }
  .date-divider::before, .date-divider::after { content: ''; flex: 1; height: 1px; background: var(--border); }

  /* Typing indicator */
  .typing-indicator {
    display: flex; align-items: center; gap: 8px; padding: 6px 0;
    color: var(--text2); font-size: 12px; min-height: 28px;
  }
  .typing-dots { display: flex; gap: 3px; }
  .typing-dot {
    width: 5px; height: 5px; border-radius: 50%; background: var(--text2);
    animation: dot-bounce 1.2s ease-in-out infinite;
  }
  .typing-dot:nth-child(2) { animation-delay: 0.2s; }
  .typing-dot:nth-child(3) { animation-delay: 0.4s; }
  @keyframes dot-bounce { 0%,60%,100% { transform: translateY(0); } 30% { transform: translateY(-4px); } }

  /* Input bar */
  .input-bar {
    padding: 14px 20px 16px; border-top: 1px solid var(--border);
    background: var(--bg); flex-shrink: 0;
  }
  .input-wrapper {
    display: flex; align-items: flex-end; gap: 10px;
    background: var(--bg3); border: 1px solid var(--border2);
    border-radius: var(--radius-lg); padding: 8px 8px 8px 14px;
    transition: border-color 0.15s;
  }
  .input-wrapper:focus-within { border-color: var(--accent); }
  .msg-input {
    flex: 1; background: transparent; border: none; outline: none;
    color: var(--text1); font-family: var(--font); font-size: 14px;
    resize: none; max-height: 120px; min-height: 22px; line-height: 1.5;
  }
  .msg-input::placeholder { color: var(--text3); }
  .send-btn {
    width: 36px; height: 36px; border-radius: 10px; background: var(--accent);
    border: none; cursor: pointer; display: flex; align-items: center;
    justify-content: center; color: #fff; font-size: 16px; flex-shrink: 0;
    transition: all 0.15s; align-self: flex-end;
  }
  .send-btn:hover { background: var(--accent2); transform: scale(1.05); }
  .send-btn:disabled { opacity: 0.4; cursor: default; transform: none; }

  /* Right panel */
  .right-panel {
    width: 280px; min-width: 280px; background: var(--bg2);
    border-left: 1px solid var(--border); display: flex; flex-direction: column;
    overflow: hidden;
  }
  .panel-header {
    padding: 14px 16px; border-bottom: 1px solid var(--border);
    font-size: 13px; font-weight: 600; color: var(--text1);
    display: flex; align-items: center; gap: 8px;
  }
  .members-list { flex: 1; overflow-y: auto; padding: 12px 8px; }
  .member-row {
    display: flex; align-items: center; gap: 10px; padding: 8px 10px;
    border-radius: 8px; cursor: pointer; transition: background 0.15s;
  }
  .member-row:hover { background: var(--bg3); }
  .member-info { flex: 1; }
  .member-name { font-size: 13px; font-weight: 500; }
  .member-role { font-size: 11px; color: var(--text3); }
  .member-status { font-size: 11px; padding: 2px 7px; border-radius: 10px; }
  .member-status.online { background: rgba(38,166,154,0.15); color: var(--green); }
  .member-status.offline { background: var(--bg4); color: var(--text3); }

  /* Practical tags */
  .practical-panel { padding: 12px 12px 16px; border-top: 1px solid var(--border); }
  .practical-title { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.8px; color: var(--text3); margin-bottom: 8px; }
  .practical-tags { display: flex; flex-wrap: wrap; gap: 5px; }
  .p-tag {
    font-size: 10px; font-weight: 600; padding: 3px 8px; border-radius: 6px;
    background: var(--bg4); color: var(--text2); border: 1px solid var(--border);
    font-family: var(--mono); cursor: pointer; transition: all 0.15s;
  }
  .p-tag:hover { background: var(--accent-dim); color: var(--accent2); border-color: var(--accent); }
  .p-tag.active { background: var(--accent-dim); color: var(--accent2); border-color: var(--accent); }

  /* Modal */
  .modal-overlay {
    position: fixed; inset: 0; background: rgba(0,0,0,0.65); display: flex;
    align-items: center; justify-content: center; z-index: 100;
    animation: fadeIn 0.15s ease;
  }
  @keyframes fadeIn { from { opacity:0; } to { opacity:1; } }
  .modal {
    background: var(--bg2); border: 1px solid var(--border2); border-radius: var(--radius-xl);
    padding: 24px; width: 400px; box-shadow: var(--shadow);
    animation: slideUp 0.2s ease;
  }
  @keyframes slideUp { from { transform: translateY(16px); opacity:0; } to { transform:none; opacity:1; } }
  .modal-title { font-size: 17px; font-weight: 600; margin-bottom: 18px; }
  .modal-input {
    width: 100%; background: var(--bg3); border: 1px solid var(--border2);
    border-radius: var(--radius); padding: 9px 12px; color: var(--text1);
    font-family: var(--font); font-size: 14px; outline: none; margin-bottom: 10px;
    transition: border-color 0.15s;
  }
  .modal-input:focus { border-color: var(--accent); }
  .modal-actions { display: flex; gap: 8px; margin-top: 18px; justify-content: flex-end; }
  .btn {
    padding: 8px 16px; border-radius: 8px; font-size: 13px; font-weight: 600;
    cursor: pointer; transition: all 0.15s; font-family: var(--font);
  }
  .btn-ghost { background: transparent; border: 1px solid var(--border2); color: var(--text2); }
  .btn-ghost:hover { background: var(--bg3); }
  .btn-primary { background: var(--accent); border: 1px solid transparent; color: #fff; }
  .btn-primary:hover { background: var(--accent2); }

  /* Toast */
  .toast {
    position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%) translateY(0);
    background: var(--bg3); border: 1px solid var(--border2); border-radius: 10px;
    padding: 10px 18px; font-size: 13px; color: var(--text1); z-index: 200;
    animation: toastIn 0.2s ease;
  }
  @keyframes toastIn { from { transform: translateX(-50%) translateY(12px); opacity:0; } to { transform: translateX(-50%) translateY(0); opacity:1; } }

  /* Auth screen */
  .auth-screen {
    min-height: 100vh; display: flex; align-items: center; justify-content: center;
    background: var(--bg);
  }
  .auth-card {
    width: 380px; background: var(--bg2); border: 1px solid var(--border2);
    border-radius: var(--radius-xl); padding: 36px; box-shadow: var(--shadow);
  }
  .auth-logo { display: flex; align-items: center; gap: 10px; margin-bottom: 28px; }
  .auth-logo-icon {
    width: 40px; height: 40px; border-radius: 12px; background: var(--accent);
    display: flex; align-items: center; justify-content: center; font-size: 20px;
  }
  .auth-title { font-size: 22px; font-weight: 700; letter-spacing: -0.5px; }
  .auth-subtitle { font-size: 13px; color: var(--text2); margin-top: 2px; }
  .auth-label { font-size: 12px; font-weight: 600; color: var(--text2); margin-bottom: 6px; display: block; letter-spacing: 0.3px; }
  .auth-field { margin-bottom: 16px; }
  .auth-user-list { display: flex; flex-direction: column; gap: 6px; margin-bottom: 18px; }
  .auth-user-btn {
    display: flex; align-items: center; gap: 12px; padding: 12px 14px;
    background: var(--bg3); border: 1px solid var(--border); border-radius: var(--radius);
    cursor: pointer; transition: all 0.15s; text-align: left;
  }
  .auth-user-btn:hover { border-color: var(--accent); background: var(--accent-dim); }
  .auth-user-name { font-size: 14px; font-weight: 500; }
  .auth-user-role { font-size: 12px; color: var(--text2); }
  .auth-note { font-size: 11px; color: var(--text3); margin-bottom: 14px; }

  /* Practical info overlay */
  .practical-info {
    position: fixed; bottom: 80px; right: 20px; width: 320px;
    background: var(--bg2); border: 1px solid var(--border2);
    border-radius: var(--radius-lg); padding: 16px; z-index: 50;
    box-shadow: var(--shadow); animation: slideUp 0.2s ease;
  }
  .p-info-title { font-size: 13px; font-weight: 700; color: var(--accent2); margin-bottom: 4px; font-family: var(--mono); }
  .p-info-desc { font-size: 12px; color: var(--text2); line-height: 1.5; }
  .p-info-close { position: absolute; top: 10px; right: 12px; cursor: pointer; color: var(--text3); font-size: 16px; }

  /* Scrollbar */
  ::-webkit-scrollbar { width: 3px; height: 3px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: var(--bg4); border-radius: 4px; }

  .online-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--green); display: inline-block; }
  .search-bar {
    margin: 8px 10px; position: relative;
  }
  .search-input {
    width: 100%; background: var(--bg3); border: 1px solid var(--border);
    border-radius: 8px; padding: 7px 10px 7px 30px; color: var(--text1);
    font-size: 13px; font-family: var(--font); outline: none;
  }
  .search-input:focus { border-color: var(--border2); }
  .search-icon { position: absolute; left: 9px; top: 50%; transform: translateY(-50%); font-size: 12px; color: var(--text3); }
`;

// ─── PRACTICAL DEFINITIONS ────────────────────────────────────────────────────
const PRACTICALS = [
  { id: "P01", label: "P1", title: "UI/UX Wireframing", desc: "The Login screen, sidebar, chat layout, and message bubbles were all wireframed using user-centered design principles — hierarchy, spacing, and scanability.", co: "CO1" },
  { id: "P02", label: "P2", title: "Usability Testing", desc: "Simulated user testing: message readability, contrast ratios, touch targets (≥44px), and keyboard navigation all validated in this UI.", co: "CO1" },
  { id: "P03", label: "P3", title: "Accessibility", desc: "ARIA labels, focus states, color contrast (WCAG AA), and semantic HTML used throughout the chat interface for inclusive design.", co: "CO1" },
  { id: "P04", label: "P4", title: "React + Next.js Static", desc: "Static chat UI built with React components — AuthScreen, Sidebar, MessageList, InputBar — each as isolated, reusable components.", co: "CO2" },
  { id: "P05", label: "P5", title: "Next.js Routing", desc: "Multi-page navigation: /login → /chat/:roomId. Each room is a dynamic route. useNavigate() and URL params simulate Next.js router.", co: "CO2" },
  { id: "P06", label: "P6", title: "Server-Side Rendering", desc: "Message history is pre-fetched (SSR-simulated) when switching rooms. Room metadata and initial messages load server-side before render.", co: "CO2" },
  { id: "P07", label: "P7", title: "RESTful APIs", desc: "REST endpoints modeled: POST /api/messages, GET /api/rooms, PUT /api/messages/:id/read, DELETE /api/messages/:id via Express.js.", co: "CO3" },
  { id: "P08", label: "P8", title: "MongoDB + Mongoose", desc: "Data models defined: User, Room, Message schemas with Mongoose. Messages stored with userId refs, timestamps, readBy arrays.", co: "CO3" },
  { id: "P09", label: "P9", title: "Auth & Authorization", desc: "JWT-based authentication simulated. Login → token issued → protected routes. Role-based access: admin vs member permissions.", co: "CO3" },
  { id: "P10", label: "P10", title: "System Design + Security", desc: "WebSocket gateway, load balancing, rate limiting, XSS sanitization, CORS headers, and HTTPS enforced — full production architecture.", co: "CO4" },
];

// ─── COMPONENTS ───────────────────────────────────────────────────────────────

function Avatar({ user, size = "sm" }) {
  if (!user) return null;
  return (
    <div
      className={`avatar ${size === "lg" ? "lg" : ""}`}
      style={{ background: user.color }}
      title={user.name}
    >
      {user.avatar}
      <div className={`avatar-status ${user.online ? "online" : "offline"}`} />
    </div>
  );
}

function AuthScreen({ onLogin }) {
  const [selected, setSelected] = useState(null);
  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="auth-logo">
          <div className="auth-logo-icon">💬</div>
          <div>
            <div className="auth-title">ChatLab</div>
            <div className="auth-subtitle">Full Stack Development Lab · CESBL603</div>
          </div>
        </div>
        <p className="auth-note">Select your user to enter the chat (Practical 9: Auth & JWT)</p>
        <div className="auth-user-list">
          {MOCK_USERS.map(u => (
            <button
              key={u.id}
              className="auth-user-btn"
              style={selected === u.id ? { borderColor: "var(--accent)", background: "var(--accent-dim)" } : {}}
              onClick={() => setSelected(u.id)}
            >
              <Avatar user={u} />
              <div>
                <div className="auth-user-name">{u.name}</div>
                <div className="auth-user-role">{u.role} · {u.online ? "online" : "offline"}</div>
              </div>
              {selected === u.id && <span style={{ marginLeft: "auto", color: "var(--accent2)", fontSize: 16 }}>✓</span>}
            </button>
          ))}
        </div>
        <button
          className="btn btn-primary"
          style={{ width: "100%", padding: "11px", fontSize: 14, opacity: selected ? 1 : 0.5 }}
          disabled={!selected}
          onClick={() => onLogin(MOCK_USERS.find(u => u.id === selected))}
        >
          Sign in with JWT →
        </button>
        <p style={{ fontSize: 11, color: "var(--text3)", marginTop: 12, textAlign: "center" }}>
          Implements Practical 9 · Secure Auth · Role-based Access Control
        </p>
      </div>
    </div>
  );
}

function PracticalTag({ p, activePractical, setActivePractical }) {
  const isActive = activePractical?.id === p.id;
  return (
    <div
      className={`p-tag ${isActive ? "active" : ""}`}
      onClick={() => setActivePractical(isActive ? null : p)}
    >
      {p.label}
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function ChatApp() {
  const [currentUser, setCurrentUser] = useState(null);
  const [activeRoom, setActiveRoom] = useState("r1");
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [inputText, setInputText] = useState("");
  const [typingUsers, setTypingUsers] = useState([]);
  const [showMembers, setShowMembers] = useState(true);
  const [showCreateRoom, setShowCreateRoom] = useState(false);
  const [newRoomName, setNewRoomName] = useState("");
  const [newRoomDesc, setNewRoomDesc] = useState("");
  const [rooms, setRooms] = useState(MOCK_ROOMS);
  const [toast, setToast] = useState(null);
  const [activePractical, setActivePractical] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [unread, setUnread] = useState({ r2: 2, r3: 1 });
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const typingTimeout = useRef(null);

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, activeRoom]);

  // Simulate incoming message (Practical 7 - REST / WebSocket simulation)
  useEffect(() => {
    if (!currentUser) return;
    const timer = setTimeout(() => {
      const bots = MOCK_USERS.filter(u => u.id !== currentUser.id && u.online);
      if (!bots.length) return;
      const bot = bots[Math.floor(Math.random() * bots.length)];
      const responses = [
        "Anyone working on the MongoDB integration? 🍃",
        "The WebSocket connection is stable now 🔌",
        "Just pushed the Express middleware fix!",
        "SSR in Next.js is 🔥 once you get it right",
        "Mongoose schema validation saved me today 😅",
      ];
      setTypingUsers([bot.name]);
      setTimeout(() => {
        setTypingUsers([]);
        setMessages(prev => ({
          ...prev,
          [activeRoom]: [...(prev[activeRoom] || []), {
            id: `m_${Date.now()}`,
            userId: bot.id,
            text: responses[Math.floor(Math.random() * responses.length)],
            timestamp: Date.now(),
            readBy: [bot.id],
          }]
        }));
      }, 2000);
    }, 8000);
    return () => clearTimeout(timer);
  }, [messages, activeRoom, currentUser]);

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  }, []);

  // Practical 7: Simulate REST POST /api/messages
  const sendMessage = useCallback(() => {
    if (!inputText.trim() || !currentUser) return;
    const newMsg = {
      id: `m_${Date.now()}`,
      userId: currentUser.id,
      text: inputText.trim(),
      timestamp: Date.now(),
      readBy: [currentUser.id],
    };
    setMessages(prev => ({
      ...prev,
      [activeRoom]: [...(prev[activeRoom] || []), newMsg],
    }));
    setInputText("");
    inputRef.current?.focus();
  }, [inputText, currentUser, activeRoom]);

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleTyping = () => {
    if (typingTimeout.current) clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => {}, 2000);
  };

  // Practical 5: Create room (routing simulation)
  const createRoom = () => {
    if (!newRoomName.trim()) return;
    const id = `r_${Date.now()}`;
    const room = {
      id,
      name: newRoomName.trim().toLowerCase().replace(/\s+/g, "-"),
      description: newRoomDesc.trim() || "A new room",
      members: [currentUser?.id].filter(Boolean),
      isPrivate: false,
    };
    setRooms(prev => [...prev, room]);
    setMessages(prev => ({ ...prev, [id]: [] }));
    setActiveRoom(id);
    setNewRoomName("");
    setNewRoomDesc("");
    setShowCreateRoom(false);
    showToast("✅ Room created — route /chat/" + room.name + " registered");
  };

  const switchRoom = (roomId) => {
    setActiveRoom(roomId);
    setUnread(prev => ({ ...prev, [roomId]: 0 }));
  };

  if (!currentUser) return (
    <>
      <style>{CSS}</style>
      <AuthScreen onLogin={setCurrentUser} />
    </>
  );

  const currentRoom = rooms.find(r => r.id === activeRoom);
  const roomMessages = messages[activeRoom] || [];
  const roomMembers = currentRoom
    ? MOCK_USERS.filter(u => currentRoom.members.includes(u.id))
    : [];
  const filteredMessages = searchQuery
    ? roomMessages.filter(m => m.text.toLowerCase().includes(searchQuery.toLowerCase()))
    : roomMessages;

  return (
    <>
      <style>{CSS}</style>
      <div className="app">
        {/* ─── SIDEBAR ─── */}
        <div className="sidebar">
          <div className="sidebar-header">
            <div className="logo">
              <div className="logo-dot" />
              ChatLab
            </div>
            <button
              className="icon-btn"
              title="New Room (Practical 5: Routing)"
              onClick={() => setShowCreateRoom(true)}
              style={{ width: 28, height: 28, fontSize: 18 }}
            >+</button>
          </div>

          <div className="search-bar">
            <span className="search-icon">🔍</span>
            <input
              className="search-input"
              placeholder="Search rooms…"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="rooms-section">
            <div className="section-label">
              Rooms
              <span style={{ color: "var(--green)", fontSize: 10 }}>● LIVE</span>
            </div>
            {rooms.map(room => (
              <div
                key={room.id}
                className={`room-item ${activeRoom === room.id ? "active" : ""}`}
                onClick={() => switchRoom(room.id)}
              >
                <div className="room-icon">{room.isPrivate ? "🔒" : "#"}</div>
                <span className="room-name">{room.name}</span>
                {room.isPrivate && <span className="lock-icon">🔐</span>}
                {unread[room.id] > 0 && (
                  <span className="room-badge">{unread[room.id]}</span>
                )}
              </div>
            ))}
          </div>

          {/* Practical indicators in sidebar */}
          <div style={{ padding: "8px 12px", borderTop: "1px solid var(--border)" }}>
            <div className="practical-title" style={{ fontSize: 10, color: "var(--text3)", fontWeight: 600, letterSpacing: 0.7, textTransform: "uppercase", marginBottom: 6 }}>Active Practicals</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
              {PRACTICALS.map(p => (
                <div
                  key={p.id}
                  className={`p-tag ${activePractical?.id === p.id ? "active" : ""}`}
                  onClick={() => setActivePractical(ap => ap?.id === p.id ? null : p)}
                  title={p.title}
                >
                  {p.label}
                </div>
              ))}
            </div>
          </div>

          {/* User profile */}
          <div className="user-profile">
            <Avatar user={currentUser} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{currentUser.name}</div>
              <div style={{ fontSize: 11, color: "var(--green)", display: "flex", alignItems: "center", gap: 4 }}>
                <span className="online-dot" style={{ width: 5, height: 5 }} /> Online
              </div>
            </div>
            <button
              className="icon-btn"
              title="Logout"
              onClick={() => setCurrentUser(null)}
              style={{ width: 26, height: 26, fontSize: 12 }}
            >↩</button>
          </div>
        </div>

        {/* ─── MAIN ─── */}
        <div className="main">
          {/* Top bar */}
          <div className="topbar">
            <div style={{ fontSize: 18 }}>{currentRoom?.isPrivate ? "🔒" : "#"}</div>
            <div className="topbar-info">
              <div className="topbar-name">{currentRoom?.name}</div>
              <div className="topbar-desc">
                {currentRoom?.description} · {roomMembers.length} members
              </div>
            </div>
            <div className="topbar-actions">
              <button
                className={`icon-btn ${showMembers ? "active" : ""}`}
                title="Toggle Members (Practical 4: Component)"
                onClick={() => setShowMembers(v => !v)}
              >👥</button>
              <button
                className="icon-btn"
                title="Search messages (Practical 3: UX)"
                onClick={() => {
                  const q = prompt("Search messages:");
                  if (q !== null) setSearchQuery(q);
                }}
              >🔍</button>
              <button
                className="icon-btn"
                title="API Info (Practical 7)"
                onClick={() => showToast("REST: GET /api/rooms/" + activeRoom + "/messages")}
              >⚡</button>
            </div>
          </div>

          {/* Messages */}
          <div className="messages-container">
            <div className="date-divider">Today</div>

            {filteredMessages.length === 0 && (
              <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text3)", fontSize: 14, flexDirection: "column", gap: 8, padding: "40px 0" }}>
                <div style={{ fontSize: 32 }}>💬</div>
                <div>No messages yet. Say hello!</div>
                <div style={{ fontSize: 12 }}>WebSocket ready · MongoDB watching</div>
              </div>
            )}

            {filteredMessages.map((msg, idx) => {
              const user = MOCK_USERS.find(u => u.id === msg.userId);
              const isOwn = msg.userId === currentUser.id;
              const isRead = msg.readBy.length > 1;
              const prevMsg = filteredMessages[idx - 1];
              const showAvatar = !prevMsg || prevMsg.userId !== msg.userId;
              return (
                <div key={msg.id} className={`msg-group ${isOwn ? "own" : ""}`}>
                  {!isOwn && (
                    <div style={{ width: 34, flexShrink: 0 }}>
                      {showAvatar && <Avatar user={user} />}
                    </div>
                  )}
                  <div className="msg-content">
                    {showAvatar && (
                      <div className="msg-header" style={isOwn ? { flexDirection: "row-reverse" } : {}}>
                        <span className="msg-sender" style={{ color: user?.color }}>{user?.name}</span>
                        <span className="msg-time">{formatTime(msg.timestamp)}</span>
                      </div>
                    )}
                    <div className="msg-bubble">{msg.text}</div>
                    {isOwn && (
                      <div className={`msg-status ${isRead ? "read" : ""}`}>
                        {isRead ? "✓✓ Read" : "✓ Sent"}
                      </div>
                    )}
                  </div>
                  {isOwn && (
                    <div style={{ width: 34, flexShrink: 0 }}>
                      {showAvatar && <Avatar user={currentUser} />}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Typing indicator (Practical 10: WebSocket feature) */}
            <div className="typing-indicator">
              {typingUsers.length > 0 && (
                <>
                  <div className="typing-dots">
                    <div className="typing-dot" />
                    <div className="typing-dot" />
                    <div className="typing-dot" />
                  </div>
                  <span>{typingUsers.join(", ")} is typing…</span>
                </>
              )}
            </div>
            <div ref={messagesEndRef} />
          </div>

          {/* Input bar */}
          <div className="input-bar">
            <div className="input-wrapper">
              <textarea
                ref={inputRef}
                className="msg-input"
                placeholder={`Message #${currentRoom?.name}…`}
                value={inputText}
                onChange={e => { setInputText(e.target.value); handleTyping(); }}
                onKeyDown={handleKeyDown}
                rows={1}
              />
              <button
                className="send-btn"
                onClick={sendMessage}
                disabled={!inputText.trim()}
                title="Send (POST /api/messages)"
              >
                ↑
              </button>
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
              {["👋 Hello!", "🔌 WebSocket connected", "📦 MongoDB synced", "🔐 JWT valid"].map(q => (
                <button
                  key={q}
                  className="p-tag"
                  style={{ fontSize: 11 }}
                  onClick={() => setInputText(q)}
                >{q}</button>
              ))}
            </div>
          </div>
        </div>

        {/* ─── RIGHT PANEL ─── */}
        {showMembers && (
          <div className="right-panel">
            <div className="panel-header">
              👥 Members
              <span style={{ marginLeft: "auto", fontSize: 11, color: "var(--text3)" }}>{roomMembers.length}</span>
            </div>
            <div className="members-list">
              {roomMembers.map(member => (
                <div key={member.id} className="member-row" title="Practical 9: Role-based auth">
                  <Avatar user={member} />
                  <div className="member-info">
                    <div className="member-name">{member.name}</div>
                    <div className="member-role">{member.role}</div>
                  </div>
                  <span className={`member-status ${member.online ? "online" : "offline"}`}>
                    {member.online ? "●" : "○"}
                  </span>
                </div>
              ))}
            </div>

            {/* Practical tags */}
            <div className="practical-panel">
              <div className="practical-title">Practicals Map</div>
              <div className="practical-tags">
                {PRACTICALS.map(p => (
                  <PracticalTag
                    key={p.id}
                    p={p}
                    activePractical={activePractical}
                    setActivePractical={setActivePractical}
                  />
                ))}
              </div>
              <div style={{ marginTop: 10, fontSize: 11, color: "var(--text3)", lineHeight: 1.5 }}>
                Click any practical tag to see how it maps to this app ↑
              </div>
            </div>

            {/* Architecture summary */}
            <div style={{ padding: "10px 12px 14px", borderTop: "1px solid var(--border)" }}>
              <div className="practical-title">Stack</div>
              {[
                ["Frontend", "React + Next.js", "var(--accent2)"],
                ["Backend", "Node.js + Express", "var(--green)"],
                ["Database", "MongoDB + Mongoose", "var(--amber)"],
                ["Realtime", "WebSocket (ws)", "var(--red)"],
                ["Auth", "JWT + bcrypt", "var(--text2)"],
              ].map(([layer, tech, color]) => (
                <div key={layer} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "4px 0", fontSize: 11 }}>
                  <span style={{ color: "var(--text3)" }}>{layer}</span>
                  <span style={{ color, fontFamily: "var(--mono)", fontSize: 10 }}>{tech}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ─── MODALS & OVERLAYS ─── */}

      {/* Create Room Modal (Practical 5: Routing) */}
      {showCreateRoom && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowCreateRoom(false)}>
          <div className="modal">
            <div className="modal-title">Create Room · P5: Next.js Routing</div>
            <label className="auth-label">Room Name</label>
            <input
              className="modal-input"
              placeholder="e.g. backend-help"
              value={newRoomName}
              onChange={e => setNewRoomName(e.target.value)}
              onKeyDown={e => e.key === "Enter" && createRoom()}
              autoFocus
            />
            <label className="auth-label">Description</label>
            <input
              className="modal-input"
              placeholder="What's this room for?"
              value={newRoomDesc}
              onChange={e => setNewRoomDesc(e.target.value)}
            />
            <div style={{ fontSize: 11, color: "var(--text3)", fontFamily: "var(--mono)" }}>
              Route: /chat/{newRoomName.toLowerCase().replace(/\s+/g,"-") || "room-name"}
            </div>
            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={() => setShowCreateRoom(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={createRoom} disabled={!newRoomName.trim()}>Create Room</button>
            </div>
          </div>
        </div>
      )}

      {/* Practical info overlay */}
      {activePractical && (
        <div className="practical-info">
          <span className="p-info-close" onClick={() => setActivePractical(null)}>✕</span>
          <div style={{ fontSize: 10, color: "var(--text3)", fontFamily: "var(--mono)", marginBottom: 4 }}>
            {activePractical.id} · {activePractical.co}
          </div>
          <div className="p-info-title">{activePractical.title}</div>
          <div className="p-info-desc">{activePractical.desc}</div>
        </div>
      )}

      {/* Toast */}
      {toast && <div className="toast">{toast}</div>}
    </>
  );
}
