import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import CommunityHeader from "../components/Community/CommunityHeader";
import CommunitySidebar from "../components/Community/CommunitySidebar";
import CommunityFeed from "../components/Community/CommunityFeed";
import { addRecentCommunity } from "../utils/recentCommunities";
import { useAuth } from "../context/AuthContext";
import "./CommunityPage.css";

function CommunityPage() {
    const { name } = useParams();
    const { token } = useAuth();

    const [community, setCommunity] = useState(null);
    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let ignore = false;

        async function loadCommunity() {
            setLoading(true);
            setError("");
            setCommunity(null);
            setPosts([]);

            try {
                const headers = token ? { Authorization: `Bearer ${token}` } : {};
                const safeName = encodeURIComponent(name);

                const res = await fetch(`/api/communities/${safeName}`, { headers });
                const data = await res.json();
                if (ignore) return;

                if (!res.ok) {
                    setError(data.error || "Something went wrong");
                    return;
                }
                setCommunity(data);
                addRecentCommunity(data.name);

                const postsRes = await fetch(`/api/communities/${safeName}/posts`, { headers });
                if (ignore || !postsRes.ok) return;
                const postsData = await postsRes.json();
                if (ignore) return;
                setPosts(postsData.map((post) => ({ ...post, community: { name: data.name }, votes: post.score })));
            } catch {
                if (!ignore) setError("Could not reach the server");
            } finally {
                if (!ignore) setLoading(false);
            }
        }

        loadCommunity();

        return () => { ignore = true; };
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

    if (error) {
        return (
            <div className="community-page">
                <h2>{error}</h2>
            </div>
        );
    }

    return (
        <div className="community-page">
            <CommunityHeader community={community} onMembershipChange={handleMembershipChange} />

            <div className="community-page__body">
                <div className="community-page__main">
                    <CommunityFeed posts={posts} onPostsChange={setPosts} />
                </div>

                <aside className="community-page__sidebar">
                    <CommunitySidebar community={community} />
                </aside>
            </div>
        </div>
    );
}

export default CommunityPage;