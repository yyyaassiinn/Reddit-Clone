import { PiChatCircle } from "react-icons/pi";

export default function CommentButton({ count, expanded, onClick }) {
    return (
        <button className="comment-button" type="button" onClick={onClick}
            aria-label={`Comments (${count})`} aria-expanded={expanded}>
            <PiChatCircle size={18} /> {count}
        </button>
    );
}
