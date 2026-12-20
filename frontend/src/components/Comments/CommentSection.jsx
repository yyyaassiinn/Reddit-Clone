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

    useEffect(() => {
        const controller = new AbortController();
        const url = postId ? `/api/comments/posts/${postId}` : commentsUrl;
        async function loadComments() {
            try {
                const response = await fetch(url, {
                    signal: controller.signal,
                    headers: token ? { Authorization: `Bearer ${token}` } : {},
                });
                if (!response.ok) throw new Error();
                setComments(await response.json());
            } catch {
                if (!controller.signal.aborted) setError("Could not load comments.");
            }
        }
        loadComments();
        return () => controller.abort();
    }, [postId, commentsUrl, token]);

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
        </section>
    );
}

export default CommentSection;
