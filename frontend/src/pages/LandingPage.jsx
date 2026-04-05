// Practical 4: Static Pages Using React Framework
// Practical 1: User-Centered UI Design

import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const features = [
  {
    icon: "⚡",
    title: "Real-Time Messaging",
    desc: "Instant message delivery via WebSockets. No refresh needed — your conversation flows naturally.",
  },
  {
    icon: "🏠",
    title: "Chat Rooms",
    desc: "Create public or private rooms for teams, friends, or communities. Control access with invite codes.",
  },
  {
    icon: "✍️",
    title: "Typing Indicators",
    desc: "See who's typing in real time. Never talk over each other again.",
  },
  {
    icon: "🔒",
    title: "Secure by Design",
    desc: "JWT authentication, bcrypt hashing, rate limiting, and input validation — security at every layer.",
  },
  {
    icon: "💬",
    title: "Rich Interactions",
    desc: "React to messages, reply in thread context, edit and delete your own messages.",
  },
  {
    icon: "🟢",
    title: "Online Presence",
    desc: "See who's online and when members were last active — stay connected with your team.",
  },
];

export default function LandingPage() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-surface-900 text-gray-100">
      {/* ── Nav ── */}
      <nav className="fixed top-0 inset-x-0 z-10 flex items-center justify-between px-6 py-4 glass border-b border-surface-600">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-accent to-brand-teal flex items-center justify-center">
            <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/>
            </svg>
          </div>
          <span className="font-bold text-gray-100">ChatApp</span>
        </div>
        <div className="flex items-center gap-2">
          {isAuthenticated ? (
            <Link to="/chat" className="btn-primary">Open Chat</Link>
          ) : (
            <>
              <Link to="/login" className="btn-ghost">Sign in</Link>
              <Link to="/register" className="btn-primary">Get started</Link>
            </>
          )}
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className="pt-36 pb-24 px-6 text-center max-w-4xl mx-auto">
        <div className="inline-flex items-center gap-2 bg-accent/10 border border-accent/20 rounded-full px-4 py-1.5 text-sm text-accent mb-8">
          <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
          Built for CESBL603 Full Stack Lab
        </div>

        <h1 className="text-5xl sm:text-6xl font-bold mb-6 leading-tight">
          Real-time chat,{" "}
          <span className="text-gradient">beautifully simple</span>
        </h1>

        <p className="text-lg text-gray-400 max-w-xl mx-auto mb-10 leading-relaxed">
          A full-stack chat application built with React, Node.js, Express, MongoDB, and Socket.IO.
          All 10 practicals of the lab, woven into one cohesive product.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link to={isAuthenticated ? "/chat" : "/register"} className="btn-primary px-6 py-3 text-base">
            {isAuthenticated ? "Open Chat" : "Start for free"}
          </Link>
          <Link to="/login" className="btn-ghost px-6 py-3 text-base border border-surface-500">
            Sign in
          </Link>
        </div>

        {/* Decorative chat preview */}
        <div className="mt-16 relative mx-auto max-w-2xl">
          <div className="absolute inset-0 bg-gradient-to-b from-transparent to-surface-900 z-10 pointer-events-none" />
          <div className="card p-4 text-left space-y-3 opacity-80">
            {[
              { name: "Alice", color: "from-violet-500 to-purple-600", msg: "Hey everyone! 👋 Welcome to ChatApp" },
              { name: "Bob", color: "from-teal-400 to-cyan-500", msg: "This looks amazing! Real-time messaging is so smooth" },
              { name: "You", color: "from-accent to-brand-teal", msg: "Built with Socket.IO + React. Check out the features below!", own: true },
            ].map((m) => (
              <div key={m.name} className={`flex items-end gap-2.5 ${m.own ? "flex-row-reverse" : ""}`}>
                <div className={`w-7 h-7 rounded-full bg-gradient-to-br ${m.color} flex items-center justify-center text-[10px] font-bold text-white flex-shrink-0`}>
                  {m.name[0]}
                </div>
                <div className={`px-3 py-2 rounded-2xl text-xs max-w-[70%] ${m.own ? "bg-accent text-white rounded-br-sm" : "bg-surface-700 text-gray-200 rounded-bl-sm"}`}>
                  {m.msg}
                </div>
              </div>
            ))}
            {/* Typing indicator */}
            <div className="flex items-center gap-2 pl-10">
              <div className="flex gap-1 bg-surface-700 px-3 py-1.5 rounded-full">
                {[0,1,2].map(i => (
                  <span key={i} className="w-1.5 h-1.5 bg-accent rounded-full inline-block animate-bounce-dot" style={{ animationDelay: `${i*0.15}s` }} />
                ))}
                <span className="text-[10px] text-gray-400 ml-1">Alice is typing</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section className="py-20 px-6 max-w-5xl mx-auto">
        <h2 className="text-3xl font-bold text-center mb-3">Everything you need</h2>
        <p className="text-gray-500 text-center mb-12"></p>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {features.map((f) => (
            <div key={f.title} className="card p-5 hover:border-accent/40 transition-colors">
              <div className="text-3xl mb-3">{f.icon}</div>
              <h3 className="font-semibold text-gray-100 mb-1.5">{f.title}</h3>
              <p className="text-sm text-gray-500 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="py-20 text-center px-6">
        <h2 className="text-3xl font-bold mb-4">Ready to chat?</h2>
        <p className="text-gray-500 mb-8">Create an account and start your first room in seconds.</p>
        <Link to={isAuthenticated ? "/chat" : "/register"} className="btn-primary px-8 py-3 text-base">
          {isAuthenticated ? "Open Chat" : "Get started — it's free"}
        </Link>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-surface-600 py-8 text-center text-xs text-gray-600">
        ChatApp · CESBL603 Full Stack Development Laboratory · 2025–26
      </footer>
    </div>
  );
}
