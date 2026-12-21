import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import EditorToolbar from "../create-post/EditorToolbar";
import "../create-post/CreatePost.css";

export default function EditPost({ post, onSave, onCancel }) {
    const { token } = useAuth();
    const [body, setBody] = useState(post.body || "");
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const unchanged = !body.trim() || body.trim() === post.body?.trim();

    async function save(event) {
        event.preventDefault();
        if (saving || unchanged) return;
        setSaving(true);
        setError("");
        try {
            const response = await fetch(`/api/posts/${post._id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                body: JSON.stringify({ body: body.trim() }),
            });
            const data = await response.json();
            if (!response.ok) {
                setError(data.error || "Could not save your post.");
                return;
            }
            onSave({ ...data, summary: "", translation: "" });
        } catch {
            setError("Could not reach the server. Try again.");
        } finally {
            setSaving(false);
        }
    }

    return (
        <form className="cp-page post-editor" aria-label="Edit post" onSubmit={save}>
            <fieldset disabled={saving}>
                <EditorToolbar value={body} onChange={setBody} editing />
            </fieldset>
            {error && <div className="cp-error" role="alert">{error}</div>}
            <div className="cp-actions">
                <span className="cp-muted">{body.length} / 40,000</span>
                <button className="cp-btn" type="button" disabled={saving} onClick={onCancel}>Cancel</button>
                <button className="cp-btn cp-btn--blue" type="submit" disabled={saving || unchanged}>
                    {saving ? "Saving…" : "Save"}
                </button>
            </div>
        </form>
    );
}
