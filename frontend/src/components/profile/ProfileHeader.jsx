import { Link } from "react-router-dom";
import { PiImageSquare, PiPencilSimple, PiPlusSquare } from "react-icons/pi";
import { IoArrowRedoOutline } from "react-icons/io5";

export default function ProfileHeader({ profile, onEdit }) {
  const displayName = profile.displayName?.trim() || profile.username;
  const avatar = <img src={profile.avatarUrl} alt="" />;

  return (
    <header className="profile-header">
      <div className="profile-banner">
        {profile.bannerUrl && <img src={profile.bannerUrl} alt="" />}
        {onEdit && (
          <button type="button" className="profile-banner-edit" aria-label="Edit profile banner" onClick={onEdit}>
            <PiImageSquare />
          </button>
        )}
      </div>

      <div className="profile-header-row">
        {onEdit ? (
          <button type="button" className="profile-header-avatar" aria-label="Edit profile avatar" onClick={onEdit}>
            {avatar}
          </button>
        ) : (
          <span className="profile-header-avatar">{avatar}</span>
        )}

        <div className="profile-header-info">
          <h1>{displayName}</h1>
          <p>u/{profile.username}</p>
        </div>

        <div className="profile-header-actions">
          {onEdit && (
            <>
              <Link to="/submit" className="profile-create">
                <PiPlusSquare size={20} aria-hidden="true" /> Create
              </Link>
              <button type="button" aria-label="Edit profile" onClick={onEdit}>
                <PiPencilSimple />
              </button>
            </>
          )}
          <button type="button" aria-label="Share profile">
            <IoArrowRedoOutline />
          </button>
        </div>
      </div>
    </header>
  );
}
