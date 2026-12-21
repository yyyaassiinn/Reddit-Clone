import { Link, useParams } from "react-router-dom";
import { PiCaretRightBold, PiCheckBold } from "react-icons/pi";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import "./SettingsPage.css";

const tabs = {
  account: "Account", profile: "Profile", privacy: "Privacy",
  preferences: "Preferences", notifications: "Notifications", emails: "Email",
};

const notifications = {
  Activity: [
    "Mentions of u/username", "Comments on your posts", "Upvotes on your posts",
    "Upvotes on your comments", "Replies to your comments", "Activity on your comments",
    "New followers", "Awards you receive", "Posts you follow", "Comments you follow",
    "Keyword alerts", "Achievement updates", "Streak reminders", "Insights on your posts",
    "Draft post reminders", "Saved post reminders", "Shared post milestones",
    "Suggested communities for your posts", "Status updates on your posts",
  ],
  Recommendations: ["Trending posts", "Featured content", "Breaking news", "Breaking entertainment", "Breaking sports"],
  "Games activity": ["Game notifications", "Return reminders"],
  Updates: ["Reddit announcements", "Cake day", "Admin notifications"],
};

const emails = {
  Messages: ["Admin notifications", "Chat requests"],
  Activity: ["New user welcome", "Comments on your posts", "Replies to your comments",
    "Upvotes on your posts", "Upvotes on your comments", "Username mentions", "New followers", "Status updates on your posts"],
  Newsletters: ["Daily Digest", "Breaking news email"],
  Advanced: ["Unsubscribe from all emails"],
};

// Only enable actions supported by the clone.
function Row({ label, description, value, action, checked, onClick }) {
  return (
    <button type="button" className="settings-row" onClick={onClick} disabled={!onClick}
      role={checked !== undefined ? "switch" : undefined} aria-checked={checked}
      title={onClick ? undefined : "Not available in this clone"}>
      <span>
        {label}
        {description && <small>{description}</small>}
      </span>
      {checked !== undefined ? (
        <span className={checked ? "settings-switch on" : "settings-switch"}>
          <span>{checked && <PiCheckBold />}</span>
        </span>
      ) : action ? (
        <span className="settings-action">{action}</span>
      ) : (
        <span className="settings-value">{value}<PiCaretRightBold size={14} /></span>
      )}
    </button>
  );
}

export default function SettingsPage({ onEdit, children }) {
  const { tab = "account" } = useParams();
  const active = Object.hasOwn(tabs, tab) ? tab : "account";
  const { user } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  return (
    <div className="settings-page">
      <h1>Settings</h1>
      <nav aria-label="Settings">
        {Object.entries(tabs).map(([path, name]) => (
          <Link key={path} to={`/settings/${path}`} aria-current={active === path ? "page" : undefined}>
            {name}
          </Link>
        ))}
      </nav>

      {active === "account" && (
        <>
          <h2>General</h2>
          <Row label="Email address" value={user.email || "Not set"} />
          <Row label="Birthday" description="Confirm your age" value="●" />
          <Row label="Gender" />
          <Row label="Location customization" value="Use approximate location (based on IP)" />
          <h2>Account authorization</h2>
          {["Google", "Apple"].map(provider => (
            <Row key={provider} label={provider} action="Connect"
              description={`Connect to log in to Reddit with your ${provider} account`} />
          ))}
          <Row label="Two-factor authentication" checked={false} />
          <h2>Apps</h2>
          <Row label="OAuth app settings" />
          <Row label="Developer Platform app settings" value="0" />
          <Row label="Learn about Developer Platform" />
          <h2>Reddit Premium</h2>
          <Row label="Get premium" />
          <h2>Advanced</h2>
          <Row label="Delete account" onClick={() => onEdit("delete")} />
        </>
      )}

      {active === "profile" && (
        <>
          <h2>General</h2>
          <Row label="Display name" description="Changing your display name won’t change your username"
            onClick={() => onEdit("displayName")} />
          <Row label="About description" onClick={() => onEdit("bio")} />
          <Row label="Avatar" description="Edit your avatar or upload an image" onClick={() => onEdit("avatarUrl")} />
          <Row label="Banner" description="Upload a profile background image" onClick={() => onEdit("bannerUrl")} />
          <Row label="Social links" />
          <Row label="Label profile as mature" description="Show a mature content warning, and restrict underage viewers." checked={false} />
          <h2>Curate your profile</h2>
          <p>Manage what content shows on your profile.</p>
          <Row label="Content and activity" description="Posts, comments, and communities you’re active in" value="Show all" />
          <Row label="Mature content on your profile" description="If you post mature content, you can choose to not have it show up on your profile." checked />
          <Row label="Online Status" checked />
          <Row label="Followers" description="Show your follower count" checked={false} />
          <h2>Advanced</h2>
          <Row label="Profile moderation" />
        </>
      )}

      {active === "privacy" && (
        <>
          <h2>Social interactions</h2>
          <Row label="Allow people to follow you" description="Let people follow you to see your profile posts in their home feed" checked />
          <Row label="Who can send you chat requests" value="Everyone" />
          <Row label="Get invites to communities" description="Let mods invite you to join their community" checked />
          <Row label="Blocked accounts" />
          <h2>Discoverability</h2>
          <Row label="List your profile on old.reddit.com/users" checked={false} />
          <h2>Advertising</h2>
          <Row label="Personalize ads on Reddit based on information and activity from our partners" checked={false} />
          <h2>Advanced</h2>
          <Row label="Clear history" description="Delete your post views history" />
        </>
      )}

      {active === "preferences" && (
        <>
          <h2>Language</h2>
          <Row label="Display language" value="English" />
          <Row label="Content languages" description="Content in the listed languages won’t be translated" value="0" />
          <h2>Content</h2>
          <Row label="Show mature content" checked={false} />
          <Row label="Blur mature media until you tap to view it" checked />
          <Row label="Comment keyword highlights" />
          <Row label="Muted communities" />
          <h2>Accessibility</h2>
          <Row label="Autoplay media" checked />
          <Row label="Reduce Motion" checked={false} />
          <h2>Experience</h2>
          <Row label="Display Mode" value={isDark ? "Dark" : "Light"} onClick={toggleTheme} />
          <Row label="Use community themes" checked />
          <Row label="Open posts in new tab" checked={false} />
          <Row label="Default feed view" value="Card" />
          <Row label="Default to markdown editor" checked={false} />
          <Row label="Keyboard shortcuts" />
          <Row label="Default to old Reddit" checked={false} />
          <h2>Sensitive advertising categories</h2>
          <Row label="Limit ads in selected categories" />
        </>
      )}

      {active === "notifications" && (
        <>
          <h2>General</h2>
          <Row label="Community notifications" />
          <Row label="Web push notifications" checked={false} />
          <h2>Messages</h2>
          <Row label="Chat messages" value="All on" />
          <Row label="Chat requests" value="All on" />
          <Row label="Mark all as read" description="Mark all chat conversations as read" />
          {Object.entries(notifications).map(([heading, labels]) => (
            <section key={heading}>
              <h2>{heading}</h2>
              {labels.map(label => <Row key={label} label={label} value="All on" />)}
            </section>
          ))}
          <Row label="Disabled admin notifications" value="0" />
          <h2>Moderation</h2>
          <Row label="Mod notifications" value="All on" />
        </>
      )}

      {active === "emails" && Object.entries(emails).map(([heading, labels]) => (
        <section key={heading}>
          <h2>{heading}</h2>
          {labels.map(label => <Row key={label} label={label} checked={heading !== "Advanced"} />)}
        </section>
      ))}
      <small className="settings-note">Disabled options are previews. They do not reflect or change your account settings.</small>
      {children}
    </div>
  );
}
