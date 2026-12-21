import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FaRedditAlien } from "react-icons/fa";
import { clearRecentPosts, getRecentPosts } from "../../utils/recentPosts";
import "./RecentPostsPanel.css";

function formatTimeAgo(dateString) {
    if (!dateString) return "";
    const seconds = Math.max(0, Math.floor((Date.now() - new Date(dateString).getTime()) / 1000));
    if (seconds < 60) return "just now";
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 30) return `${days}d ago`;
    const months = Math.floor(days / 30);
    if (months < 12) return `${months}mo ago`;
    return `${Math.floor(months / 12)}y ago`;
}

export default function RecentPostsPanel() {
    const [posts, setPosts] = useState(getRecentPosts);

    useEffect(() => {
        function syncRecent() {
            setPosts(getRecentPosts());
        }

        window.addEventListener("recent-posts-changed", syncRecent);
        window.addEventListener("storage", syncRecent);
        return () => {
            window.removeEventListener("recent-posts-changed", syncRecent);
            window.removeEventListener("storage", syncRecent);
        };
    }, []);

    return (
        <aside className="recent-posts-rail" aria-label="Recent posts">
            <section className="recent-posts-card">
                <div className="recent-posts-header">
                    <h2 className="recent-posts-heading">RECENT POSTS</h2>
                    {posts.length > 0 && (
                        <button
                            type="button"
                            className="recent-posts-clear"
                            onClick={clearRecentPosts}
                        >
                            Clear
                        </button>
                    )}
                </div>

                {posts.length === 0 ? (
                    <p className="recent-posts-empty">
                        Posts you visit will show up here.
                    </p>
                ) : (
                    <ul className="recent-posts-list">
                        {posts.map((post) => (
                            <li key={post.id} className="recent-post-item">
                                <div className="recent-post-body">
                                    <div className="recent-post-meta">
                                        <Link
                                            to={`/r/${encodeURIComponent(post.community)}`}
                                            className="recent-post-community"
                                        >
                                            <span className="recent-post-icon">
                                                <FaRedditAlien />
                                            </span>
                                            <span>r/{post.community}</span>
                                        </Link>
                                        {post.createdAt && (
                                            <span className="recent-post-time">
                                                • {formatTimeAgo(post.createdAt)}
                                            </span>
                                        )}
                                    </div>

                                    <Link
                                        to={`/post/${post.id}`}
                                        state={{ fromFeed: true }}
                                        className="recent-post-title"
                                    >
                                        {post.title}
                                    </Link>

                                    <div className="recent-post-stats">
                                        <span>
                                            {post.score} {post.score === 1 ? "upvote" : "upvotes"}
                                        </span>
                                        <span>·</span>
                                        <span>
                                            {post.commentCount}{" "}
                                            {post.commentCount === 1 ? "comment" : "comments"}
                                        </span>
                                    </div>
                                </div>

                                {post.image && (
                                    <Link
                                        to={`/post/${post.id}`}
                                        state={{ fromFeed: true }}
                                        className="recent-post-thumb-link"
                                    >
                                        <img
                                            src={post.image}
                                            alt=""
                                            className="recent-post-thumb"
                                        />
                                    </Link>
                                )}
                            </li>
                        ))}
                    </ul>
                )}
            </section>

            <footer className="recent-posts-footer">
                <div className="recent-posts-footer-links">
                    <a href="https://www.redditinc.com/policies/content-policy" target="_blank" rel="noreferrer">
                        Reddit Rules
                    </a>
                    <a href="https://www.reddit.com/policies/privacy-policy" target="_blank" rel="noreferrer">
                        Privacy Policy
                    </a>
                    <a href="https://www.redditinc.com/policies/user-agreement" target="_blank" rel="noreferrer">
                        User Agreement
                    </a>
                    <a href="https://support.reddithelp.com/hc/en-us/articles/360043066492" target="_blank" rel="noreferrer">
                        Accessibility
                    </a>
                </div>
                <p className="recent-posts-copyright">
                    Reddit, Inc. © 2026. All rights reserved.
                </p>
            </footer>
        </aside>
    );
}
