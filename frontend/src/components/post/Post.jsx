import "./Post.css";
import PostActions from "./PostActions";
import PostBody from "./PostBody";
import PostHeader from "./PostHeader";
import PostAI from "./PostAI";
function Post({ post }) {
    return (
        <div className="post-card">
            <PostHeader post={post}></PostHeader>
            <PostBody post={post}></PostBody>
            <PostActions post={post}></PostActions>
            {post && (
                <PostAI
                    postId={post._id}
                    initialSummary={post.summary}
                    initialTranslation={post.translation}
                />
            )}
        </div>
    )
}
export default Post;