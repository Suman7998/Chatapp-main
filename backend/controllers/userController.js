const User = require("../models/User");
const Friend = require("../models/Friend");
const FriendRequest = require("../models/FriendRequest");

const getUsers = async (req, res) => {
  try {
    const { search } = req.query;
    const myId = req.user.id;

    const filter = { _id: { $ne: myId } };
    if (search?.trim()) {
      filter.$or = [
        { username: { $regex: search.trim(), $options: "i" } },
        { email:    { $regex: search.trim(), $options: "i" } }
      ];
    }

    const users = await User.find(filter).sort({ isOnline: -1, username: 1 });

    const [outReqs, inReqs, friendsLow, friendsHigh] = await Promise.all([
      FriendRequest.find({ requester: myId, status: "pending" }).select("receiver"),
      FriendRequest.find({ receiver:  myId, status: "pending" }).select("requester"),
      Friend.find({ userLow:  myId }).select("userHigh"),
      Friend.find({ userHigh: myId }).select("userLow"),
    ]);

    const outMap = new Set(outReqs.map(r => String(r.receiver)));
    const inMap = new Set(inReqs.map(r => String(r.requester)));
    const friendMap = new Set([
      ...friendsLow.map(f => String(f.userHigh)),
      ...friendsHigh.map(f => String(f.userLow))
    ]);

    return res.json({
      users: users.map(u => {
        let friendshipStatus = "none";
        const uid = String(u._id);
        if (friendMap.has(uid)) friendshipStatus = "friends";
        else if (inMap.has(uid)) friendshipStatus = "incoming_pending";
        else if (outMap.has(uid)) friendshipStatus = "outgoing_pending";

        return {
          _id:          u._id,
          username:     u.username,
          email:        u.email,
          avatar:       u.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(u.username)}`,
          isOnline:     u.isOnline || false,
          onlineStatus: u.isOnline || false,
          lastSeen:     u.lastSeen,
          role:         u.role,
          friendshipStatus,
        };
      })
    });
  } catch (err) {
    console.error("getUsers:", err.message);
    return res.status(500).json({ error: "Failed to fetch users" });
  }
};

module.exports = { getUsers };
