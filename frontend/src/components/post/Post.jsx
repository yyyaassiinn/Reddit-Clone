import { useState } from "react";
import { useMatch, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import EditDeleteMenu from "../shared/EditDeleteMenu";
import PostHeader from "./PostHeader";
import PostBody from "./PostBody";
import PostActions from "./PostActions";
import PostAI from "./PostAI";
import EditPost from "./EditPost";
import { addRecentPost } from "../../utils/recentPosts";
import "./Post.css";

function Post({ post, onChange }) {
    const { user } = useAuth();
    const [editing, setEditing] = useState(false);
    const isOwner = user?.id && user.id === post.author?._id;
    const navigate = useNavigate();
    const onPostPage = useMatch("/post/:id");
    const postUrl = `/post/${post._id}`;

    function openPost() {
        addRecentPost(post);
        navigate(postUrl, { state: { fromFeed: true } });
    }

    function handleCardClick(event) {
        const clickedLink = event.target.closest("a");
        if (clickedLink?.getAttribute("href")?.startsWith("/post/")) {
            addRecentPost(post);
            return;
        }
        if (event.target.closest("a, button, form, dialog, .post-image--hidden")) return;
        if (!window.getSelection()?.toString()) openPost();
    }

    function save(changes) {
        setEditing(false);
        onChange(changes);
    }

    return (
        <article className="post-card" onClick={onPostPage || editing ? undefined : handleCardClick}>
            <PostHeader post={post}>
                {isOwner && !editing && (
                    <EditDeleteMenu
                        label="Post"
                        url={`/api/posts/${post._id}`}
                        message="This permanently deletes the post and any attached image. This cannot be undone."
                        onEdit={post.removed || post.spam ? undefined : () => setEditing(true)}
                        onDelete={() => onChange(null)}
                    />
                )}
            </PostHeader>
            <PostBody post={post} postUrl={onPostPage || editing ? null : postUrl}>
                {isOwner && editing && (
                    <EditPost post={post} onSave={save} onCancel={() => setEditing(false)} />
                )}
            </PostBody>
            <PostActions post={post} onOpen={onPostPage ? null : openPost} />
                        <PostAI key={post.editedAt} postId={post._id}
                initialSummary={post.summary} initialTranslation={post.translation}
                canSummarize={(post.body || "").trim().length >= 300 || Boolean(post.image)} />
        </article>
    );
}

export default Post;
