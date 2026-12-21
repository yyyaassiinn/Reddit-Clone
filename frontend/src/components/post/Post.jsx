import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import EditDeleteMenu from "../shared/EditDeleteMenu";
import PostHeader from "./PostHeader";
import PostBody from "./PostBody";
import PostActions from "./PostActions";
import PostAI from "./PostAI";
import EditPost from "./EditPost";
import "./Post.css";

function Post({ post, onChange }) {
    const { user } = useAuth();
    const [editing, setEditing] = useState(false);
    const isOwner = user?.id && user.id === post.author?._id;

    function save(changes) {
        setEditing(false);
        onChange(changes);
    }

    return (
        <article className="post-card">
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
            <PostBody post={post}>
                {isOwner && editing && (
                    <EditPost post={post} onSave={save} onCancel={() => setEditing(false)} />
                )}
            </PostBody>
            <PostActions post={post} />
            <PostAI key={post.editedAt} postId={post._id}
                initialSummary={post.summary} initialTranslation={post.translation} />
        </article>
    );
}

export default Post;
