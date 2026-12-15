import { useState } from "react";
import PostCard from "./PostCard";
import "./Moderation.css";

export default function CommunityPosts({ communityName, posts }) {
  const [communityPosts, setCommunityPosts] = useState(posts);
  const [error, setError] = useState(null);
  const isMod = true;

  const moderate = async (postId, action, body) => {
    setError(null);
    try {
      const response = await fetch(`/api/moderation/${postId}/${action}`, {
        method: "PATCH",
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Something went wrong");
        return;
      }

      setCommunityPosts((prevPosts) =>
        prevPosts.map((post) =>
          post._id === postId ? { ...data, author: post.author } : post,
        ),
      );
    } catch {
      setError("Could not reach the server");
    }
  };

  const removepost = (postId) => moderate(postId, "remove");
  const approvePost = (postId) => moderate(postId, "approve");
  const markSpam = (postId) => moderate(postId, "spam");
  const toggleField = (postId, field) => moderate(postId, "flags", { field });

  return (
    <div className="mod-community">
      <h2>Posts in r/{communityName}</h2>
      {error && <p className="mod-status--error">{error}</p>}
      {communityPosts.length === 0 ? (
        <p>No posts in this community.</p>
      ) : (
        <ul className="mod-list">
          {communityPosts.map((post) => (
            <PostCard
              key={post._id}
              post={post}
              isMod={isMod}
              onRemove={removepost}
              onApprove={approvePost}
              onToggle={toggleField}
              onSpam={markSpam}
              communityName={communityName}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
