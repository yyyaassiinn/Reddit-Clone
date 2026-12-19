import { useState } from "react";
import { PiDotsThreeBold, PiPencilSimple } from "react-icons/pi";
import CommentForm from "./CommentForm";

export default function Comment({ comment, onEdit }) {
    const [editing, setEditing] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);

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
                    {comment.canEdit && (
                        <div className="comment-menu"
                            onBlur={event => {
                                if (!event.currentTarget.contains(event.relatedTarget)) setMenuOpen(false);
                            }}
                            onKeyDown={event => {
                                if (event.key === "Escape") setMenuOpen(false);
                            }}>
                            <button type="button" aria-label="Comment options"
                                aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
                                <PiDotsThreeBold size={20} />
                            </button>
                            {menuOpen && (
                                <button type="button" className="comment-edit" onClick={edit}>
                                    <PiPencilSimple size={18} /> Edit Comment
                                </button>
                            )}
                        </div>
                    )}
                </>
            )}
        </article>
    );
}
