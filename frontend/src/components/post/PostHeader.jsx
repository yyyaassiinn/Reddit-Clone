import "./PostHeader.css";
function PostHeader({ post }) {
    return (<div className="post-header">

        <span className="community">r/{post.community?.name ?? post.community}</span>
        <span>•</span>
        <span>{post.author ? `u/${post.author.username ?? post.author}` : "[deleted]"}</span>
        <span>•</span>
        <span>{new Date(post.createdAt).toLocaleDateString()}</span>
    </div>);
}
export default PostHeader;