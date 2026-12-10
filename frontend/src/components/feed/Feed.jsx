import Post from "../post/Post";
import "./Feed.css";
function Feed(props) {
    return (
        <div className="feed">
            {props.posts.map((post) => <Post key={post._id} post={post} />)}
        </div>
    );
}
export default Feed;