import { useState } from "react";
import { FiPlus, FiBell, FiMoreHorizontal } from "react-icons/fi";
import { FaRedditAlien } from "react-icons/fa";
import "./CommunityHeader.css";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

function CommunityHeader({ community, onMembershipChange }) {
  const { user, openAuthModal } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [postRequested, setPostRequested] = useState(Boolean(community.hasRequestedToPost));
  const [postLoading, setPostLoading] = useState(false);

  const navigate = useNavigate();

  const mustRequestToPost =
    community.type === "restricted" && !community.isModerator && !community.canPost;

  async function handleJoinClick() {
    if (!user) {
      openAuthModal("login");
      return;
    }
    setLoading(true);
    setError("");

    try {
      const token = localStorage.getItem("token");
      const res = await fetch(
        `/api/communities/${encodeURIComponent(community.name)}/join`,
        {
          method: community.isJoined ? "DELETE" : "POST",
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        },
      );
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Something went wrong");
        return;
      }
      onMembershipChange(data.isJoined ? data : { ...data, canPost: false });
      window.dispatchEvent(new Event("communities-changed"));
    } catch {
      setError("Could not reach the server");
    } finally {
      setLoading(false);
    }
  }

  async function handleRequestPostClick() {
    if (!user) {
      openAuthModal("login");
      return;
    }
    setPostLoading(true);
    setError("");

    try {
      const token = localStorage.getItem("token");
      const res = await fetch(
        `/api/communities/${encodeURIComponent(community.name)}/post-request`,
        {
          method: "POST",
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        },
      );
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Something went wrong");
        return;
      }
      if (data.requested) {
        setPostRequested(true);
      }
    } catch {
      setError("Could not reach the server");
    } finally {
      setPostLoading(false);
    }
  }

  return (
    <div className="ch-header">
      <div className="ch-banner" />

      <div className="ch-info">
        <div className="ch-icon">
          <FaRedditAlien />
        </div>

        <h1 className="ch-name">r/{community.name}</h1>

        <div className="ch-actions">
          {}
          {mustRequestToPost ? (
            <button
              className="ch-btn"
              onClick={handleRequestPostClick}
              disabled={postLoading || postRequested}
            >
              {postLoading ? "..." : postRequested ? "Request sent" : "Request to Post"}
            </button>
          ) : (
            <button
              className="ch-btn"
              onClick={() => {
                if (!user) {
                  openAuthModal("login");
                  return;
                }
                navigate(
                  `/submit?community=${encodeURIComponent(community.name)}`,
                );
              }}
            >
              <FiPlus /> Create Post
            </button>
          )}

          <button className="ch-btn ch-btn--round" title="Notifications">
            <FiBell />
          </button>

          {community.isModerator ? (
            <button
              className="ch-btn ch-btn--join"
              onClick={() =>
                navigate(`/r/${encodeURIComponent(community.name)}/modqueue`)
              }
            >
              Mod Tools
            </button>
          ) : (
            <button
              className={community.isJoined ? "ch-btn" : "ch-btn ch-btn--join"}
              onClick={handleJoinClick}
              disabled={loading}
            >
              {loading ? "..." : community.isJoined ? "Joined" : "Join"}
            </button>
          )}

          <button className="ch-btn ch-btn--round" title="More options">
            <FiMoreHorizontal />
          </button>
        </div>
      </div>

      {error && <p className="ch-error">{error}</p>}
    </div>
  );
}

export default CommunityHeader;