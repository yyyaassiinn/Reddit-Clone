import { useEffect, useState } from "react";
import ProfileHeader from "./ProfileHeader";
import ProfileContent from "./ProfileContent";
import ProfileSidebar from "./ProfileSidebar";
import EditProfile from "./EditProfile";
import "./Profile.css";

export default function ProfileView({ profile, posts = [] }) {
  const [account, setAccount] = useState(profile);
  const [activity, setActivity] = useState(posts);
  const [editing, setEditing] = useState(false);
  const [revision, setRevision] = useState(0);
  const [deleted, setDeleted] = useState(false);

  useEffect(() => {
    if (deleted) return;
    const controller = new AbortController();
    const { signal } = controller;
    async function loadProfile() {
      try {
        const response = await fetch("/api/profile", { signal });
        if (response.status === 404) {
          setAccount(null);
          return;
        }
        if (!response.ok) return;
        setAccount(await response.json());
        const result = await fetch("/api/profile/posts", { signal });
        if (result.ok) setActivity(await result.json());
      } catch (error) {
        if (!signal.aborted) console.warn("Could not load profile data", error);
      }
    }
    loadProfile();
    return () => controller.abort();
  }, [revision, deleted]);

  async function saveProfile(changes) {
    if (account.canEdit && Object.keys(changes).length) {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(changes),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setAccount(data);
    } else {
      setAccount({ ...account, ...changes });
    }
    setEditing(false);
  }

  async function deleteAccount() {
    const response = await fetch("/api/profile", { method: "DELETE" });
    if (response.status !== 204) throw new Error("Could not delete this account.");
    setDeleted(true);
  }

  if (deleted || !account) {
    return (
      <section className="profile-removed">
        <h1>{deleted ? "Account deleted" : "Profile not found"}</h1>
      </section>
    );
  }

  const current = { ...profile, ...account, avatarUrl: account.avatarUrl || profile.avatarUrl };
  const openEditor = () => setEditing(true);

  return (
    <div className="profile-view">
      <div className="profile-main">
        <ProfileHeader profile={current} onEdit={openEditor} />
        <ProfileContent posts={activity} onActivityChange={() => setRevision(n => n + 1)} />
      </div>
      <ProfileSidebar profile={current} onEdit={openEditor} />
      {editing && (
        <EditProfile
          key={current.username}
          profile={current}
          onSave={saveProfile}
          onCancel={() => setEditing(false)}
          onDelete={account.canEdit ? deleteAccount : undefined}
        />
      )}
    </div>
  );
}
