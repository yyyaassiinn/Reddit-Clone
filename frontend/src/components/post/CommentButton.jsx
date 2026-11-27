import { Link } from 'react-router-dom';

function CommentButton({ postId, count }) {

    return (
        <Link to={`/post/${postId}`} className="comment-button">
            💬 {count}
        </Link>
    );
}

export default CommentButton;