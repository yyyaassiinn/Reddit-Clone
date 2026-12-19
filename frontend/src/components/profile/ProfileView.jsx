import { useState } from "react";
import ProfileHeader from "./ProfileHeader";
import ProfileContent from "./ProfileContent";
import ProfileSidebar from "./ProfileSidebar";
import EditProfile from "./EditProfile";
import "./Profile.css";

export default function ProfileView({ profile, posts = [] }) {
  const [currentProfile, setCurrentProfile] = useState(profile);
  const [editing, setEditing] = useState(false);

  function saveProfile(nextProfile) {
    setCurrentProfile(nextProfile);
    setEditing(false);
  }

  function openEditor() {
    setEditing(true);
  }

  if (!currentProfile) {
    return (
      <section className="profile-removed">
        <h1>Profile removed from preview</h1>
        <p>No real account was deleted.</p>
        <button className="profile-create" onClick={() => setCurrentProfile(profile)}>
          Restore demo profile
        </button>
      </section>
    );
  }

  return (
    <div className="profile-view">
      <div className="profile-main">
        <ProfileHeader profile={currentProfile} onEdit={openEditor} />
        <ProfileContent posts={posts} />
      </div>
      <ProfileSidebar profile={currentProfile} onEdit={openEditor} />
      {editing && (
        <EditProfile
          profile={currentProfile}
          onSave={saveProfile}
          onCancel={() => setEditing(false)}
          onDelete={() => saveProfile(null)}
        />
      )}
    </div>
  );
}
