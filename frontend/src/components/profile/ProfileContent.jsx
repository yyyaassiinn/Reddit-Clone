import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { PiCaretDown, PiCaretLeftBold, PiCaretRightBold } from "react-icons/pi";
import { LuEye, LuSettings2 } from "react-icons/lu";
import Comment from "../Comments/Comment";
import Post from "../post/Post";
import Feed from "../feed/Feed";
import useFeedScroll from "../../utils/useFeedScroll";

const emptyMessages = {
  Saved: "You haven't saved anything yet",
  History: "You haven't viewed any posts yet",
  Hidden: "You haven't hidden any posts yet",
  Upvoted: "You haven't upvoted any posts yet",
  Downvoted: "You haven't downvoted any posts yet",
};
const publicTabs = ["Overview", "Posts", "Comments"];

export default function ProfileContent({ posts, comments, isOwner, onActivityChange }) {
  const tabs = isOwner ? [...publicTabs, ...Object.keys(emptyMessages)] : publicTabs;
  const [params, setParams] = useSearchParams();
  const tabName = params.get("tab");
  const activeTab = tabs.includes(tabName) ? tabName : "Overview";
  const [sortBy, setSortBy] = useState("New");
  const [canScroll, setCanScroll] = useState({ left: false, right: false });
  const tabList = useRef(null);

  const isComments = activeTab === "Comments";
  const isOverview = activeTab === "Overview";
  const showControls = publicTabs.includes(activeTab);
  const activity = isOverview ? "activity" : activeTab.toLowerCase();
  const visibility = isOverview ? "content" : activity;
  const showComments = isOverview || isComments;
  useFeedScroll(showComments);
  const commentsUnavailable = showComments && !comments;
  const items = isOverview
    ? [...posts, ...(comments ?? [])].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    : comments;

  // Only show arrows when there are tabs outside the visible area.
  useEffect(() => {
    const list = tabList.current;
    function checkScroll() {
      setCanScroll({
        left: list.scrollLeft > 1,
        right: list.scrollLeft + list.clientWidth < list.scrollWidth - 1,
      });
    }

    const observer = new ResizeObserver(checkScroll);
    observer.observe(list);
    list.addEventListener("scroll", checkScroll);
    return () => {
      observer.disconnect();
      list.removeEventListener("scroll", checkScroll);
    };
  }, []);

  function scrollTabs(direction) {
    tabList.current.scrollBy({ left: direction * 240, behavior: "smooth" });
  }

  const empty = (
    <div className="profile-empty">
      <img src="/profile-empty.png" alt="" width="128" height="128" />
      <h2>{isOwner ? emptyMessages[activeTab] || `You don't have any ${activity} yet` : `No public ${activity} yet`}</h2>
      {isOwner && showControls && (
        <>
          <p>
            Your {activity} will show up here.
            If you'd rather hide your {activity}, update your settings.
          </p>
          <button aria-disabled="true">Update Settings</button>
        </>
      )}
    </div>
  );

  return (
    <section className="profile-content" aria-label="Profile activity">
      <nav className="profile-tabs" aria-label="Profile sections">
        {canScroll.left && (
          <button className="profile-prev" aria-label="Previous tabs" onClick={() => scrollTabs(-1)}>
            <PiCaretLeftBold />
          </button>
        )}
        <div className="profile-tab-list" ref={tabList}>
          {tabs.map((tab) => (
            <button key={tab} aria-pressed={tab === activeTab} onClick={() => setParams({ tab }, { replace: true })}>
              {tab}
            </button>
          ))}
        </div>
        {canScroll.right && (
          <button className="profile-next" aria-label="More tabs" onClick={() => scrollTabs(1)}>
            <PiCaretRightBold />
          </button>
        )}
      </nav>

      {showControls && (
        <>
          {isOwner && (
            <button className="profile-visibility" aria-disabled="true">
              <LuEye size={20} /> Showing all {visibility} <PiCaretRightBold size={12} />
            </button>
          )}

          <div className="profile-toolbar">
            <button className="profile-options" popoverTarget="profile-options-menu">
              {isComments ? (
                <>{sortBy} <PiCaretDown /></>
              ) : (
                <><LuSettings2 size={16} /> Feed options</>
              )}
            </button>
            <div id="profile-options-menu" popover="auto">
              <strong>{isComments ? "Sort by" : "Feed options"}</strong>
              {["Hot", "New", "Top"].map((sort) => (
                <label key={sort}>
                  {sort}
                  <input type="radio" name="profile-sort" checked={sort === sortBy} onChange={() => setSortBy(sort)} />
                </label>
              ))}
              {!isComments && (
                <>
                  <strong>View</strong>
                  {["Card", "Compact"].map((view) => (
                    <label key={view}>
                      {view} <input type="radio" name="profile-view" defaultChecked={view === "Card"} />
                    </label>
                  ))}
                </>
              )}
            </div>
          </div>
        </>
      )}

      {commentsUnavailable && <p role="alert">Could not load comments.</p>}
      {activeTab === "Posts" && posts.length > 0 ? (
        <Feed posts={posts} onPostsChange={onActivityChange} />
      ) : showComments && items?.length ? (
        <div className="comment-section">
          {items.map(item => item.post ? (
            <Comment key={item._id} comment={item} onEdit={onActivityChange} onDelete={onActivityChange} />
          ) : (
            <Post key={item._id} post={item} onChange={onActivityChange} />
          ))}
        </div>
      ) : !commentsUnavailable && empty}
    </section>
  );
}
