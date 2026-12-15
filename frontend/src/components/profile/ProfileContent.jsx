import Feed from "../feed/Feed";
import { PiCaretDown } from "react-icons/pi";

const profileTabs = [
  "Overview",
  "Posts",
  "Comments",
  "Saved",
  "Hidden",
  "Upvoted",
  "Downvoted",
];

export default function ProfileContent({ posts = [] }) {
  return (
    <section className="profile-content" aria-label="Profile activity">
      {/* Visual-only controls for this frontend preview. */}
      <nav className="profile-tabs" aria-label="Profile sections">
        {profileTabs.map((tab) => (
          <button
            key={tab}
            type="button"
            className="profile-tab"
            aria-current={tab === "Overview" ? "page" : undefined}
          >
            {tab}
          </button>
        ))}
      </nav>

      <div className="profile-content-toolbar">
        <button type="button" className="profile-sort" aria-label="Sort posts: New">
          New <PiCaretDown aria-hidden="true" />
        </button>
      </div>

      {posts.length > 0 ? (
        <Feed posts={posts} />
      ) : (
        <p className="feed-status">No posts yet.</p>
      )}
    </section>
  );
}
