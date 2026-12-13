import ProfileHeader from "./ProfileHeader";
import ProfileContent from "./ProfileContent";
import ProfileSidebar from "./ProfileSidebar";
import "./Profile.css";

export default function ProfileView({ profile, posts = [] }) {
  return (
    <div className="profile-view">
      <div className="profile-main">
        <ProfileHeader profile={profile} />
        <ProfileContent posts={posts} />
      </div>
      <ProfileSidebar profile={profile} />
    </div>
  );
}
