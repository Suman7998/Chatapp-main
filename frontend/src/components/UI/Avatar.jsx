import { getInitials, getAvatarColor } from "../../utils/format";

export default function Avatar({ user, size = "md", showStatus = false, className = "" }) {
  const sizes = {
    xs: "w-6 h-6 text-[10px]",
    sm: "w-8 h-8 text-xs",
    md: "w-10 h-10 text-sm",
    lg: "w-12 h-12 text-base",
    xl: "w-16 h-16 text-xl",
  };

  const statusSizes = {
    xs: "w-2 h-2",
    sm: "w-2.5 h-2.5",
    md: "w-3 h-3",
    lg: "w-3.5 h-3.5",
    xl: "w-4 h-4",
  };

  const name   = user?.username || user?.name || "?";
  const gradient = getAvatarColor(name);

  // Support both field names used across the app
  const isOnline = user?.isOnline || user?.onlineStatus || false;

  return (
    <div className={`relative inline-flex flex-shrink-0 ${className}`}>
      {user?.avatar ? (
        <img
          src={user.avatar}
          alt={name}
          className={`${sizes[size]} rounded-full object-cover ring-2 ring-surface-600`}
          onError={(e) => { e.target.style.display = "none"; }}
        />
      ) : (
        <div
          className={`${sizes[size]} rounded-full bg-gradient-to-br ${gradient} flex items-center justify-center font-semibold text-white ring-2 ring-surface-600 no-select`}
        >
          {getInitials(name)}
        </div>
      )}
      {showStatus && (
        <span
          className={`absolute -bottom-0.5 -right-0.5 ${statusSizes[size]} rounded-full border-2 border-surface-800 ${
            isOnline ? "bg-brand-teal" : "bg-gray-500"
          }`}
        />
      )}
    </div>
  );
}
