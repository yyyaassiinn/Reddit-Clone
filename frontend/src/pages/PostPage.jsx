import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { PiArrowLeftBold } from "react-icons/pi";
import { useAuth } from "../context/AuthContext";
import Post from "../components/post/Post";
import CommentSection from "../components/Comments/CommentSection";
import CommunitySidebar from "../components/Community/CommunitySidebar";
import { addRecentPost } from "../utils/recentPosts";
import "./PostPage.css";

export default function PostPage() {
    const { id } = useParams();
    const { token } = useAuth();
    const { state } = useLocation();
    const navigate = useNavigate();
    const [result, setResult] = useState(null);
    const { post, error } = result?.id === id && result.token === token ? result : {};

    useEffect(() => {
        const controller = new AbortController();
        const headers = token ? { Authorization: `Bearer ${token}` } : {};
        const options = { headers, signal: controller.signal };

        async function loadPost() {
            const response = await fetch(`/api/posts/${encodeURIComponent(id)}`, options);
            if (!response.ok) throw new Error("This post is unavailable.");
            const data = await response.json();
            addRecentPost(data);

            if (!data.community?.name) throw new Error("This community is unavailable.");
            const community = await fetch(`/api/communities/${encodeURIComponent(data.community.name)}`, options);
            if (!community.ok) throw new Error("This community is unavailable.");
            const post = { ...data, community: await community.json() };
            addRecentPost(post);
            setResult({ id, token, post });
        }

        window.scrollTo(0, 0);
        loadPost().catch(err => {
            if (!controller.signal.aborted) setResult({ id, token, error: err.message });
        });
        return () => controller.abort();
    }, [id, token]);

    function goBack() {
        if (state?.fromFeed) navigate(-1);
        else navigate(post ? `/r/${post.community.name}` : "/", { replace: true });
    }

    function changePost(changes) {
        if (!changes) return goBack();
        setResult(previous => ({ ...previous, post: { ...previous.post, ...changes } }));
    }

    function changeCount(delta) {
        setResult(previous => {
            const commentCount = Math.max(0, (previous.post.commentCount ?? 0) + delta);
            return { ...previous, post: { ...previous.post, commentCount } };
        });
    }

    return (
        <div className="post-page">
            <div className="post-discussion">
                <button className="action-pill post-back" type="button" aria-label="Back" onClick={goBack}>
                    <PiArrowLeftBold />
                </button>
                {error && <p role="alert">{error}</p>}
                {!post && !error && <p role="status">Loading post…</p>}
                {post && (
                    <>
                        <Post post={post} onChange={changePost} />
                        <div id="comments">
                            <CommentSection postId={id} onCountChange={changeCount} />
                        </div>
                    </>
                )}
            </div>
            {post && <aside><CommunitySidebar community={post.community} /></aside>}
        </div>
    );
}
