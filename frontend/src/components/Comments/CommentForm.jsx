import { useState } from "react";
function CommentForm({ postId, onCommentAdded }) {
    const [newComment, setNewComment] = useState("");
    async function fetchnewComment() {
        const response = await fetch('/api/comments/posts/' + postId, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ body: newComment })
        });

        const data = await response.json();
        onCommentAdded(data);
        setNewComment("");
    }


    return (
        <div className="comment-form">
            <textarea
                placeholder="Add a comment..."
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
            />
            <button onClick={fetchnewComment} disabled={newComment.trim() === ""} >Submit</button>
        </div>
    );
}
export default CommentForm;