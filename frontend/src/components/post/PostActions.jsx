import "./PostActions.css";
import VoteButtons from "./VoteButtons";
import CommentButton from "./CommentButton";
import ShareButton from "./ShareButton";
function PostActions({ post }) {

    return (
        <div className="post-actions">
            <VoteButtons postId={post._id} initialScore={post.score} initialVote={post.myVote}></VoteButtons>
            <CommentButton></CommentButton>
            <ShareButton></ShareButton>
        </div>

    );
}

export default PostActions;