import { useRef, useState } from "react";
import { PiChatCircle, PiDotsThreeBold, PiPencilSimple, PiTrash } from "react-icons/pi";
import ConfirmModal from "../moderation/ConfirmModal";
import CommentForm from "./CommentForm";
import { useAuth } from "../../context/AuthContext";
import VoteButtons from "../post/VoteButtons";

export default function Comment({ comment, postId, onReply, onEdit, onDelete, depth = 0 }) {
    const { user, token, openAuthModal } = useAuth();
    const [editing, setEditing] = useState(false);
    const [replying, setReplying] = useState(false);
    const [collapsed, setCollapsed] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);

    const dialog = useRef(null);
    const [deleting, setDeleting] = useState(false);
    const [error, setError] = useState("");

    const replies = comment.replies || [];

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
        setReplying(false);
        setEditing(true);
    }

    function save(changes) {
        onEdit(changes);
        setEditing(false);
    }

    function handleReplyClick() {
        if (!user) {
            openAuthModal("login");
            return;
        }
        setEditing(false);
        setReplying((prev) => !prev);
    }

    function handleReplySaved(newReply) {
        onReply?.(newReply);
        setReplying(false);
        setCollapsed(false);
    }

    return (
        <article className={`comment${depth > 0 ? " comment--nested" : ""}`}>
            {comment.post?.title && <strong>{comment.post.title}</strong>}
            <div className="comment-author">
                <img src={comment.author?.avatar || "/default-avatar.png"} alt="" />
                {comment.author ? `u/${comment.author.username}` : "[deleted]"}
                {comment.editedAt && <span title={new Date(comment.editedAt).toLocaleString()}>* Edited</span>}
                {replies.length > 0 && (
                    <button
                        type="button"
                        className="comment-collapse-btn"
                        onClick={() => setCollapsed((prev) => !prev)}
                    >
                        {collapsed ? `[+${replies.length}]` : "[-]"}
                    </button>
                )}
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
                        {postId && (
                            <button
                                type="button"
                                className="comment-reply-btn"
                                onClick={handleReplyClick}
                            >
                                <PiChatCircle size={18} />
                                <span>Reply</span>
                            </button>
                        )}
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

                    {replying && postId && (
                        <div className="comment-reply-form">
                            <CommentForm
                                postId={postId}
                                parentId={comment._id}
                                onSave={handleReplySaved}
                                onCancel={() => setReplying(false)}
                            />
                        </div>
                    )}
                </>
            )}

            {!collapsed && replies.length > 0 && (
                <div className="comment-replies">
                    {replies.map((reply) => (
                        <Comment
                            key={reply._id}
                            comment={reply}
                            postId={postId}
                            onReply={onReply}
                            onEdit={onEdit}
                            onDelete={onDelete}
                            depth={depth + 1}
                        />
                    ))}
                </div>
            )}
        </article>
    );
}
