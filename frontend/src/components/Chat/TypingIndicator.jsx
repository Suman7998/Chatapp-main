export default function TypingIndicator({ users }) {
  if (!users || users.length === 0) return null;

  const label =
    users.length === 1
      ? `${users[0]} is typing`
      : users.length === 2
      ? `${users[0]} and ${users[1]} are typing`
      : `${users[0]} and ${users.length - 1} others are typing`;

  return (
    <div className="flex items-center gap-2 px-4 py-1.5 animate-fade-in">
      <div className="flex items-center gap-1 bg-surface-700 px-3 py-1.5 rounded-full">
        <div className="flex gap-1">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className={`typing-dot w-1.5 h-1.5 bg-accent rounded-full inline-block animate-bounce-dot`}
              style={{ animationDelay: `${i * 0.15}s` }}
            />
          ))}
        </div>
        <span className="text-xs text-gray-400 ml-1">{label}</span>
      </div>
    </div>
  );
}
