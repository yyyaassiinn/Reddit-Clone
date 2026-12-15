import { useState, useEffect } from "react";
import CommentForm from "./CommentForm";
import "./Comments.css";
function CommentSection({ postId }) {
    const [comments, setComments] = useState([]);
    async function fetchComments() {
        const response = await fetch('/api/comments/posts/' + postId);
        const data = await response.json();
        setComments(data);

    }
    function handleCommentAdded(newComment) {
        setComments((prevComments) => [newComment, ...prevComments]);
    }
    useEffect(() => {
        fetchComments();
    }, [postId]);
    return (
        <div className="comment-section">
            <CommentForm postId={postId} onCommentAdded={handleCommentAdded} />
            {comments.map((comment) => (
                <div key={comment._id} className="comment">
                    <p>u/{comment.author?.username}</p>
                    <p>{comment.body}</p>
                </div>
            ))}
        </div>
    );
}
export default CommentSection;