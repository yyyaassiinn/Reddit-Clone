import "./PostBody.css";
function PostBody({ post }) {
    return (<div className="post-body">
        <h3>{post.title}</h3>
        <p>{post.body}</p>
    </div>);
}
export default PostBody;