import { format, isToday, isYesterday, formatDistanceToNow } from "date-fns";

export const formatMessageTime = (date) => {
  if (!date) return "";
  return format(new Date(date), "HH:mm");
};

export const formatMessageDate = (date) => {
  if (!date) return "";
  const d = new Date(date);
  if (isToday(d)) return "Today";
  if (isYesterday(d)) return "Yesterday";
  return format(d, "MMMM d, yyyy");
};

export const formatLastSeen = (date) => {
  if (!date) return "Never";
  return formatDistanceToNow(new Date(date), { addSuffix: true });
};

export const formatRoomActivity = (date) => {
  if (!date) return "";
  const d = new Date(date);
  if (isToday(d)) return format(d, "HH:mm");
  if (isYesterday(d)) return "Yesterday";
  return format(d, "dd/MM/yy");
};

export const getInitials = (name = "") =>
  name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

export const getAvatarColor = (name = "") => {
  const colors = [
    "from-violet-500 to-purple-600",
    "from-teal-400 to-cyan-500",
    "from-pink-500 to-rose-500",
    "from-amber-400 to-orange-500",
    "from-blue-500 to-indigo-600",
    "from-emerald-400 to-green-500",
  ];
  if (!name) return colors[0];
  const idx = name.charCodeAt(0) % colors.length;
  return colors[idx];
};

export const truncate = (str, max = 60) => {
  if (!str) return "";
  return str.length > max ? str.slice(0, max) + "…" : str;
};

/**
 * Groups messages by date, inserts date-separator objects.
 * IMPORTANT: Date-group items use msgType:"date" (not "type") to avoid
 * collision with message.type field ("text" | "system").
 */
export const groupMessagesByDate = (messages) => {
  const groups = [];
  let lastDate = null;

  for (const msg of messages) {
    const date = formatMessageDate(msg.createdAt);
    if (date !== lastDate) {
      groups.push({ msgType: "date", date, key: `date-${msg._id}` });
      lastDate = date;
    }
    // Spread message but ensure msgType stays 'message' not 'date'
    groups.push({ ...msg, msgType: "message" });
  }

  return groups;
};
