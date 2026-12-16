import "./Post.css";
import PostActions from "./PostActions";
import PostBody from "./PostBody";
import PostHeader from "./PostHeader";
function Post({ post }) {
    return (
        <div className="post-card">
            <PostHeader></PostHeader>
            <PostBody></PostBody>
            <PostActions post={post}></PostActions>
        </div>
    )
}
export default Post;