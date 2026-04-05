import Modal from "../UI/Modal";
import { useFriends } from "../../hooks/useFriends";
import { getInitials, getAvatarColor } from "../../utils/format";

export default function UserProfileModal({ isOpen, onClose, user, onMessage, onCall }) {
  const userId = user?._id;
  const { loading, relationship, sendRequest, acceptRequest, rejectRequest, cancelRequest } = useFriends(userId, isOpen && !!userId);

  if (!user) return null;

  const gradient = getAvatarColor(user.username);
  const status = relationship?.status || "none";

  const ActionBlock = () => {
    if (status === "self") {
      return <p className="text-sm text-gray-500">This is you.</p>;
    }

    if (status === "friends") {
      return (
        <div className="flex flex-col gap-3">
          <button
            onClick={() => onMessage?.(user)}
            className="btn-primary w-full"
          >
            Message
          </button>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => onCall?.(user, "audio")}
              className="btn-ghost border border-surface-500"
            >
              Voice Call
            </button>
            <button
              onClick={() => onCall?.(user, "video")}
              className="btn-ghost border border-surface-500"
            >
              Video Call
            </button>
          </div>
          <p className="text-xs text-gray-600">To share files (max 10MB), open the chat and use the attachment button.</p>
        </div>
      );
    }

    if (status === "incoming_pending") {
      return (
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            <button onClick={acceptRequest} className="btn-primary" disabled={loading}>
              Accept
            </button>
            <button onClick={rejectRequest} className="btn-ghost border border-surface-500" disabled={loading}>
              Reject
            </button>
          </div>
          <p className="text-xs text-gray-600">Accept to enable messaging and calls.</p>
        </div>
      );
    }

    if (status === "outgoing_pending") {
      return (
        <div className="flex flex-col gap-3">
          <button onClick={cancelRequest} className="btn-ghost border border-surface-500" disabled={loading}>
            Cancel Friend Request
          </button>
          <p className="text-xs text-gray-600">Waiting for them to accept.</p>
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-3">
        <button onClick={sendRequest} className="btn-primary w-full" disabled={loading}>
          Add Friend
        </button>
        <p className="text-xs text-gray-600">You can message/call only after they accept.</p>
      </div>
    );
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="User Profile" size="md">
      <div className="flex items-center gap-4 mb-5">
        {user.avatar ? (
          <img
            src={user.avatar}
            alt={user.username}
            className="w-14 h-14 rounded-2xl object-cover"
            onError={(e) => {
              e.target.style.display = "none";
            }}
          />
        ) : (
          <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${gradient} flex items-center justify-center text-white text-lg font-bold`}>
            {getInitials(user.username)}
          </div>
        )}

        <div className="min-w-0">
          <p className="text-lg font-semibold text-gray-100 truncate">{user.username}</p>
          <p className="text-xs text-gray-500 truncate">{user.email}</p>
          <p className="text-xs mt-1">
            <span className={user.isOnline ? "text-brand-teal" : "text-gray-500"}>
              {user.isOnline ? "● Online" : "● Offline"}
            </span>
          </p>
        </div>
      </div>

      <div className="card bg-surface-900/40 border border-surface-600 p-4">
        <ActionBlock />
      </div>

      <div className="mt-5 flex justify-end">
        <button onClick={onClose} className="btn-ghost border border-surface-500">Close</button>
      </div>
    </Modal>
  );
}
