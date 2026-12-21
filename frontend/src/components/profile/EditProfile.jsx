import { useEffect, useRef, useState } from "react";
import { LuCamera, LuImage, LuTrash2, LuX } from "react-icons/lu";
import ConfirmModal from "../moderation/ConfirmModal";

const imageTypes = ["image/jpeg", "image/png", "image/webp"];

const titles = {
  full: "Edit profile",
  displayName: "Display name",
  bio: "About description",
  avatarUrl: "Avatar",
  bannerUrl: "Banner",
  delete: "Delete account",
};

export default function EditProfile({ field = "full", profile, onSave, onCancel, onDelete }) {
  const dialog = useRef(null);
  const [draft, setDraft] = useState(profile);
  const title = titles[field];
  const full = field === "full";
  const [confirmDelete, setConfirmDelete] = useState(field === "delete");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const editor = dialog.current;
    editor.showModal();
    return () => editor.close();
  }, [confirmDelete]);

  function update(field, value) {
    setDraft((previous) => ({ ...previous, [field]: value }));
  }

  function chooseImage(field, file) {
    if (!file) return;
    if (!imageTypes.includes(file.type)) {
      setError("Choose a JPG, PNG or WebP image.");
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const image = new Image();
      image.src = reader.result;
      try {
        await image.decode();
        setError("");
        update(field, reader.result);
      } catch {
        setError("Couldn’t open this image. Try another file.");
      }
    };
    reader.onerror = () => setError("Couldn’t open this image. Try another file.");
    reader.readAsDataURL(file);
  }

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      if (confirmDelete) {
        await onDelete();
      } else {
        const changes = {};
        for (const key of ["displayName", "bio", "avatarUrl", "bannerUrl"]) {
          if (draft[key] !== profile[key]) changes[key] = draft[key].trim();
        }
        await onSave(changes);
      }
    } catch (err) {
      if (full) setConfirmDelete(false);
      setError(err.message || "Could not update your profile. Try again.");
      setBusy(false);
    }
  }

  function handleEscape(event) {
    event.preventDefault();
    if (busy) return;
    if (confirmDelete && full) setConfirmDelete(false);
    else onCancel();
  }

  return (
    <dialog
      ref={dialog}
      className="profile-editor"
      aria-label={confirmDelete ? "Delete account" : title}
      onCancel={handleEscape}
    >
      {confirmDelete ? (
        <ConfirmModal
          title="Delete account?"
          message={error || `Permanently delete your account u/${profile.username}? Posts and comments will remain without your username. This cannot be undone.`}
          confirmText="Delete account"
          busy={busy}
          onConfirm={submit}
          onCancel={full ? () => setConfirmDelete(false) : onCancel}
        />
      ) : (
        <form onSubmit={submit}>
          <header>
            <h2>{title}</h2>
            <button type="button" aria-label="Close" disabled={busy} onClick={onCancel}><LuX size={20} /></button>
          </header>

          {(full || field === "bannerUrl") && (
            <div className="profile-banner">
              {draft.bannerUrl && <img src={draft.bannerUrl} alt="" />}
              <label className="profile-banner-edit">
                <LuImage size={16} />
                <input type="file" aria-label="Choose banner" accept={imageTypes.join(",")}
                  onChange={(e) => chooseImage("bannerUrl", e.target.files[0])} />
              </label>
            </div>
          )}
          {(full || field === "avatarUrl") && (
            <div className="profile-header-row">
              <label className="profile-header-avatar">
                <img src={draft.avatarUrl} alt="" />
                <LuCamera size={16} />
                <input type="file" aria-label="Choose avatar" accept={imageTypes.join(",")}
                  onChange={(e) => chooseImage("avatarUrl", e.target.files[0])} />
              </label>
              <strong>u/{profile.username}</strong>
            </div>
          )}
          {error && <p role="alert">{error}</p>}

          {(full || field === "displayName") && (
            <label className="profile-field">
              Display name
              <input value={draft.displayName} placeholder={profile.username} maxLength={30}
                onChange={(e) => update("displayName", e.target.value)} />
            </label>
          )}
          {(full || field === "bio") && (
            <label className="profile-field">
              About
              <textarea value={draft.bio} placeholder="Tell people a little about yourself" maxLength={500}
                rows={3} onChange={(e) => update("bio", e.target.value)} />
              <small>{draft.bio.length}/500</small>
            </label>
          )}

          <footer>
            {full && onDelete && (
              <button type="button" className="profile-delete" disabled={busy} onClick={() => setConfirmDelete(true)}>
                <LuTrash2 size={16} /> Delete account
              </button>
            )}
            <button type="button" disabled={busy} onClick={onCancel}>Cancel</button>
            <button type="submit" disabled={busy} className="profile-create">{busy ? "Saving…" : "Save"}</button>
          </footer>
        </form>
      )}
    </dialog>
  );
}
