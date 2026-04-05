const Message = require("../models/Message");
const Room = require("../models/Room");

// ── Sentiment detection (simple keyword-based) ────────────────────────────────
const TOXIC_WORDS = ["hate","kill","die","stupid","idiot","dumb","moron","loser","trash","bs","wtf","stfu","shut up","go to hell","ugly","worthless"];
const POSITIVE_WORDS = ["love","great","awesome","amazing","wonderful","fantastic","excellent","good","thanks","thank you","congrats","brilliant","perfect","happy","glad","joy","nice","cool","helpful","appreciate","well done","proud"];

function detectSentiment(text) {
  if (!text) return "neutral";
  const lower = text.toLowerCase();
  const toxicScore  = TOXIC_WORDS.filter((w) => lower.includes(w)).length;
  const positiveScore = POSITIVE_WORDS.filter((w) => lower.includes(w)).length;
  if (toxicScore >= 1) return "toxic";
  if (positiveScore >= 2) return "positive";
  if (positiveScore >= 1 && toxicScore === 0) return "positive";
  return "neutral";
}

const REPLY_TEMPLATES = {
  question: ["Yes, absolutely!", "I'm not sure about that.", "Let me check and get back to you!"],
  greeting: ["Hey! 👋", "Hi there! How are you?", "Hello! Great to hear from you! 😊"],
  thanks:   ["You're welcome! 😊", "No problem at all!", "Happy to help anytime!"],
  farewell: ["Goodbye! Take care! 👋", "See you later!", "Bye! Have a great day! 😊"],
  agreement:["Totally agree!", "Exactly my thoughts!", "100% right!"],
  positive: ["That's awesome! 🙌", "Love it!", "Great to hear that! 😊"],
  default:  ["Got it!", "Interesting...", "Tell me more!", "I see what you mean.", "That makes sense."],
};

function getSmartReplies(text) {
  if (!text) return REPLY_TEMPLATES.default.slice(0, 3);
  const lower = text.toLowerCase();
  if (/\?/.test(lower)) return REPLY_TEMPLATES.question;
  if (/\b(hi|hello|hey|sup|hiya)\b/.test(lower)) return REPLY_TEMPLATES.greeting;
  if (/\b(thanks|thank you|thx|cheers)\b/.test(lower)) return REPLY_TEMPLATES.thanks;
  if (/\b(bye|goodbye|later|cya|see ya)\b/.test(lower)) return REPLY_TEMPLATES.farewell;
  if (/\b(yes|yeah|agreed|exactly|totally|right)\b/.test(lower)) return REPLY_TEMPLATES.agreement;
  if (/\b(great|awesome|wonderful|amazing|fantastic)\b/.test(lower)) return REPLY_TEMPLATES.positive;
  return REPLY_TEMPLATES.default.slice(0, 3);
}

function explainText(text) {
  if (!text || text.trim().length < 5) return "This message seems too short to explain.";
  const words = text.trim().split(/\s+/);
  if (words.length <= 8) return `Simple meaning: "${text.trim()}" — a short and clear message.`;
  const simplified = words.slice(0, Math.ceil(words.length * 0.6)).join(" ");
  return `In simple terms: ${simplified}... [message simplified for clarity]`;
}

function summarizeMessages(messages) {
  if (!messages || messages.length === 0) return "No messages to summarize.";
  const active = messages.filter((m) => !m.deleted && m.content && m.content.length > 2);
  if (active.length === 0) return "No readable messages found.";

  const speakers = [...new Set(active.map((m) => m.sender?.username || "Unknown"))];
  const totalMsgs = active.length;
  const firstTime = active[0]?.createdAt ? new Date(active[0].createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";
  const lastTime  = active[active.length - 1]?.createdAt ? new Date(active[active.length - 1].createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";

  const stopWords = new Set(["the","a","an","is","are","was","were","be","been","being","have","has","had","do","does","did","will","would","could","should","may","might","shall","can","need","dare","ought","used","able","i","you","he","she","it","we","they","my","your","his","her","its","our","their","this","that","these","those","what","which","who","when","where","why","how","and","but","or","nor","for","so","yet","to","of","in","on","at","by","with","about","against","between","into","through","during","before","after","above","below","from","up","down","out","off","over","under","again","further","then","once","is","not","no","if"]);

  const wordFreq = {};
  active.forEach((m) => {
    m.content.toLowerCase().replace(/[^a-z\s]/g, "").split(/\s+/).forEach((w) => {
      if (w.length > 3 && !stopWords.has(w)) wordFreq[w] = (wordFreq[w] || 0) + 1;
    });
  });

  const topWords = Object.entries(wordFreq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([w]) => w);

  const sentiments = active.map((m) => detectSentiment(m.content));
  const positiveCount = sentiments.filter((s) => s === "positive").length;
  const toxicCount    = sentiments.filter((s) => s === "toxic").length;
  const mood = toxicCount > 2 ? "heated 🔥" : positiveCount > totalMsgs * 0.4 ? "positive 😊" : "neutral 😐";

  return `📊 **Chat Summary**\n\n` +
    `• **Messages**: ${totalMsgs} messages analysed\n` +
    `• **Participants**: ${speakers.slice(0, 5).join(", ")}${speakers.length > 5 ? ` +${speakers.length - 5} more` : ""}\n` +
    `• **Time range**: ${firstTime}${lastTime && lastTime !== firstTime ? ` → ${lastTime}` : ""}\n` +
    `• **Key topics**: ${topWords.length ? topWords.join(", ") : "general conversation"}\n` +
    `• **Overall mood**: ${mood}\n` +
    (toxicCount > 0 ? `• ⚠️ **${toxicCount} message(s)** flagged for toxic content\n` : "") +
    `\n_Powered by ChatApp AI_`;
}

function isSpam(text) {
  if (!text) return false;
  if (/(.)\1{6,}/.test(text)) return true;
  if (text.length > 15 && text === text.toUpperCase()) return true;
  if ((text.match(/[!?*#@$%^&]/g) || []).length > text.length * 0.4) return true;
  return TOXIC_WORDS.some((w) => text.toLowerCase().includes(w));
}

const analyzeSentiment = async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) return res.status(400).json({ error: "text is required" });
    const sentiment = detectSentiment(text);
    const spam = isSpam(text);
    return res.json({ sentiment, isSpam: spam });
  } catch (err) {
    console.error("analyzeSentiment:", err.message);
    return res.status(500).json({ error: "Failed to analyze sentiment" });
  }
};

const smartReplies = async (req, res) => {
  try {
    const { text } = req.body;
    const replies = getSmartReplies(text);
    return res.json({ replies });
  } catch (err) {
    console.error("smartReplies:", err.message);
    return res.status(500).json({ error: "Failed to generate replies" });
  }
};

const explainMessage = async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) return res.status(400).json({ error: "text is required" });
    const explanation = explainText(text);
    return res.json({ explanation });
  } catch (err) {
    console.error("explainMessage:", err.message);
    return res.status(500).json({ error: "Failed to explain message" });
  }
};

const summarizeChat = async (req, res) => {
  try {
    const { roomId } = req.body;
    if (!roomId) return res.status(400).json({ error: "roomId is required" });

    const messages = await Message.find({ room: roomId, deleted: false })
      .populate("sender", "username")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    const reversed = (messages || []).reverse();
    const summary = summarizeMessages(reversed);
    return res.json({ summary });
  } catch (err) {
    console.error("summarizeChat:", err.message);
    return res.status(500).json({ error: "Failed to summarize chat" });
  }
};

const flagMessage = async (req, res) => {
  try {
    const { messageId, reason } = req.body;
    if (!messageId) return res.status(400).json({ error: "messageId is required" });

    await Message.findByIdAndUpdate(messageId, { isFlagged: true });
    return res.json({ message: "Message flagged for review", reason });
  } catch (err) {
    console.error("flagMessage:", err.message);
    return res.status(500).json({ error: "Failed to flag message" });
  }
};

const getFlaggedMessages = async (req, res) => {
  try {
    const { roomId } = req.query;
    const filter = { isFlagged: true, deleted: false };
    if (roomId) filter.room = roomId;

    const messages = await Message.find(filter)
      .populate("sender", "username avatar")
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    return res.json({ messages });
  } catch (err) {
    console.error("getFlaggedMessages:", err.message);
    return res.status(500).json({ error: "Failed to fetch flagged messages" });
  }
};

const unflagMessage = async (req, res) => {
  try {
    const { messageId } = req.body;
    if (!messageId) return res.status(400).json({ error: "messageId is required" });
    await Message.findByIdAndUpdate(messageId, { isFlagged: false });
    return res.json({ message: "Message unflagged" });
  } catch (err) {
    console.error("unflagMessage:", err.message);
    return res.status(500).json({ error: "Failed to unflag message" });
  }
};

const translateText = async (req, res) => {
  try {
    const { text, targetLang } = req.body;
    if (!text) return res.status(400).json({ error: "text is required" });
    const translated = `[${(targetLang || "EN").toUpperCase()}] ${text}`;
    return res.json({ translated, original: text, targetLang: targetLang || "EN" });
  } catch (err) {
    console.error("translateText:", err.message);
    return res.status(500).json({ error: "Failed to translate" });
  }
};

const suggestRooms = async (req, res) => {
  try {
    const userId = req.user.id;
    const joinedRooms = await Room.find({ members: userId }).select("_id");
    const joinedIds = joinedRooms.map(r => r._id);

    const suggestions = await Room.find({ 
      isPrivate: false, 
      isGroup: true, 
      _id: { $nin: joinedIds } 
    })
    .sort({ createdAt: -1 })
    .limit(5)
    .lean();

    return res.json({ suggestions });
  } catch (err) {
    console.error("suggestRooms:", err.message);
    return res.status(500).json({ error: "Failed to suggest rooms" });
  }
};

module.exports = {
  analyzeSentiment,
  smartReplies,
  explainMessage,
  summarizeChat,
  flagMessage,
  getFlaggedMessages,
  unflagMessage,
  translateText,
  suggestRooms,
  detectSentiment,
  isSpam,
};
