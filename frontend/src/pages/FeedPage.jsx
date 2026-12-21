import { useState } from "react";
import Feed from "../components/feed/Feed";
import RecentPostsPanel from "../components/feed/RecentPostsPanel";
import useInfiniteFeed from "../hooks/useInfiniteFeed";
import { FeedSkeleton } from "../components/feed/PostSkeleton";
import { useAuth } from "../context/AuthContext";

function FeedPage() {
    const { token, user, openAuthModal } = useAuth();
    const [selectedTab, setSelectedTab] = useState("foryou");
    const tab = user ? selectedTab : "foryou";
    const [sort, setSort] = useState("best");   // "best" | "hot" | "new" | "top"
    const url = tab === "following" ? `/api/feed/following?sort=${sort}` : "/api/feed/foryou";
    const { posts, setPosts, loading, hasMore, bottomRef } = useInfiniteFeed(url, token);

    return (
        <div className="feed-layout">
            <div className="feed-page">
                <div className="feed-tabs">
                    <button
                        className={tab === "foryou" ? "feed-tab active" : "feed-tab"}
                        onClick={() => setSelectedTab("foryou")}
                    >
                        For You
                    </button>
                    <button
                        className={tab === "following" ? "feed-tab active" : "feed-tab"}
                        onClick={() => user ? setSelectedTab("following") : openAuthModal("login")}
                    >
                        Following
                    </button>
                </div>
                {tab === "following" && (
                    <select
                        className="feed-select"
                        value={sort}
                        onChange={(e) => setSort(e.target.value)}
                    >
                        <option value="best">Best</option>
                        <option value="hot">Hot</option>
                        <option value="new">New</option>
                        <option value="top">Top</option>
                    </select>
                )}
                <Feed posts={posts} onPostsChange={setPosts} />

                {loading && <FeedSkeleton />}

                {hasMore ? (
                    <div ref={bottomRef} />
                ) : (
                    <p className="feed-status">You've reached the end of the feed</p>
                )}
            </div>

            <RecentPostsPanel />
        </div>
    );
}

export default FeedPage;