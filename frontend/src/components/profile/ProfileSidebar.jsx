import { PiPencilSimple, PiShareNetwork } from "react-icons/pi";

export default function ProfileSidebar({ profile }) {
  const stats = [
    { label: "Post karma", value: profile.postKarma },
    { label: "Comment karma", value: profile.commentKarma },
    { label: "Followers", value: profile.followers },
    { label: "Cake day", value: profile.cakeDay },
  ];

  return (
    <aside className="profile-sidebar" aria-label="About this profile">
      <div className="profile-banner">
        {profile.bannerUrl && <img src={profile.bannerUrl} alt="" />}
      </div>

      <div className="profile-sidebar-body">
        <h2 className="profile-sidebar-name">u/{profile.username}</h2>
        {profile.bio && <p className="profile-bio">{profile.bio}</p>}

        {/* Visual-only buttons; editing and sharing will be connected later. */}
        <div className="profile-sidebar-actions">
          <button type="button" className="profile-button">
            <PiPencilSimple aria-hidden="true" /> Edit profile
          </button>
          <button type="button" className="profile-button">
            <PiShareNetwork aria-hidden="true" /> Share
          </button>
        </div>

        <dl className="profile-stats">
          {stats.map(({ label, value }) => (
            <div key={label} className="profile-stat">
              <dt>{label}</dt>
              <dd>{value ?? "—"}</dd>
            </div>
          ))}
        </dl>
      </div>
    </aside>
  );
}
