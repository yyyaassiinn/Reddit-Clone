import Post from "../post/Post";
import useFeedScroll from "../../utils/useFeedScroll";
import "./Feed.css";

function Feed({ posts, onPostsChange }) {
    useFeedScroll(posts.length > 0);

    function changePost(id, changes) {
        onPostsChange(previous => changes
            ? previous.map(post => post._id === id ? { ...post, ...changes } : post)
            : previous.filter(post => post._id !== id)
        );
    }

    return (
        <div className="feed">
            {posts.map(post => (
                <Post key={post._id} post={post} onChange={changes => changePost(post._id, changes)} />
            ))}
        </div>
    );
}
export default Feed;
