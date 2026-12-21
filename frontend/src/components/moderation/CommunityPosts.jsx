import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import PostCard from "./PostCard";
import "./Moderation.css";

const TABS = [
  { key: "all", label: "All" },
  { key: "removed", label: "Removed" },
  { key: "spam", label: "Spam" },
];

const matchesTab = (post, tabKey) => {
  if (tabKey === "all") return true;
  if (tabKey === "removed") return post.removed && !post.spam;
  if (tabKey === "spam") return post.spam;
  return false;
};

export default function CommunityPosts({ communityName, posts }) {
  const { token } = useAuth();
  const [communityPosts, setCommunityPosts] = useState(posts);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("all");
  const filteredPosts = communityPosts.filter((post) =>
    matchesTab(post, activeTab),
  );
  const isMod = true;

  const moderate = async (postId, action, body) => {
    setError(null);
    try {
      const response = await fetch(`/api/moderation/${postId}/${action}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          ...(body && { "Content-Type": "application/json" }),
        },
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
      <div className="mod-tabs">
        {TABS.map((tab) => {
          const count = communityPosts.filter((post) =>
            matchesTab(post, tab.key),
          ).length;
          return (
            <button
              key={tab.key}
              type="button"
              className={`mod-tab ${activeTab === tab.key ? "mod-tab--active" : ""}`}
              onClick={() => setActiveTab(tab.key)}
            >
              {tab.label} ({count})
            </button>
          );
        })}
      </div>
      {error && <p className="mod-status--error">{error}</p>}
      {filteredPosts.length === 0 ? (
        <p className="mod-status">
          {activeTab === "all"
            ? "No posts in this community."
            : "Nothing here."}
        </p>
      ) : (
        <ul className="mod-list">
          {filteredPosts.map((post) => (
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
