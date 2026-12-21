import { useState } from "react";
import { Link } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import "./PostBody.css";

function PostBody({ post, postUrl, children }) {
    const [showImage, setShowImage] = useState(false);
    const hideImage = (post.spoiler || post.nsfw) && !showImage;

    return (<div className="post-body">
        <h3>
            {postUrl ? <Link to={postUrl} state={{ fromFeed: true }}>{post.title}</Link> : post.title}
        </h3>
        {children || (
            <div className="post-text">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{post.body}</ReactMarkdown>
            </div>
        )}
        {post.image && (
            <img
                src={post.image}
                alt=""
                className={`post-image ${hideImage ? "post-image--hidden" : ""}`}
                onClick={() => hideImage && setShowImage(true)}
                title={hideImage ? "Click to see image" : undefined}
            />
        )}
    </div>);
}
export default PostBody;
