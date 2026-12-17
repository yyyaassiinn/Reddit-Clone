import { useState } from "react";
import { FiPlus, FiBell, FiMoreHorizontal } from "react-icons/fi";
import { FaRedditAlien } from "react-icons/fa";
import "./CommunityHeader.css";

function CommunityHeader({ community }) {
    // TEMP: joined state lives here until the backend tracks it
    const [isJoined, setIsJoined] = useState(false);

    return (
        <div className="ch-header">
            {}
            <div className="ch-banner" />

            {/* Icon + name + buttons */}
            <div className="ch-info">
                <div className="ch-icon">
                    <FaRedditAlien />
                </div>

                <h1 className="ch-name">r/{community.name}</h1>

                <div className="ch-actions">
                    <button className="ch-btn">
                        <FiPlus /> Create Post
                    </button>

                    <button className="ch-btn ch-btn--round" title="Notifications">
                        <FiBell />
                    </button>

                    <button
                        className={isJoined ? "ch-btn" : "ch-btn ch-btn--join"}
                        onClick={() => setIsJoined(!isJoined)}
                    >
                        {isJoined ? "Joined" : "Join"}
                    </button>

                    <button className="ch-btn ch-btn--round" title="More options">
                        <FiMoreHorizontal />
                    </button>
                </div>
            </div>
        </div>
    );
}

export default CommunityHeader;