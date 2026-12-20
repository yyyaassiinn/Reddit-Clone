import { useState } from "react";
import "./PostBody.css";
function PostBody({ post, children }) {
    const [showImage, setShowImage] = useState(false);
    const hideImage = (post.spoiler || post.nsfw) && !showImage;

    return (<div className="post-body">
        <h3>{post.title}</h3>
        {children || <p>{post.body}</p>}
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