import { useParams } from "react-router-dom";
import CommentSection from "../components/Comments/CommentSection";

// TEMP: only shows the comments until a "get one post" route exists
function PostPage() {
    const { postId } = useParams();
    return <CommentSection postId={postId} />;
}

export default PostPage;