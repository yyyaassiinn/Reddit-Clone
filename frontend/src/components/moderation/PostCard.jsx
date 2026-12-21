import ModMenu from "./ModMenu";
import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import "./Moderation.css";
import ConfirmModal from "./ConfirmModal";
import { PiX, PiCheck, PiLock } from "react-icons/pi";

export default function PostCard({
  post,
  isMod,
  onRemove,
  onApprove,
  onToggle,
  onSpam,
  communityName,
}) {
  const { user } = useAuth();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [showSpoiler, setShowSpoiler] = useState(false);
  const removedMessage = post.spam
    ? "[ Removed as spam ]"
    : `[ Sorry, this post was removed by the moderators of r/${communityName} ]`;

  const isBlurred = post.spoiler && !showSpoiler && !post.removed;
  const hideImage =
    (post.spoiler || post.nsfw) && !showSpoiler && !post.removed;
  return (
    <li className={`mod-post ${post.removed ? "mod-post--removed" : ""}`}>
      <div className="mod-post-header">
        <span className="mod-post-author">
          u/{post.author?.username ?? "[deleted]"}
        </span>
        {post.modLabel && <span className="mod-badge-mod">MOD</span>}
      </div>

      <h3 className="mod-post-title">
        {post.title}
        {post.locked && (
          <span className="mod-lock" title="Comments are locked">
            <PiLock />
          </span>
        )}
      </h3>

      {(post.nsfw || post.spoiler || post.brandAffiliate) && (
        <div className="mod-chips">
          {post.nsfw && <span className="mod-chip mod-chip--nsfw">NSFW</span>}
          {post.spoiler && (
            <span className="mod-chip mod-chip--spoiler">Spoiler</span>
          )}
          {post.brandAffiliate && (
            <span className="mod-chip mod-chip--brand">Brand Affiliate</span>
          )}
        </div>
      )}

      <p
        className={`mod-post-body
          ${post.removed ? "mod-post-body--removed" : ""}
          ${isBlurred ? "mod-post-body--spoiler" : ""}`}
        onClick={() => isBlurred && setShowSpoiler(true)}
        title={isBlurred ? "Click to see spoiler" : undefined}
      >
        {post.removed ? removedMessage : post.body}
      </p>
      {post.image && !post.removed && (
        <img
          src={post.image}
          alt=""
          className={`mod-post-image ${hideImage ? "mod-post-image--hidden" : ""}`}
          onClick={() => hideImage && setShowSpoiler(true)}
          title={hideImage ? "Click to see image" : undefined}
        />
      )}

      {confirmOpen && (
        <ConfirmModal
          title="Remove post?"
          message="Are you sure you want to remove this post?"
          confirmText="Remove"
          onConfirm={() => {
            onRemove(post._id);
            setConfirmOpen(false);
          }}
          onCancel={() => setConfirmOpen(false)}
        />
      )}

      <div className="mod-post-footer">
        {isMod && onApprove && (
          <button
            type="button"
            title="Approve"
            className={`mod-icon-btn ${post.approved ? "mod-icon-btn--approved" : ""}`}
            onClick={() => onApprove(post._id)}
          >
            <PiCheck />
          </button>
        )}

        {isMod && onRemove && !post.removed && (
          <button
            type="button"
            title="Remove"
            className="mod-icon-btn"
            onClick={() => setConfirmOpen(true)}
          >
            <PiX />
          </button>
        )}

        {isMod && !post.removed && (
          <ModMenu
            post={post}
            isOwnPost={Boolean(user?.id) && post.author?._id === user.id}
            onToggle={onToggle}
            onSpam={onSpam}
          />
        )}
      </div>
    </li>
  );
}
