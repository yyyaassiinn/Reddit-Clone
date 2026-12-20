import { useState } from "react";
import { useAuth } from "../../context/AuthContext";

function CommentForm({ postId, comment, onSave, onCancel }) {
    const { user, token, openAuthModal } = useAuth();
    const [text, setText] = useState(comment?.body ?? "");
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    async function submit(event) {
        event.preventDefault();
        if (!user) {
            openAuthModal("login");
            return;
        }
        if (saving || !text.trim()) return;
        setSaving(true);
        setError("");
        try {
            const path = comment ? comment._id : `posts/${postId}`;
            const response = await fetch(`/api/comments/${path}`, {
                method: comment ? "PATCH" : "POST",
                headers: {
                    "Content-Type": "application/json",
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
                body: JSON.stringify({ body: text.trim() }),
            });
            const data = await response.json();
            if (!response.ok) {
                setError(data.error || "Could not save your comment.");
                return;
            }
            onSave(data);
            if (!comment) setText("");
        } catch {
            setError("Could not reach the server. Try again.");
        } finally {
            setSaving(false);
        }
    }

    if (!user) {
        return (
            <div className="comment-form">
                <p>Log in or sign up to leave a comment.</p>
                <div className="comment-actions">
                    <button type="button" onClick={() => openAuthModal("login")}>
                        Log In
                    </button>
                    <button type="button" onClick={() => openAuthModal("signup")}>
                        Sign Up
                    </button>
                </div>
            </div>
        );
    }

    return (
        <form className="comment-form" onSubmit={submit}>
            <textarea
                aria-label={comment ? "Edit comment" : "Add a comment"}
                placeholder="Add a comment..."
                autoFocus={!!comment}
                value={text}
                disabled={saving}
                onChange={(event) => setText(event.target.value)}
            />
            {error && <p role="alert">{error}</p>}
            <div className="comment-actions">
                {comment && <button type="button" onClick={onCancel} disabled={saving}>Cancel</button>}
                <button type="submit" disabled={saving || !text.trim() || text.trim() === comment?.body}>
                    {saving ? "Saving…" : comment ? "Save" : "Submit"}
                </button>
            </div>
        </form>
    );
}

export default CommentForm;
