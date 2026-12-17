import "./PostHeader.css";
function PostHeader({ post }) {
    return (<div className="post-header">

        <span className="community">r/{post.community?.name ?? post.community}</span>
        <span>•</span>
        <span>u/{post.author?.username ?? post.author}</span>
        <span>•</span>
        <span>{new Date(post.createdAt).toLocaleDateString()}</span>
    </div>);
}
export default PostHeader;