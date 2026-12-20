import { useEffect, useState } from "react";
import Comment from "./Comment";
import CommentForm from "./CommentForm";
import { useAuth } from "../../context/AuthContext";
import "./Comments.css";

function CommentSection({ postId, onCountChange, children }) {
    const { token } = useAuth();
    const [comments, setComments] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        const controller = new AbortController();
        const url = postId ? `/api/comments/posts/${postId}` : "/api/profile/comments";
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
    }, [postId, token]);

    function addComment(comment) {
        setComments(previous => [comment, ...previous]);
        onCountChange?.(1);
    }

    function removeComment(id) {
        setComments(previous => previous.filter(comment => comment._id !== id));
        onCountChange?.(-1);
    }

    function updateComment(changes) {
        setComments(previous => previous.map(comment =>
            comment._id === changes._id ? { ...comment, ...changes } : comment
        ));
    }

    if (error) return <p role="alert">{error}</p>;
    if (!comments) return <p role="status">Loading comments…</p>;
    if (!postId && !comments.length) return children;

    return (
        <section className="comment-section" aria-label="Comments">
            {postId && <CommentForm postId={postId} onSave={addComment} />}
            {comments.map(comment => (
                <Comment key={comment._id} comment={comment} onEdit={updateComment} onDelete={removeComment} />
            ))}
        </section>
    );
}

export default CommentSection;
