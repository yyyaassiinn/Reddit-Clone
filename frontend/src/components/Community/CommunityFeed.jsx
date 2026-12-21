import { useState } from "react";
import { FiChevronDown } from "react-icons/fi";
import Feed from "../feed/Feed";
import useInfiniteFeed from "../../hooks/useInfiniteFeed";
import { FeedSkeleton } from "../feed/PostSkeleton";
import "./CommunityFeed.css";

const SORT_OPTIONS = ["Best", "Hot", "New", "Top"];

function CommunityFeed({ name, token }) {
    const [sortBy, setSortBy] = useState("Best");          // which option is chosen
    const [isMenuOpen, setIsMenuOpen] = useState(false);   // is the dropdown open?

    function chooseSort(option) {
        setSortBy(option);
        setIsMenuOpen(false); // close the menu after choosing
    }

    // The backend sorts and pages; it expects "best" | "hot" | "new" | "top"
    const url = `/api/feed/community/${encodeURIComponent(name)}?sort=${sortBy.toLowerCase()}`;
    const { posts, setPosts, loading, hasMore, bottomRef } = useInfiniteFeed(url, token);

    return (
        <div className="cf-feed">
            {/* Sort bar */}
            <div className="cf-sortbar">
                <button className="cf-sort-btn" onClick={() => setIsMenuOpen(!isMenuOpen)}>
                    {sortBy} <FiChevronDown />
                </button>

                {isMenuOpen && (
                    <ul className="cf-sort-menu">
                        {SORT_OPTIONS.map((option) => (
                            <li key={option}>
                                <button
                                    className={option === sortBy ? "cf-sort-option cf-sort-option--active" : "cf-sort-option"}
                                    onClick={() => chooseSort(option)}
                                >
                                    {option}
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            {/* Posts, or a message if there are none */}
            {posts.length === 0 && !loading && !hasMore ? (
                <div className="cf-empty">
                    <h3>This community doesn't have any posts yet</h3>
                    <p>Make one and get this feed started.</p>
                </div>
            ) : (
                <Feed posts={posts} onPostsChange={setPosts} />
            )}

            {loading && <FeedSkeleton />}
            {hasMore && <div ref={bottomRef} />}
        </div>
    );
}

export default CommunityFeed;