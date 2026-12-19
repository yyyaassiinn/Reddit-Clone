import { useState } from "react";
import { FiCalendar, FiGlobe, FiLock, FiChevronDown, FiChevronUp, FiMail } from "react-icons/fi";
import { FaRedditAlien } from "react-icons/fa";
import "./CommunitySidebar.css";

// Turns 2400000 into "2.4M"
function formatNumber(num) {
    return new Intl.NumberFormat("en", { notation: "compact" }).format(num);
}

// Turns "2012-01-25" into "Jan 25, 2012"
function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    });
}

function CommunitySidebar({ community }) {
    // Which rule is open. null means all are closed
    const [openRule, setOpenRule] = useState(null);

    function toggleRule(index) {
        // Clicking the open rule closes it. Clicking another one opens that one
        setOpenRule(openRule === index ? null : index);
    }

    return (
        <div className="cs-sidebar">
            {/* Section 1: About */}
            <section className="cs-section">
                <h2 className="cs-title">{community.title}</h2>
                <p className="cs-description">{community.description}</p>

                <div className="cs-meta">
                    <FiCalendar /> Created {formatDate(community.createdAt)}
                </div>
                <div className="cs-meta">
                    {community.type === "private" ? <FiLock /> : <FiGlobe />}
                    {community.type === "private" ? "Private" : "Public"}
                </div>

                <div className="cs-stats">
                    <div>
                        <div className="cs-stat-number">{formatNumber(community.members)}</div>
                        <div className="cs-stat-label">Members</div>
                    </div>
                    <div>
                        <div className="cs-stat-number">
                            <span className="cs-online-dot" />
                            {formatNumber(community.online)}
                        </div>
                        <div className="cs-stat-label">Online</div>
                    </div>
                </div>
            </section>

            {/* Section 2: Rules */}
            <section className="cs-section">
                <h3 className="cs-heading">r/{community.name} rules</h3>

                <ol className="cs-rules">
                    {community.rules.map((rule, index) => (
                        <li key={index} className="cs-rule">
                            <button className="cs-rule-header" onClick={() => toggleRule(index)}>
                                <span className="cs-rule-number">{index + 1}</span>
                                <span className="cs-rule-title">{rule.title}</span>
                                {openRule === index ? <FiChevronUp /> : <FiChevronDown />}
                            </button>

                            {openRule === index && (
                                <p className="cs-rule-description">{rule.description}</p>
                            )}
                        </li>
                    ))}
                </ol>
            </section>

            {/* Section 3: Moderators */}
            <section className="cs-section">
                <h3 className="cs-heading">Moderators</h3>

                <button className="cs-btn">
                    <FiMail /> Message Mods
                </button>

                <ul className="cs-mods">
                    {community.moderators.map((mod) => (
                        <li key={mod} className="cs-mod">
                            <span className="cs-mod-avatar"><FaRedditAlien /></span>
                            u/{mod}
                        </li>
                    ))}
                </ul>
            </section>
        </div>
    );
}

export default CommunitySidebar;