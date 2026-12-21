import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import CommunityPosts from "../components/moderation/CommunityPosts";
import { useAuth } from "../context/AuthContext";
import MembersPanel from "../components/moderation/MembersPanel";

function ModQueuePage() {
  const { name } = useParams();
  const { token } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // If the user switches community before the answer arrives,
    // ignore the old answer
    let ignore = false;

    async function loadPosts() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/communities/${name}/posts`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        const data = await res.json();
        if (ignore) return;
        if (!res.ok) {
          setError(data.error || "Could not load posts");
        } else {
          setPosts(data);
        }
      } catch {
        if (!ignore) setError("Could not reach the server");
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    loadPosts();
    return () => {
      ignore = true;
    };
  }, [name, token]);

  if (loading) return <p className="mod-status">Loading…</p>;
  if (error) return <p className="mod-status mod-status--error">{error}</p>;

  return (
    <>
      <MembersPanel key={name} communityName={name} />
      <CommunityPosts communityName={name} posts={posts} />
    </>
  );
}

export default ModQueuePage;
