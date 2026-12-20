import { useState } from "react";
import "./PostActions.css";
import VoteButtons from "./VoteButtons";
import CommentButton from "./CommentButton";
import ShareButton from "./ShareButton";
import CommentSection from "../Comments/CommentSection";

function PostActions({ post }) {
    const [open, setOpen] = useState(false);
    const [count, setCount] = useState(post.commentCount ?? 0);

    return (
        <>
            <div className="post-actions">
                <VoteButtons voteUrl={`/api/posts/${post._id}/vote`} initialScore={post.score} initialVote={post.myVote} />
                <CommentButton count={count} expanded={open} onClick={() => setOpen(!open)} />
                <ShareButton postId={post._id} />
            </div>
            {open && <CommentSection postId={post._id} onCountChange={delta => setCount(n => Math.max(0, n + delta))} />}
        </>
    );
}

export default PostActions;
