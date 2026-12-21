import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import SettingsPage from "../../pages/SettingsPage";
import ProfileHeader from "./ProfileHeader";
import ProfileContent from "./ProfileContent";
import ProfileSidebar from "./ProfileSidebar";
import EditProfile from "./EditProfile";
import "./Profile.css";

async function requestProfile(token, path, method = "GET", changes) {
  const headers = { Authorization: `Bearer ${token}` };
  if (changes) headers["Content-Type"] = "application/json";
  const response = await fetch(`/api/profile${path}`, {
    method, headers, body: JSON.stringify(changes),
  });
  if (response.status === 204) return;
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Could not load profile.");
  return data;
}

export default function ProfileView({ settings = false }) {
  const { username } = useParams();
  const { user, token, loading, openAuthModal, logout } = useAuth();
  const [result, setResult] = useState(null);
  const [editing, setEditing] = useState(null);
  const [revision, setRevision] = useState(0);
  const [deleted, setDeleted] = useState(false);
  const query = username ? `?username=${encodeURIComponent(username)}` : "";

  useEffect(() => {
    if (!user || !token) return;
    let cancelled = false;
    async function loadProfile() {
      try {
        const [profile, posts, comments] = await Promise.all([
          requestProfile(token, query),
          !settings && requestProfile(token, "/posts" + query),
          !settings && requestProfile(token, "/comments" + query).catch(() => null),
        ]);
        if (!cancelled) setResult({ user, query, profile, posts, comments });
      } catch (error) {
        if (!cancelled) setResult({ user, query, error: error.message });
      }
    }
    loadProfile();
    return () => { cancelled = true; };
  }, [user, token, query, revision, settings]);

  async function saveProfile(changes) {
    if (Object.keys(changes).length) {
      const profile = await requestProfile(token, "", "PATCH", changes);
      setResult(previous => ({ ...previous, profile }));
    }
    setEditing(null);
  }

  async function deleteAccount() {
    await requestProfile(token, "", "DELETE");
    setDeleted(true);
    logout();
  }

  if (!loading && !user) {
    return (
      <section className="profile-removed">
        <h1>{deleted ? "Account deleted" : settings ? "Log in to view settings" : "Log in to view profiles"}</h1>
        <button className="profile-create" onClick={() => openAuthModal("login")}>Log In</button>
      </section>
    );
  }
  if (loading || result?.user !== user || result.query !== query) {
    return <p className="profile-removed" role="status">{settings ? "Loading settings…" : "Loading profile…"}</p>;
  }
  if (result.error) return <p className="profile-removed" role="alert">{result.error}</p>;

  const profile = { ...result.profile, avatarUrl: result.profile.avatarUrl || "/default-avatar.png" };
  const openEditor = profile.canEdit ? () => setEditing("full") : undefined;

  const editor = editing && profile.canEdit && (
    <EditProfile
      field={editing}
      profile={profile}
      onSave={saveProfile}
      onCancel={() => setEditing(null)}
      onDelete={deleteAccount}
    />
  );

  if (settings) return <SettingsPage onEdit={setEditing}>{editor}</SettingsPage>;

  return (
    <div className="profile-view">
      <div className="profile-main">
        <ProfileHeader profile={profile} onEdit={openEditor} />
        <ProfileContent
          posts={result.posts}
          isOwner={profile.canEdit}
          comments={result.comments}
          onActivityChange={() => setRevision(n => n + 1)}
        />
      </div>
      <ProfileSidebar profile={profile} onEdit={openEditor} />
      {editor}
    </div>
  );
}
