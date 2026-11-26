import ModMenu from "./ModMenu";
import { useState } from "react";
import "./Moderation.css";
import ConfirmModal from "./ConfirmModal";
import {PiX,PiCheck} from "react-icons/pi";
export default function PostCard({ post, isMod, onRemove , onApprove}) {
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <li className={`mod-post ${post.removed ? "mod-post--removed" : ""}`}>
      <span className="mod-post-author">u/{post.author}</span>
      <h3 className="mod-post-title">{post.title}</h3>
      <p
        className={`mod-post-body ${post.removed ? "mod-post-body--removed" : ""}`}
      >
        {post.removed
          ? `[ Sorry, this post was removed by the moderators of r/${post.community} ]`
          : post.body}
      </p>
      {confirmOpen && (
        <ConfirmModal
          title="Remove post?"
          message="Are you sure you want to remove this post?"
          confirmText="Remove"
          onConfirm={() => {
            onRemove(post.id);
            setConfirmOpen(false);
          }}
          onCancel={() => setConfirmOpen(false)}
        />
      )}
      <div className="mod-post-footer">
        {isMod && onApprove &&  (
          <button type="button" title="Approve" className={`mod-icon-btn ${post.approved ? "mod-icon-btn--approved" : ""}`} onClick={() => onApprove(post.id)}>
            <PiCheck />
          </button>
        )}
        {isMod && onRemove && !post.removed && (
          <button type="button" title="Remove" className="mod-icon-btn" onClick={() => setConfirmOpen(true)}>
            <PiX />
          </button>
        )}
        {isMod && !post.removed && (
          <ModMenu onRemove={() => setConfirmOpen(true)} />
        )}
      </div>
    </li>
  );
}
