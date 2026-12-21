import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { PiChatCircle,PiX } from "react-icons/pi";
import EditDeleteMenu from "../shared/EditDeleteMenu";
import AuthorLink from "../shared/AuthorLink";
import CommentForm from "./CommentForm";
import { useAuth } from "../../context/AuthContext";
import VoteButtons from "../post/VoteButtons";
import ConfirmModal from "../moderation/ConfirmModal";

export default function Comment({
  comment,
  postId,
  onReply,
  onEdit,
  onDelete,
  depth = 0,
}) {
  const { user, token, openAuthModal } = useAuth();
  const [editing, setEditing] = useState(false);
  const [replying, setReplying] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [removeError, setRemoveError] = useState("");
  const replies = comment.replies || [];
  const { hash } = useLocation();
  const article = useRef(null);
  const selected = postId && hash === `#comment-${comment._id}`;
  const discussion =
    !postId && comment.post?._id
      ? `/post/${comment.post._id}#comment-${comment._id}`
      : null;

  useEffect(() => {
    if (selected) article.current.scrollIntoView({ block: "center" });
  }, [selected]);

  function edit() {
    setReplying(false);
    setEditing(true);
  }

  function save(changes) {
    onEdit(changes);
    setEditing(false);
  }
  async function removeAsMod() {
    setConfirmOpen(false);
    setRemoveError("");
    try {
      const response = await fetch(
        `/api/moderation/comments/${comment._id}/remove`,
        {
          method: "PATCH",
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      const data = await response.json();
      if (!response.ok) {
        setRemoveError(data.error || "Could not remove the comment.");
        return;
      }
      onEdit({
        _id: comment._id,
        removed: true,
        body: "",
        canEdit: false,
        canRemove: false,
      });
    } catch {
      setRemoveError("Could not reach the server. Try again.");
    }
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
    <article
      ref={article}
      aria-current={selected ? "location" : undefined}
      className={`comment${depth > 0 ? " comment--nested" : ""}`}
    >
      {discussion && (
        <strong>
          <Link to={discussion} state={{ fromFeed: true }}>
            {comment.post.title}
          </Link>
        </strong>
      )}
      <div className="comment-author">
        <img src={comment.author?.avatar || "/default-avatar.png"} alt="" />
        <AuthorLink author={comment.author} />
        {comment.editedAt && (
          <span title={new Date(comment.editedAt).toLocaleString()}>
            * Edited
          </span>
        )}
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
      {comment.removed ? (
        <p className="comment-text comment-text--removed">
          [ Removed by moderator ]
        </p>
      ) : editing ? (
        <CommentForm
          comment={comment}
          onSave={save}
          onCancel={() => setEditing(false)}
        />
      ) : (
        <>
          <p className="comment-text">
            {discussion ? (
              <Link to={discussion} state={{ fromFeed: true }}>
                {comment.body}
              </Link>
            ) : (
              comment.body
            )}
          </p>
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
            {comment.canRemove && !comment.canEdit && (
              <button
                type="button"
                className="comment-reply-btn"
                onClick={() => setConfirmOpen(true)}
              >
                <PiX size={18} />
                <span>Remove</span>
              </button>
            )}
          </div>
          {removeError && <p role="alert">{removeError}</p>}
          {confirmOpen && (
            <ConfirmModal
              title="Remove comment?"
              message="Everyone will see that a moderator removed it. Replies will stay."
              confirmText="Remove"
              onConfirm={removeAsMod}
              onCancel={() => setConfirmOpen(false)}
            />
          )}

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
