import { useEffect, useState } from "react";
import ProfileHeader from "./ProfileHeader";
import ProfileContent from "./ProfileContent";
import ProfileSidebar from "./ProfileSidebar";
import EditProfile from "./EditProfile";
import "./Profile.css";

export default function ProfileView({ profile, posts = [] }) {
  const [account, setAccount] = useState(profile);
  const [preview, setPreview] = useState();
  const currentProfile = preview === undefined ? account : preview;
  const [editing, setEditing] = useState(false);

  // Load the same account as the Comments tab. Keep the preview usable offline.
  useEffect(() => {
    const controller = new AbortController();
    async function loadProfile() {
      try {
        const response = await fetch("/api/profile", { signal: controller.signal });
        if (!response.ok) return;
        const user = await response.json();
        setAccount({ ...profile, ...user, avatarUrl: user.avatarUrl || profile.avatarUrl });
      } catch (error) {
        if (!controller.signal.aborted) console.warn("Using the preview profile", error);
      }
    }
    loadProfile();
    return () => controller.abort();
  }, [profile]);

  function saveProfile(nextProfile) {
    setPreview(nextProfile);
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
        <button className="profile-create" onClick={() => setPreview(undefined)}>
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
