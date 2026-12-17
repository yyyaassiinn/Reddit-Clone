import { useEffect, useRef, useState } from "react";
import { LuCamera, LuImage, LuTrash2, LuX } from "react-icons/lu";
import ConfirmModal from "../moderation/ConfirmModal";

const imageTypes = ["image/jpeg", "image/png", "image/webp"];

export default function EditProfile({ profile, onSave, onCancel, onDelete }) {
  const dialog = useRef(null);
  const [draft, setDraft] = useState(profile);
  const [confirmDelete, setConfirmDelete] = useState(false);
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

  function handleSave(event) {
    event.preventDefault();
    onSave({ ...draft, displayName: draft.displayName.trim(), bio: draft.bio.trim() });
  }

  function handleEscape(event) {
    event.preventDefault();
    if (confirmDelete) setConfirmDelete(false);
    else onCancel();
  }

  return (
    <dialog
      ref={dialog}
      className="profile-editor"
      aria-label={confirmDelete ? "Delete account" : "Edit profile"}
      onCancel={handleEscape}
    >
      {confirmDelete ? (
        <ConfirmModal
          title="Delete account?"
          message={`Remove u/${profile.username} from this preview? This discards your local edits. Your real account won’t change.`}
          confirmText="Delete account"
          onConfirm={onDelete}
          onCancel={() => setConfirmDelete(false)}
        />
      ) : (
        <form onSubmit={handleSave}>
          <header>
            <h2>Edit profile</h2>
            <button type="button" aria-label="Close" onClick={onCancel}><LuX size={20} /></button>
          </header>

          <div className="profile-banner">
            {draft.bannerUrl && <img src={draft.bannerUrl} alt="" />}
            <label className="profile-banner-edit">
              <LuImage size={16} />
              <input type="file" aria-label="Choose banner" accept={imageTypes.join(",")}
                onChange={(e) => chooseImage("bannerUrl", e.target.files[0])} />
            </label>
          </div>
          <div className="profile-header-row">
            <label className="profile-header-avatar">
              <img src={draft.avatarUrl} alt="" />
              <LuCamera size={16} />
              <input type="file" aria-label="Choose avatar" accept={imageTypes.join(",")}
                onChange={(e) => chooseImage("avatarUrl", e.target.files[0])} />
            </label>
            <strong>u/{profile.username}</strong>
          </div>
          {error && <p role="alert">{error}</p>}

          <label className="profile-field">
            Display name
            <input value={draft.displayName} placeholder={profile.username} maxLength={30}
              onChange={(e) => update("displayName", e.target.value)} />
          </label>
          <label className="profile-field">
            About
            <textarea value={draft.bio} placeholder="Tell people a little about yourself" maxLength={200}
              rows={3} onChange={(e) => update("bio", e.target.value)} />
            <small>{draft.bio.length}/200</small>
          </label>

          <footer>
            <button type="button" className="profile-delete" onClick={() => setConfirmDelete(true)}>
              <LuTrash2 size={16} /> Delete account
            </button>
            <button type="button" onClick={onCancel}>Cancel</button>
            <button type="submit" className="profile-create">Save</button>
          </footer>
        </form>
      )}
    </dialog>
  );
}
