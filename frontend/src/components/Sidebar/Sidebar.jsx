import { useState, useEffect } from "react";
import { FiPlus, FiMenu } from "react-icons/fi";
import { FaRedditAlien } from "react-icons/fa";
import CreateCommunityModal from "../CreateCommunity/CreateCommunityModal";
import SidebarSection from "./SidebarSection";
import SidebarItem from "./SidebarItem";
import { getRecentCommunities } from "../../utils/recentCommunities";
import { useAuth } from "../../context/AuthContext";
import "./Sidebar.css";
import { links, gameLinks, resourceLinks } from "./sidebarLinks";

function Sidebar() {
    const { user, openAuthModal } = useAuth();
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const [recent, setRecent] = useState(getRecentCommunities);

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

                    <SidebarSection title="Recent">
                        {recent.map((name) => (
                            <SidebarItem
                                key={name}
                                link={{ label: `r/${name}`, path: `/r/${name}`, icon: FaRedditAlien }}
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
        </nav>
    );
}

export default Sidebar;