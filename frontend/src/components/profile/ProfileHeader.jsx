export default function ProfileHeader({ profile }) {
  const displayName = profile.displayName?.trim() || profile.username;
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <header className="profile-header">
      {profile.avatarUrl ? (
        <img
          className="profile-header-avatar"
          src={profile.avatarUrl}
          alt={`${displayName}'s avatar`}
          width="80"
          height="80"
        />
      ) : (
        <div
          className="profile-header-avatar profile-header-avatar-fallback"
          aria-hidden="true"
        >
          {initial}
        </div>
      )}

      <div className="profile-header-info">
        <h1 className="profile-header-name">{displayName}</h1>
        <p className="profile-header-username">u/{profile.username}</p>
      </div>
    </header>
  );
}
