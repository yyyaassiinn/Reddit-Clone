import { useRef, useState } from "react";
import { PiDotsThreeBold, PiPencilSimple, PiTrash } from "react-icons/pi";
import ConfirmModal from "../moderation/ConfirmModal";
import CommentForm from "./CommentForm";
import { useAuth } from "../../context/AuthContext";
import VoteButtons from "../post/VoteButtons";

export default function Comment({ comment, onEdit, onDelete }) {
    const { token } = useAuth();
    const [editing, setEditing] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);

    const dialog = useRef(null);
    const [deleting, setDeleting] = useState(false);
    const [error, setError] = useState("");

    async function deleteComment() {
        setDeleting(true);
        try {
            const response = await fetch(`/api/comments/${comment._id}`, {
                method: "DELETE",
                headers: token ? { Authorization: `Bearer ${token}` } : {},
            });
            if (response.status !== 204) throw new Error();
            onDelete(comment._id);
        } catch {
            setError("Could not delete your comment. Try again.");
            setDeleting(false);
            dialog.current?.close();
        }
    }

    function edit() {
        setMenuOpen(false);
        setEditing(true);
    }

    function save(changes) {
        onEdit(changes);
        setEditing(false);
    }

    return (
        <article className="comment">
            {comment.post?.title && <strong>{comment.post.title}</strong>}
            <div className="comment-author">
                <img src={comment.author?.avatar || "/default-avatar.png"} alt="" />
                {comment.author ? `u/${comment.author.username}` : "[deleted]"}
                {comment.editedAt && <span title={new Date(comment.editedAt).toLocaleString()}>* Edited</span>}

            </div>
            {editing ? (
                <CommentForm comment={comment} onSave={save} onCancel={() => setEditing(false)} />
            ) : (
                <>
                    <p className="comment-text">{comment.body}</p>
                    <div className="comment-footer">
                        <VoteButtons
                            voteUrl={`/api/comments/${comment._id}/vote`}
                            initialScore={comment.score ?? 0}
                            initialVote={comment.myVote ?? 0}
                        />
                        {comment.canEdit && (
                            <div className="comment-controls"
                                onBlur={event => {
                                    if (!event.currentTarget.contains(event.relatedTarget)) setMenuOpen(false);
                                }}
                                onKeyDown={event => {
                                    if (event.key === "Escape") setMenuOpen(false);
                                }}>
                                <button className="comment-options" type="button" aria-label="Comment options"
                                    aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
                                    <PiDotsThreeBold size={20} />
                                </button>
                                {menuOpen && (
                                    <div className="comment-dropdown">
                                        <button type="button" onClick={edit}>
                                            <PiPencilSimple size={18} /> Edit Comment
                                        </button>
                                        <button type="button" onClick={() => {
                                            setMenuOpen(false);
                                            setError("");
                                            dialog.current.showModal();
                                        }}>
                                            <PiTrash size={18} /> Delete Comment
                                        </button>
                                    </div>
                                )}
                                {error && <p role="alert">{error}</p>}
                                <dialog ref={dialog} aria-label="Delete comment"
                                    onCancel={event => { if (deleting) event.preventDefault(); }}>
                                    <ConfirmModal
                                        title="Delete comment?"
                                        message="This permanently deletes your comment. Replies will stay in the discussion."
                                        confirmText="Delete"
                                        busy={deleting}
                                        onConfirm={deleteComment}
                                        onCancel={() => dialog.current.close()}
                                    />
                                </dialog>
                            </div>
                        )}
                    </div>
                </>
            )}
        </article>
    );
}
