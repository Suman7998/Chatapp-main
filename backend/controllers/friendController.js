const Friend = require("../models/Friend");
const FriendRequest = require("../models/FriendRequest");

const orderPair = (a, b) => {
  const A = String(a);
  const B = String(b);
  return A < B ? { low: A, high: B } : { low: B, high: A };
};

const areFriends = async (userA, userB) => {
  const { low, high } = orderPair(userA, userB);
  const exists = await Friend.findOne({ userLow: low, userHigh: high }).lean();
  return !!exists;
};

const getRelationship = async (req, res) => {
  try {
    const otherUserId = req.params.userId;
    if (!otherUserId) return res.status(400).json({ error: "userId is required" });
    if (String(otherUserId) === String(req.user.id)) return res.json({ status: "self" });

    const friends = await areFriends(req.user.id, otherUserId);
    if (friends) return res.json({ status: "friends" });

    const outgoing = await FriendRequest.findOne({ requester: req.user.id, receiver: otherUserId, status: "pending" }).lean();
    if (outgoing) return res.json({ status: "outgoing_pending", requestId: outgoing._id });

    const incoming = await FriendRequest.findOne({ requester: otherUserId, receiver: req.user.id, status: "pending" }).lean();
    if (incoming) return res.json({ status: "incoming_pending", requestId: incoming._id });

    return res.json({ status: "none" });
  } catch (err) {
    console.error("getRelationship:", err.message);
    return res.status(500).json({ error: "Failed to get relationship" });
  }
};

const sendRequest = async (req, res) => {
  try {
    const { receiverId } = req.body;
    if (!receiverId) return res.status(400).json({ error: "receiverId is required" });
    if (String(receiverId) === String(req.user.id)) return res.status(400).json({ error: "Cannot send request to yourself" });

    const alreadyFriends = await areFriends(req.user.id, receiverId);
    if (alreadyFriends) return res.status(400).json({ error: "Already friends" });

    const reversePending = await FriendRequest.findOne({ requester: receiverId, receiver: req.user.id, status: "pending" });
    if (reversePending) return res.status(400).json({ error: "This user already sent you a request" });

    const fr = await FriendRequest.create({ requester: req.user.id, receiver: receiverId, status: "pending" });
    return res.status(201).json({ requestId: fr._id });
  } catch (err) {
    if (err.code === 11000) return res.status(400).json({ error: "Request already sent" });
    console.error("sendRequest:", err.message);
    return res.status(500).json({ error: "Failed to send request" });
  }
};

const acceptRequest = async (req, res) => {
  try {
    const { requestId } = req.body;
    const fr = await FriendRequest.findById(requestId);
    if (!fr) return res.status(404).json({ error: "Request not found" });
    if (String(fr.receiver) !== String(req.user.id)) return res.status(403).json({ error: "Not authorized" });
    if (fr.status !== "pending") return res.status(400).json({ error: "Request is not pending" });

    const { low, high } = orderPair(fr.requester, fr.receiver);

    await Friend.findOneAndUpdate(
      { userLow: low, userHigh: high }, 
      { userLow: low, userHigh: high }, 
      { upsert: true }
    );

    fr.status = "accepted";
    await fr.save();

    return res.json({ status: "friends" });
  } catch (err) {
    console.error("acceptRequest:", err.message);
    return res.status(500).json({ error: "Failed to accept request" });
  }
};

const rejectRequest = async (req, res) => {
  try {
    const { requestId } = req.body;
    const fr = await FriendRequest.findById(requestId);
    if (!fr) return res.status(404).json({ error: "Request not found" });
    if (String(fr.receiver) !== String(req.user.id)) return res.status(403).json({ error: "Not authorized" });

    fr.status = "rejected";
    await fr.save();
    return res.json({ status: "none" });
  } catch (err) {
    console.error("rejectRequest:", err.message);
    return res.status(500).json({ error: "Failed to reject request" });
  }
};

const cancelRequest = async (req, res) => {
  try {
    const { requestId } = req.body;
    const fr = await FriendRequest.findById(requestId);
    if (!fr) return res.status(404).json({ error: "Request not found" });
    if (String(fr.requester) !== String(req.user.id)) return res.status(403).json({ error: "Not authorized" });

    await fr.deleteOne();
    return res.json({ status: "none" });
  } catch (err) {
    console.error("cancelRequest:", err.message);
    return res.status(500).json({ error: "Failed to cancel request" });
  }
};

module.exports = { getRelationship, sendRequest, acceptRequest, rejectRequest, cancelRequest, areFriends };
