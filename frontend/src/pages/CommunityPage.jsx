import { useParams } from "react-router-dom";
import { communities } from "../mock/communities";
import { posts } from "../mock/posts";
import CommunityHeader from "../components/Community/CommunityHeader";
import CommunitySidebar from "../components/Community/CommunitySidebar";
import CommunityFeed from "../components/Community/CommunityFeed";
import "./CommunityPage.css";

function CommunityPage() {
    const { name } = useParams();

    // Find the community whose name matches the URL
    const community = communities.find(
        (c) => c.name.toLowerCase() === name.toLowerCase()
    );

    if (!community) {
        return (
            <div className="community-page">
                <h2>r/{name} doesn't exist</h2>
                <p>There aren't any communities with that name.</p>
            </div>
        );
    }

    // Keep only this community's posts
    const communityPosts = posts.filter(
        (post) => post.community.toLowerCase() === community.name.toLowerCase()
    );

    return (
        <div className="community-page">
            {/* Part 1: Header */}
            <CommunityHeader community={community} />

            <div className="community-page__body">
                {/* Part 2: Main column */}
                <div className="community-page__main">
                    <CommunityFeed posts={communityPosts} />
                </div>

                {/* Part 3: Sidebar */}
                <aside className="community-page__sidebar">
                    <CommunitySidebar community={community} />
                </aside>
            </div>
        </div>
    );
}

export default CommunityPage;