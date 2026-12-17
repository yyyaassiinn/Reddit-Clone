import { useState, useRef, useEffect } from "react";
import Feed from "../components/feed/Feed";

function FeedPage() {
    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(false);
    const [hasMore, setHasMore] = useState(true);
    const [tab, setTab] = useState("foryou");   // "foryou" | "following"
    const [sort, setSort] = useState("best");   // "best" | "hot" | "new" | "top"
    const [t, setT] = useState("day");          // "day" | "week" | "all"
    const bottomRef = useRef(null);
    const pageRef = useRef(1);
    const hasMoreRef = useRef(true);
    const isFetchingRef = useRef(false);

    async function loadMore() {
        if (isFetchingRef.current || !hasMoreRef.current) return;

        isFetchingRef.current = true;
        setLoading(true);

        try {
            const data = await getPosts(pageRef.current); // TODO: getPost should be in the backend (api)
            // Data is an object with 2 things {posts , hasMore}
            setPosts((prev) => [...prev, ...data.posts]);
            pageRef.current += 1;
            hasMoreRef.current = data.hasMore;
            setHasMore(data.hasMore);
        } catch (err) {
            console.error("Failed to load posts:", err);
        } finally {
            isFetchingRef.current = false;
            setLoading(false);
        }
    }

    useEffect(() => {
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting) {
                    loadMore();
                }
            },
            { rootMargin: "200px" }
        );

        if (bottomRef.current) observer.observe(bottomRef.current);

        return () => observer.disconnect();
    }, []);

    return (
        <div className="feed-page">
            <div className="feed-tabs">
                <button
                    className={tab === "foryou" ? "feed-tab active" : "feed-tab"}
                    onClick={() => setTab("foryou")}
                >
                    For You
                </button>
                <button
                    className={tab === "following" ? "feed-tab active" : "feed-tab"}
                    onClick={() => setTab("following")}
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
            <Feed posts={posts} />

            {loading && <p className="feed-status">Loading...</p>}

            {hasMore ? (
                <div ref={bottomRef} />
            ) : (
                <p className="feed-status">You've reached the end of the feed</p>
            )}
        </div>
    );
}

export default FeedPage;