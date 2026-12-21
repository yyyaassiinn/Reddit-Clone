import { useState, useRef, useEffect } from "react";

// Infinite scroll for any feed endpoint that returns
// { posts, nextPage, sessionStart, reset }.
// url: the endpoint with its filters, e.g. "/api/feed/following?sort=best".
// When url changes (new tab, sort or community) the feed starts over.
async function getPosts(url, pageNumber, session, token) {
    let fullUrl = `${url}${url.includes("?") ? "&" : "?"}page=${pageNumber}`;
    if (session) fullUrl += `&session=${session}`;

    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const res = await fetch(fullUrl, { headers });
    if (!res.ok) throw new Error(`Feed request failed (${res.status})`);
    return res.json();
}

function useInfiniteFeed(url, token) {
    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(false);
    const [hasMore, setHasMore] = useState(true);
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
            const data = await getPosts(url, pageRef.current, sessionRef.current, token);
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
    }, [url, token]);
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
    }, [url, token, hasMore]);

    return { posts, setPosts, loading, hasMore, bottomRef };
}

export default useInfiniteFeed;
