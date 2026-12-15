import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { posts } from "../mock/posts";   // TEMP: posts stay mock until the posts route exists
import CommunityHeader from "../components/Community/CommunityHeader";
import CommunitySidebar from "../components/Community/CommunitySidebar";
import CommunityFeed from "../components/Community/CommunityFeed";
import "./CommunityPage.css";

function CommunityPage() {
    const { name } = useParams();

    const [community, setCommunity] = useState(null);  
    const [loading, setLoading] = useState(true);       
    const [error, setError] = useState("");             

    useEffect(() => {
        let ignore = false;   

        async function loadCommunity() {
            setLoading(true);
            setError("");
            setCommunity(null);

            try {
                const token = localStorage.getItem("token");
                const res = await fetch(`/api/communities/${encodeURIComponent(name)}`, {
                    headers: token ? { Authorization: `Bearer ${token}` } : {},
                });
                const data = await res.json();

                if (ignore) return;   

                if (!res.ok) {
                    setError(data.error || "Something went wrong");  
                } else {
                    setCommunity(data);
                }
            } catch {
                if (!ignore) setError("Could not reach the server");
            } finally {
                if (!ignore) setLoading(false);
            }
        }

        loadCommunity();

        return () => { ignore = true; };   
    }, [name]);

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
    // TEMP: this community's posts from the mock data
    const communityPosts = posts.filter(
        (post) => post.community.toLowerCase() === community.name.toLowerCase()
    );

    return (
        <div className="community-page">
            {}
             <CommunityHeader community={community} onMembershipChange={handleMembershipChange} />

            <div className="community-page__body">
                {}
                <div className="community-page__main">
                    <CommunityFeed posts={communityPosts} />
                </div>

                {}
                <aside className="community-page__sidebar">
                    <CommunitySidebar community={community} />
                </aside>
            </div>
        </div>
    );
}

export default CommunityPage;