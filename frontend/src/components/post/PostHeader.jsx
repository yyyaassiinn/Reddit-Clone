import AuthorLink from "../shared/AuthorLink";
import "./PostHeader.css";

function PostHeader({ post, children }) {
    return (
        <div className="post-header">
            <span className="community">r/{post.community?.name ?? post.community}</span>
            <span>•</span>
            <AuthorLink author={post.author} />
            <span>•</span>
            <span>{new Date(post.createdAt).toLocaleDateString()}</span>
            {post.editedAt && <span title={new Date(post.editedAt).toLocaleString()}>• Edited</span>}
            {children}
        </div>
    );
}

export default PostHeader;
