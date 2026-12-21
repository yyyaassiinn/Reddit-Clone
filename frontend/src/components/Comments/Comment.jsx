import { useState } from "react";
import { PiChatCircle } from "react-icons/pi";
import EditDeleteMenu from "../shared/EditDeleteMenu";
import CommentForm from "./CommentForm";
import { useAuth } from "../../context/AuthContext";
import VoteButtons from "../post/VoteButtons";

export default function Comment({ comment, postId, onReply, onEdit, onDelete, depth = 0 }) {
    const { user, openAuthModal } = useAuth();
    const [editing, setEditing] = useState(false);
    const [replying, setReplying] = useState(false);
    const [collapsed, setCollapsed] = useState(false);
    const replies = comment.replies || [];

    function edit() {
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
                            <EditDeleteMenu
                                label="Comment"
                                url={`/api/comments/${comment._id}`}
                                message="This permanently deletes your comment. Replies will stay in the discussion."
                                onEdit={edit}
                                onDelete={() => onDelete(comment._id)}
                            />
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
