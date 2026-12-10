import { useState } from "react";
import { FiPlus, FiMenu } from "react-icons/fi";
import CreateCommunityModal from "../CreateCommunity/CreateCommunityModal";
import SidebarSection from "./SidebarSection";
import SidebarItem from "./SidebarItem";
import CustomFeedTab from "../CustomFeed/CustomFeedTab";
import {
    links,
    recentCommunities,
    joinedCommunities,
    manageCommunitiesLink,
    resourceLinks,
} from "./sidebarLinks";
import "./Sidebar.css";

function Sidebar() {
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const [isCustomFeedOpen, setIsCustomFeedOpen] = useState(false);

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

                    <button className="sb-item" onClick={() => setIsCreateOpen(true)}>
                        <FiPlus className="sb-icon" />
                        Start a community
                    </button>

                    <SidebarSection title="Games on Reddit">
                        {/* empty for now */}
                    </SidebarSection>

                    <SidebarSection title="Custom Feeds">
                        <button className="sb-item" onClick={() => setIsCustomFeedOpen(true)}>
                            <FiPlus className="sb-icon" />
                            Create Custom Feed
                        </button>
                    </SidebarSection>

                    <SidebarSection title="Recent">
                        {recentCommunities.map((link) => (
                            <SidebarItem key={link.path} link={link} />
                        ))}
                    </SidebarSection>

                    <SidebarSection title="Communities">
                        <SidebarItem link={manageCommunitiesLink} />
                        {joinedCommunities.map((link) => (
                            <SidebarItem key={link.path} link={link} />
                        ))}
                    </SidebarSection>

                    <SidebarSection title="Resources" >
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