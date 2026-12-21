import { useEffect, useMemo, useState } from "react";
import Comment from "./Comment";
import CommentForm from "./CommentForm";
import { useAuth } from "../../context/AuthContext";
import "./Comments.css";

function buildCommentTree(flatComments) {
    const byId = new Map();
    const roots = [];

    for (const comment of flatComments) {
        byId.set(String(comment._id), { ...comment, replies: [] });
    }

    for (const node of byId.values()) {
        const parentKey = node.parent ? String(node.parent) : null;
        if (parentKey && byId.has(parentKey)) {
            byId.get(parentKey).replies.push(node);
        } else {
            roots.push(node);
        }
    }

    return roots;
}

function CommentSection({ postId, commentsUrl, onCountChange, children }) {
    const { token } = useAuth();
    const [comments, setComments] = useState(null);
    const [error, setError] = useState("");

    const [nextPage, setNextPage] = useState(null);
    const [loadingMore, setLoadingMore] = useState(false);

    useEffect(() => {
        const controller = new AbortController();
        const url = postId ? `/api/comments/posts/${postId}?page=1` : commentsUrl;
        setComments(null);
        setNextPage(null);
        setError("");

        async function loadComments() {
            try {
                const response = await fetch(url, {
                    signal: controller.signal,
                    headers: token ? { Authorization: `Bearer ${token}` } : {},
                });
                if (!response.ok) throw new Error();
                const data = await response.json();
                if (Array.isArray(data)) {
                    setComments(data);
                    setNextPage(null);
                } else {
                    setComments(data.comments ?? []);
                    setNextPage(data.nextPage ?? null);
                }
            } catch {
                if (!controller.signal.aborted) setError("Could not load comments.");
            }
        }
        loadComments();
        return () => controller.abort();
    }, [postId, commentsUrl, token]);

    async function loadMoreComments() {
        if (!postId || !nextPage || loadingMore) return;
        setLoadingMore(true);
        try {
            const response = await fetch(`/api/comments/posts/${postId}?page=${nextPage}`, {
                headers: token ? { Authorization: `Bearer ${token}` } : {},
            });
            if (!response.ok) throw new Error();
            const data = await response.json();
            const incoming = Array.isArray(data) ? data : (data.comments ?? []);
            setComments(previous => {
                const existing = previous || [];
                const seen = new Set(existing.map(c => String(c._id)));
                return [...existing, ...incoming.filter(c => !seen.has(String(c._id)))];
            });
            setNextPage(Array.isArray(data) ? null : (data.nextPage ?? null));
        } catch {
            setError("Could not load more comments.");
        } finally {
            setLoadingMore(false);
        }
    }

    function addComment(comment) {
        setComments(previous => [comment, ...(previous || [])]);
        onCountChange?.(1);
    }

    function removeComment(id) {
        setComments(previous => {
            if (!previous) return previous;
            const target = previous.find(comment => comment._id === id);
            const fallbackParent = target?.parent ?? null;
            return previous
                .filter(comment => comment._id !== id)
                .map(comment =>
                    String(comment.parent) === String(id)
                        ? { ...comment, parent: fallbackParent }
                        : comment
                );
        });
        onCountChange?.(-1);
    }

    function updateComment(changes) {
        setComments(previous => previous.map(comment =>
            comment._id === changes._id ? { ...comment, ...changes } : comment
        ));
    }

    const displayedComments = useMemo(() => {
        if (!comments) return [];
        return postId ? buildCommentTree(comments) : comments;
    }, [comments, postId]);

    if (error) return <p role="alert">{error}</p>;
    if (!comments) return <p role="status">Loading comments…</p>;
    if (!postId && !comments.length) return children;

    return (
        <section className="comment-section" aria-label="Comments">
            {postId && <CommentForm postId={postId} onSave={addComment} />}
            {displayedComments.map(comment => (
                <Comment
                    key={comment._id}
                    comment={comment}
                    postId={postId}
                    onReply={addComment}
                    onEdit={updateComment}
                    onDelete={removeComment}
                />
            ))}
            {nextPage && (
                <button
                    type="button"
                    className="comment-load-more"
                    onClick={loadMoreComments}
                    disabled={loadingMore}
                >
                    {loadingMore ? "Loading…" : "Load more comments"}
                </button>
            )}
        </section>
    );
}

export default CommentSection;
