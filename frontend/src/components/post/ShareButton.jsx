import { IoArrowRedoOutline } from 'react-icons/io5';

function ShareButton({ postId }) {
    function handleShare() {
        const url = `${window.location.origin}/post/${postId}`;
        navigator.clipboard.writeText(url);
    }

    return (
        <button className="action-pill" onClick={handleShare}>
            <IoArrowRedoOutline />
            Share
        </button>
    );
}

export default ShareButton;