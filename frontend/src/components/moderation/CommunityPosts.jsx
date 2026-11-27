import { useState } from 'react';
import { CURRENT_USER, isModerator } from "../../mock/currentUser";
import PostCard from './PostCard';
import './Moderation.css';

export default function CommunityPosts({ community, posts }) {
  const [communityPosts, setCommunityPosts] = useState(posts.filter((post) => post.community === community.name));
  
  const isMod = isModerator(CURRENT_USER, community);  
   
  const removepost = (postId) => {
    setCommunityPosts((prevPosts) =>
      prevPosts.map((post) =>
        post.id === postId ? { ...post, removed: true , approved: false, spam: false } : post
      )
    );
  }
    const approvePost = (postId) => {
    setCommunityPosts((prevPosts) =>
      prevPosts.map((post) =>
        post.id === postId ? { ...post, removed: false , approved: true, spam: false } : post
      )
    );
  }
  const toggleField = (postId, field) => {
    setCommunityPosts((prevPosts) =>
      prevPosts.map((post) =>
        post.id === postId ? { ...post, [field]: !post[field] } : post
      )
    );}
      const markSpam = (postId) => {
    setCommunityPosts((prevPosts) =>
      prevPosts.map((post) =>
        post.id === postId ? { ...post, removed: true , approved: false, spam:true } : post
      )
    );
  }
  
  return (
    <div className="mod-community">
      <h2>Posts in r/{community.name}</h2>
        {communityPosts.length === 0 ? (
            <p>No posts in this community.</p>
        ) : (
            <ul className="mod-list">
              {communityPosts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  isMod={isMod}
                  onRemove={removepost}
                  onApprove={approvePost}
                  onToggle={toggleField}
                  onSpam={markSpam}
                />
              ))}
            </ul>
        )}
    </div>
  );






}