import { useState, useRef, useEffect } from "react";
import Feed from "../components/feed/Feed";



async function getPosts(pageNumber, session, tab, sort) {
    let url = `/api/feed/${tab}?page=${pageNumber}`;
    if (session) url += `&session=${session}`;
    if (tab === "following") url += `&sort=${sort}`;

    const res = await fetch(url);
    if (!res.ok) throw new Error(`Feed request failed (${res.status})`);
    return res.json();
}
function FeedPage() {
    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(false);
    const [hasMore, setHasMore] = useState(true);
    const [tab, setTab] = useState("foryou");   // "foryou" | "following"
    const [sort, setSort] = useState("best");   // "best" | "hot" | "new" | "top"
    const bottomRef = useRef(null);
    const sessionRef = useRef(null);
    const pageRef = useRef(1);
    const hasMoreRef = useRef(true);
    const isFetchingRef = useRef(false);
    const requestIdRef = useRef(0);
    async function loadMore() {
        if (isFetchingRef.current || !hasMoreRef.current) return;

        isFetchingRef.current = true;
        setLoading(true);

        const requestId = requestIdRef.current;
        try {
            const data = await getPosts(pageRef.current, sessionRef.current, tab, sort);
            if (requestId !== requestIdRef.current) return;
            sessionRef.current = data.sessionStart;
            if (data.reset) {
                setPosts(data.posts);
            } else {
                setPosts((prev) => [...prev, ...data.posts]);
            }
            pageRef.current = data.nextPage;
            hasMoreRef.current = data.nextPage !== null;
            setHasMore(data.nextPage !== null);
        } catch (err) {
            console.error("Failed to load posts:", err);
        } finally {
            if (requestId === requestIdRef.current) {
                isFetchingRef.current = false;
                setLoading(false);
            }
        }
    }

    useEffect(() => {
        requestIdRef.current += 1;
        isFetchingRef.current = false;
        sessionRef.current = null;
        pageRef.current = 1;
        hasMoreRef.current = true;
        setHasMore(true);
        setPosts([]);
        loadMore();
    }, [tab, sort]);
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
    }, [tab, sort, hasMore]);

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
            <Feed posts={posts} onPostsChange={setPosts} />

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