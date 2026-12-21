import "./PostActions.css";
import VoteButtons from "./VoteButtons";
import CommentButton from "./CommentButton";
import ShareButton from "./ShareButton";

function PostActions({ post, onOpen }) {
    function openComments() {
        if (onOpen) onOpen();
        else document.getElementById("comments")?.scrollIntoView();
    }

    return (
        <div className="post-actions">
            <VoteButtons voteUrl={`/api/posts/${post._id}/vote`} initialScore={post.score} initialVote={post.myVote} />
            <CommentButton count={post.commentCount ?? 0} onClick={openComments} />
            <ShareButton postId={post._id} />
        </div>
    );
}

export default PostActions;
