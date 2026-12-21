import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import CommunityHeader from "../components/Community/CommunityHeader";
import CommunitySidebar from "../components/Community/CommunitySidebar";
import CommunityFeed from "../components/Community/CommunityFeed";
import PrivateCommunity from "../components/Community/PrivateCommunity"; // NEW
import { addRecentCommunity } from "../utils/recentCommunities";
import { useAuth } from "../context/AuthContext";
import "./CommunityPage.css";

function CommunityPage() {
  const { name } = useParams();
  const { token } = useAuth();

  const [community, setCommunity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState(null); 

  useEffect(() => {
    let ignore = false;

    async function loadCommunity() {
      setLoading(true);
      setError("");
      setCommunity(null);
      setPreview(null); 

      try {
        const headers = token ? { Authorization: `Bearer ${token}` } : {};
        const safeName = encodeURIComponent(name);

        const res = await fetch(`/api/communities/${safeName}`, { headers });
        const data = await res.json();
        if (ignore) return;

        if (!res.ok) {
          if (res.status === 403 && data.preview) {
            setPreview(data.preview);
            return;
          }
          setError(data.error || "Something went wrong");
          return;
        }
        setCommunity(data);
        addRecentCommunity(data.name);

      } catch {
        if (!ignore) setError("Could not reach the server");
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    loadCommunity();

    return () => {
      ignore = true;
    };
  }, [name, token]);

  function handleMembershipChange(update) {
    setCommunity((prev) => ({ ...prev, ...update }));
  }

  if (loading) {
    return (
      <div className="community-page">
        <p>Loading...</p>
      </div>
    );
  }

  // NEW: private community, not a member
  if (preview) {
    return (
      <div className="community-page">
        <PrivateCommunity key={preview.name} preview={preview} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="community-page">
        <h2>{error}</h2>
      </div>
    );
  }

  return (
    <div className="community-page">
      <CommunityHeader
        community={community}
        onMembershipChange={handleMembershipChange}
      />

      <div className="community-page__body">
        <div className="community-page__main">
          <CommunityFeed name={community.name} token={token} />
        </div>

        <aside className="community-page__sidebar">
          <CommunitySidebar community={community} />
        </aside>
      </div>
    </div>
  );
}

export default CommunityPage;