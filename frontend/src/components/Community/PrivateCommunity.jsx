import { useState } from "react";
import { FaRedditAlien } from "react-icons/fa";
import { FiLock } from "react-icons/fi";
import { useAuth } from "../../context/AuthContext";
import "./CommunityHeader.css";
import "./PrivateCommunity.css";


function PrivateCommunity({ preview }) {
  const { user, token, openAuthModal } = useAuth();
  const [requested, setRequested] = useState(preview.hasRequested);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleRequestClick() {
    // Logged out: ask them to log in first
    if (!user) {
      openAuthModal("login");
      return;
    }
    setLoading(true);
    setError("");

    try {
      const res = await fetch(
        `/api/communities/${encodeURIComponent(preview.name)}/join`,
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
        setRequested(true);
      }
    } catch {
      setError("Could not reach the server");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {/* Same header look as a normal community page */}
      <div className="ch-header">
        <div className="ch-banner" />

        <div className="ch-info">
          <div className="ch-icon">
            <FaRedditAlien />
          </div>

          <h1 className="ch-name">r/{preview.name}</h1>

          <div className="ch-actions">
            <button
              className={requested ? "ch-btn" : "ch-btn ch-btn--join"}
              onClick={handleRequestClick}
              disabled={loading || requested}
            >
              {loading ? "..." : requested ? "Request sent" : "Request to join"}
            </button>
          </div>
        </div>

        {error && <p className="ch-error">{error}</p>}
      </div>

      <div className="private-community">
        <FiLock className="private-community__icon" />
        <h2>This community is private</h2>
        <p>Only approved members can view and take part in this community.</p>
        {preview.description && (
          <p className="private-community__desc">{preview.description}</p>
        )}
        <p className="private-community__meta">
          {preview.memberCount.toLocaleString()} members
        </p>
      </div>
    </>
  );
}

export default PrivateCommunity;