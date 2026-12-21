import { useState } from "react";
import { useAuth } from "../../context/AuthContext";

function CommentForm({ postId, parentId = null, comment, placeholder, onSave, onCancel }) {
    const { user, token, openAuthModal } = useAuth();
    const startsExpanded = Boolean(comment || parentId);
    const [expanded, setExpanded] = useState(startsExpanded);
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
            const payload = comment
                ? { body: text.trim() }
                : { body: text.trim(), ...(parentId ? { parent: parentId } : {}) };
            const response = await fetch(`/api/comments/${path}`, {
                method: comment ? "PATCH" : "POST",
                headers: {
                    "Content-Type": "application/json",
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
                body: JSON.stringify(payload),
            });
            const data = await response.json();
            if (!response.ok) {
                setError(data.error || "Could not save your comment.");
                return;
            }
            onSave(data);
            if (!comment) {
                setText("");
                if (!parentId) setExpanded(false);
            }
        } catch {
            setError("Could not reach the server. Try again.");
        } finally {
            setSaving(false);
        }
    }

    function handleCancel() {
        setError("");
        if (onCancel) {
            onCancel();
        } else {
            setText("");
            setExpanded(false);
        }
    }

    if (!user || (!expanded && !startsExpanded)) {
        return (
            <button
                type="button"
                className="comment-prompt-pill"
                onClick={() => {
                    if (!user) {
                        openAuthModal("login");
                    } else {
                        setExpanded(true);
                    }
                }}
            >
                {placeholder || "Join the conversation"}
            </button>
        );
    }

    return (
        <form className="comment-form" onSubmit={submit}>
            <textarea
                aria-label={comment ? "Edit comment" : parentId ? "Reply to comment" : "Join the conversation"}
                placeholder={placeholder || (parentId ? "Write a reply..." : "Join the conversation")}
                autoFocus
                value={text}
                disabled={saving}
                onChange={(event) => setText(event.target.value)}
            />
            {error && <p role="alert">{error}</p>}
            <div className="comment-form-footer">
                <span className="comment-format-label" title="Markdown supported">
                    Aa
                </span>
                <div className="comment-actions">
                    <button type="button" onClick={handleCancel} disabled={saving}>
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={saving || !text.trim() || text.trim() === comment?.body}
                    >
                        {saving ? "Saving…" : comment ? "Save" : parentId ? "Reply" : "Comment"}
                    </button>
                </div>
            </div>
        </form>
    );
}

export default CommentForm;
