const Poll = require("../models/Poll");
const User = require("../models/User");

const createPoll = async (req, res) => {
  try {
    const { roomId, question, options, expiresInMinutes } = req.body;
    if (!roomId)   return res.status(400).json({ error: "roomId is required" });
    if (!question) return res.status(400).json({ error: "question is required" });
    if (!Array.isArray(options) || options.length < 2)
      return res.status(400).json({ error: "At least 2 options required" });

    const expiresAt = expiresInMinutes
      ? new Date(Date.now() + expiresInMinutes * 60 * 1000)
      : null;

    const poll = await Poll.create({
      room:      roomId,
      creator:   req.user.id,
      question:   question.trim(),
      options:    options.map((o) => ({ text: o.toString().trim(), voteCount: 0 })),
      expiresAt,
    });

    const full = await Poll.findById(poll._id).populate("creator", "username").lean();
    return res.status(201).json({ poll: normalisePoll(full, req.user.id) });
  } catch (err) {
    console.error("createPoll:", err.message);
    return res.status(500).json({ error: "Failed to create poll" });
  }
};

const getRoomPolls = async (req, res) => {
  try {
    const { roomId } = req.params;
    const polls = await Poll.find({ room: roomId })
      .populate("creator", "username")
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    const enriched = polls.map(p => normalisePoll(p, req.user.id));
    return res.json({ polls: enriched });
  } catch (err) {
    console.error("getRoomPolls:", err.message);
    return res.status(500).json({ error: "Failed to fetch polls" });
  }
};

const votePoll = async (req, res) => {
  try {
    const { pollId } = req.params;
    const { optionIdx } = req.body;
    if (optionIdx === undefined || optionIdx === null)
      return res.status(400).json({ error: "optionIdx is required" });

    const poll = await Poll.findById(pollId);
    if (!poll) return res.status(404).json({ error: "Poll not found" });

    if (poll.expiresAt && new Date(poll.expiresAt) < new Date())
      return res.status(400).json({ error: "Poll has expired" });

    if (!poll.options[optionIdx])
      return res.status(400).json({ error: "Invalid option" });

    const oldVoteIdx = poll.votes.findIndex(v => String(v.user) === String(req.user.id));
    if (oldVoteIdx > -1) {
      // Update existing vote
      poll.votes[oldVoteIdx].optionIdx = optionIdx;
    } else {
      // Add new vote
      poll.votes.push({ user: req.user.id, optionIdx });
    }

    // Recalculate vote counts
    poll.options.forEach((opt, idx) => {
      opt.voteCount = poll.votes.filter(v => v.optionIdx === idx).length;
    });

    await poll.save();
    const full = await Poll.findById(pollId).populate("creator", "username").lean();
    return res.json({ poll: normalisePoll(full, req.user.id) });
  } catch (err) {
    console.error("votePoll:", err.message);
    return res.status(500).json({ error: "Failed to record vote" });
  }
};

const deletePoll = async (req, res) => {
  try {
    const poll = await Poll.findById(req.params.pollId);
    if (!poll) return res.status(404).json({ error: "Poll not found" });
    if (String(poll.creator) !== String(req.user.id) && req.user.role !== "admin")
      return res.status(403).json({ error: "Not authorized" });

    await Poll.findByIdAndDelete(req.params.pollId);
    return res.json({ message: "Poll deleted" });
  } catch (err) {
    console.error("deletePoll:", err.message);
    return res.status(500).json({ error: "Failed to delete poll" });
  }
};

function normalisePoll(poll, myUserId) {
  const options = (poll.options || []).map((opt, idx) => ({
    idx,
    text: opt.text,
    voteCount: opt.voteCount || 0
  }));
  
  const myVote = poll.votes?.find(v => String(v.user) === String(myUserId));
  
  return {
    _id:       poll._id,
    roomId:    poll.room,
    question:  poll.question,
    options,
    totalVotes: poll.votes?.length || 0,
    myVote:    myVote ? myVote.optionIdx : null,
    expiresAt: poll.expiresAt,
    createdAt: poll.createdAt,
    creator:   poll.creator ? { _id: poll.creator._id, username: poll.creator.username } : null,
    isExpired: poll.expiresAt ? new Date(poll.expiresAt) < new Date() : false,
  };
}

module.exports = { createPoll, getRoomPolls, votePoll, deletePoll };
