import { useState, useEffect } from "react";
import { FiPlus, FiMenu } from "react-icons/fi";
import { FaRedditAlien } from "react-icons/fa";
import CreateCommunityModal from "../CreateCommunity/CreateCommunityModal";
import SidebarSection from "./SidebarSection";
import SidebarItem from "./SidebarItem";
import CustomFeedTab from "../CustomFeed/CustomFeedTab";
import { getRecentCommunities } from "../../utils/recentCommunities";
import { useAuth } from "../../context/AuthContext";
import "./Sidebar.css";
import { links, gameLinks, manageCommunitiesLink, resourceLinks } from "./sidebarLinks";

function Sidebar() {
    const { user, token, openAuthModal } = useAuth();
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const [isCustomFeedOpen, setIsCustomFeedOpen] = useState(false);
    const [joined, setJoined] = useState([]);
    const [recent, setRecent] = useState(getRecentCommunities);

    useEffect(() => {
        async function loadJoined() {
            if (!token) {
                setJoined([]);
                return;
            }
            try {
                const res = await fetch("/api/communities/joined", {
                    headers: { Authorization: `Bearer ${token}` },
                });
                if (!res.ok) return;
                const data = await res.json();
                setJoined(data);
            } catch {
                return;
            }
        }

        loadJoined();
        window.addEventListener("communities-changed", loadJoined);
        return () => window.removeEventListener("communities-changed", loadJoined);
    }, [token]);

    useEffect(() => {
        function loadRecent() {
            setRecent(getRecentCommunities());
        }

        window.addEventListener("recent-changed", loadRecent);
        return () => window.removeEventListener("recent-changed", loadRecent);
    }, []);

    return (
        <nav className={isSidebarOpen ? "sb-sidebar" : "sb-sidebar sb-sidebar--collapsed"}>
            <button className="sb-toggle" onClick={() => setIsSidebarOpen(!isSidebarOpen)}>
                <FiMenu />
            </button>

            {isSidebarOpen && (
                <div className="sb-content">
                    {links.map((link) => (
                        <SidebarItem key={link.path} link={link} />
                    ))}

                    <button
                        className="sb-item"
                        onClick={() => {
                            if (!user) {
                                openAuthModal("login");
                                return;
                            }
                            setIsCreateOpen(true);
                        }}
                    >
                        <FiPlus className="sb-icon" />
                        Start a community
                    </button>

                    <SidebarSection title="Games on Reddit">
    {gameLinks.map((link) => (
        <SidebarItem key={link.path} link={link} />
    ))}
</SidebarSection>

                    <SidebarSection title="Custom Feeds">
                        <button className="sb-item" onClick={() => setIsCustomFeedOpen(true)}>
                            <FiPlus className="sb-icon" />
                            Create Custom Feed
                        </button>
                    </SidebarSection>

                    <SidebarSection title="Recent">
                        {recent.map((name) => (
                            <SidebarItem
                                key={name}
                                link={{ label: `r/${name}`, path: `/r/${name}`, icon: FaRedditAlien }}
                            />
                        ))}
                    </SidebarSection>

                    <SidebarSection title="Communities">
                        <SidebarItem link={manageCommunitiesLink} />
                        {joined.map((c) => (
                            <SidebarItem
                                key={c._id}
                                link={{ label: `r/${c.name}`, path: `/r/${c.name}`, icon: FaRedditAlien }}
                            />
                        ))}
                    </SidebarSection>

                    <SidebarSection title="Resources">
                        {resourceLinks.map((link) => (
                            <SidebarItem key={link.path} link={link} />
                        ))}
                    </SidebarSection>
                </div>
            )}

            {isCreateOpen && (
                <CreateCommunityModal onClose={() => setIsCreateOpen(false)} />
            )}

            {isCustomFeedOpen && (
                <CustomFeedTab onClose={() => setIsCustomFeedOpen(false)} />
            )}
        </nav>
    );
}

export default Sidebar;