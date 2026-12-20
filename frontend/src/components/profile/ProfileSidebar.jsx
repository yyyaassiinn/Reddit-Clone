import { FiPlus } from "react-icons/fi";
import { LuEye, LuShield } from "react-icons/lu";
import { PiCaretRightBold, PiTShirt } from "react-icons/pi";

const settings = [
  { title: "Profile", description: "Customize your profile", editable: true },
  {
    title: "Curate your profile",
    description: "Manage what people see when they visit your profile",
    icon: LuEye,
  },
  { title: "Avatar", description: "Style your avatar", icon: PiTShirt, editable: true },
  { title: "Mod Tools", description: "Moderate your profile", icon: LuShield },
];

export default function ProfileSidebar({ profile, onEdit }) {
  const { achievements = [], trophies = [] } = profile;
  const stats = [
    { label: "Karma", value: profile.karma },
    { label: "Contributions", value: profile.contributions, arrow: true },
    { label: "Joined", value: profile.createdAt ? new Date(profile.createdAt).toLocaleDateString() : "—" },
    { label: "Active in", value: profile.activeIn, arrow: true },
  ];

  return (
    <aside id="profile-sidebar" className="profile-sidebar" aria-label="About this profile">
      <section>
        <h2>About</h2>
        {profile.bio && <p className="profile-bio">{profile.bio}</p>}
        <dl className="profile-stats">
          {stats.map(({ label, value, arrow }) => (
            <div key={label}>
              <dt>{label} {arrow && <PiCaretRightBold size={10} aria-hidden="true" />}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {achievements.length > 0 && (
        <section className="profile-achievements">
          <h2>Achievements</h2>
          <div className="profile-sidebar-row">
            <div className="profile-badges">
              {achievements.map(({ name, image }, index) => (
                <img key={name} src={image} alt="" style={{ zIndex: achievements.length - index }} />
              ))}
            </div>
            <p>{achievements.map(({ name }) => name).join(", ")}</p>
          </div>
          <div className="profile-sidebar-row">
            <span>{achievements.length} unlocked</span>
            <button type="button">View All</button>
          </div>
        </section>
      )}

      {onEdit && (
        <section className="profile-settings">
          <h2>Settings</h2>
          {settings.map(({ title, description, icon: Icon, editable }) => (
            <div className="profile-sidebar-row profile-setting" key={title}>
              {Icon ? <Icon size={20} aria-hidden="true" /> : <img src={profile.avatarUrl} alt="" />}
              <div>
                {title}
                <p>{description}</p>
              </div>
              <button
                type="button"
                aria-label={`Update ${title}`}
                onClick={editable ? onEdit : undefined}
              >
                Update
              </button>
            </div>
          ))}
        </section>
      )}

      {onEdit && (
        <section>
          <h2>Social Links</h2>
          <button type="button"><FiPlus size={16} aria-hidden="true" /> Add Social Link</button>
        </section>
      )}

      {trophies.length > 0 && (
        <section>
          <h2>Trophy Case</h2>
          {trophies.map(({ name, image }) => (
            <div className="profile-sidebar-row profile-trophy" key={name}>
              <img src={image} alt="" /> {name}
            </div>
          ))}
        </section>
      )}
    </aside>
  );
}
