import "./PostSkeleton.css";

function PostSkeleton() {
    return (
        <div className="post-skeleton" aria-hidden="true">
            <div className="sk-row">
                <div className="sk sk-avatar" />
                <div className="sk sk-meta" />
            </div>
            <div className="sk sk-title" />
            <div className="sk sk-line" />
            <div className="sk sk-line" />
            <div className="sk sk-line short" />
            <div className="sk-row sk-actions">
                <div className="sk sk-pill wide" />
                <div className="sk sk-pill" />
                <div className="sk sk-pill" />
                <div className="sk sk-pill" />
            </div>
        </div>
    );
}

export function FeedSkeleton({ count = 3 }) {
    return (
        <div role="status" aria-label="Loading posts">
            {Array.from({ length: count }, (_, i) => (
                <PostSkeleton key={i} />
            ))}
        </div>
    );
}

export default PostSkeleton;
