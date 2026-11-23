import "./PostActions.css";
import VoteButtons from "./VoteButtons";
import CommentButton from "./CommentButton";
import ShareButton from "./ShareButton";
function PostActions() {

    return (
        <div className="post-actions">
            <VoteButtons></VoteButtons>
            <CommentButton></CommentButton>
            <ShareButton></ShareButton>
        </div>

    );
}

export default PostActions;