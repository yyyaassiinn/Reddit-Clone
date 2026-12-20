import { useState, useEffect } from "react";
import CommunitySelect from "./CommunitySelect";
import TagsPicker from "./TagsPicker";
import EditorToolbar from "./EditorToolbar";
import DraftsMenu from "./DraftsMenu";
import "./CreatePost.css";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

// Set to false once the backend has /api/communities and /api/posts
const USE_MOCK = false;
const MOCK_COMMUNITIES = [
  { _id: "1", name: "webdev", memberCount: 3100000 },
  { _id: "2", name: "programming", memberCount: 6800000 },
  { _id: "3", name: "askreddit", memberCount: 49000000 },
  { _id: "4", name: "reactjs", memberCount: 450000 },
];

const EMPTY_POST = {
  community: "",
  title: "",
  body: "",
  spoiler: false,
  nsfw: false,
  brandAffiliate: false,
  image: "",
};

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_SIDE = 1280; // longest side in pixels after shrinking
const MAX_IMAGE_LENGTH = 1_500_000; // same limit as the backend

export default function CreatePost({ onCreated }) {
  const [post, setPost] = useState(EMPTY_POST);
  const [communities, setCommunities] = useState([]);
  const [drafts, setDrafts] = useState(
    () => JSON.parse(localStorage.getItem("drafts")) || [],
  );
  const [draftId, setDraftId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [searchParams] = useSearchParams();
  const startCommunity = searchParams.get("community");
  const { user, token, loading: authLoading, openAuthModal } = useAuth();

  const chooseImage = (file) => {
    if (!file) {
      return;
    }
    if (!IMAGE_TYPES.includes(file.type)) {
      setError("Choose a JPG, PNG or WebP image");
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      // 1. Load the full-size photo into an Image so we know its size
      const img = new Image();
      img.src = reader.result;
      try {
        await img.decode();
      } catch {
        setError("Couldn't read this image");
        return;
      }

      // 2. Make the longest side at most MAX_IMAGE_SIDE (never make it bigger)
      const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);

      // 3. White background (JPEG has no transparency), then draw the photo smaller
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      // 4. Export as a compressed JPEG data URL
      const smaller = canvas.toDataURL("image/jpeg", 0.8);
      if (smaller.length > MAX_IMAGE_LENGTH) {
        setError("This image is too large, try a smaller one");
        return;
      }

      setError("");
      setPost((prev) => ({ ...prev, image: smaller }));
    };
    reader.onerror = () => setError("Couldn't read this image");
    reader.readAsDataURL(file);
  };

  // Load the avaliable communities
  useEffect(() => {
    if (!user) return;
    if (USE_MOCK) return setCommunities(MOCK_COMMUNITIES);
    fetch("/api/communities", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setCommunities(data);
        else setError(data.error || "Could not load communities");
      })
      .catch(() => setError("Could not load communities"));
  }, [token, user]);

  const hasText = post.title.trim() !== "" || post.body.trim() !== "";

  useEffect(() => {
    if (!startCommunity || communities.length === 0) return;
    if (post.community) return;
    const found = communities.find(
      (c) => c.name.toLowerCase() === startCommunity.toLowerCase(),
    );
    if (found) setPost((prev) => ({ ...prev, community: found._id }));
  }, [startCommunity, communities]);

  // give warning before leaving the page if he typed something ,
  useEffect(() => {
    if (!hasText) return;
    const warn = (e) => e.preventDefault();
    window.addEventListener("beforeunload", warn); //beforeunload event happens when the user is about to levae the page
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasText]);

  const update = (field, value) => {
    setPost({ ...post, [field]: value });
    setError("");
  };

  // Show a message for 3 seconds
  const showMessage = (text) => {
    setMessage(text);
    setTimeout(() => setMessage(""), 3000);
  };

  // Drafts (kept in users browser's localStorage)
  const saveDrafts = (list) => {
    setDrafts(list);
    localStorage.setItem("drafts", JSON.stringify(list));
  };

  const saveDraft = () => {
    if (!hasText) return setError("Write something before saving a draft");
    const id = draftId || Date.now();
    const { image: _image, ...rest } = post;
    const others = drafts.filter((d) => d.id !== id);
    saveDrafts([{ ...rest, id, savedAt: Date.now() }, ...others]);
    setDraftId(id);
    showMessage("Draft saved");
  };

  const loadDraft = (draft) => {
    if (hasText && !window.confirm("Replace what you wrote with this draft?"))
      return;
    setPost({ ...EMPTY_POST, ...draft });
    setDraftId(draft.id);
  };

  const deleteDraft = (id) => {
    saveDrafts(drafts.filter((d) => d.id !== id));
    if (id === draftId) setDraftId(null);
  };

  // Posting
  const handleSubmit = async (e) => {
    e.preventDefault();
    const { community, title, body, spoiler, nsfw, brandAffiliate, image } = post;
    const data = {
      community,
      title: title.trim(),
      body,
      spoiler,
      nsfw,
      brandAffiliate,
      image,
    };

    setLoading(true);
    try {
      if (USE_MOCK) {
        console.log("Would send:", data);
      } else {
        const res = await fetch("/api/posts", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(data),
        });
        const result = await res.json();
        if (!res.ok) throw new Error(result.error || "Failed to create post");
      }

      if (draftId) deleteDraft(draftId); // posted, so the draft isn't needed
      setPost(EMPTY_POST);
      setDraftId(null);
      showMessage("Post created!");
      onCreated?.(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // The Post button only works when there's a community and a title
  const canPost = post.community && post.title.trim() && !loading;

  if (!authLoading && !user) {
    return (
      <div className="cp-page">
        <div className="cp-header">
          <h1>Create post</h1>
        </div>
        <p className="cp-hint">You need to log in or sign up to create a post.</p>
        <div className="cp-actions">
          <button type="button" className="cp-btn" onClick={() => openAuthModal("signup")}>
            Sign Up
          </button>
          <button type="button" className="cp-btn cp-btn--blue" onClick={() => openAuthModal("login")}>
            Log In
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="cp-page" onSubmit={handleSubmit}>
      <div className="cp-header">
        <h1>Create post</h1>
        <DraftsMenu
          drafts={drafts}
          communities={communities}
          onLoad={loadDraft}
          onDelete={deleteDraft}
        />
      </div>

      <CommunitySelect
        communities={communities}
        value={post.community}
        onChange={(id) => update("community", id)}
      />

      <input
        className="cp-title"
        placeholder="Title*"
        value={post.title}
        onChange={(e) => update("title", e.target.value)}
        maxLength={300}
      />
      <span
        className={
          post.title.length === 300 ? "cp-count cp-count--max" : "cp-count"
        }
      >
        {post.title.length}/300
      </span>

      <TagsPicker post={post} onChange={update} />

      <EditorToolbar
        value={post.body}
        onChange={(text) => update("body", text)}
        maxLength={40000}
      />
      <span className="cp-hint">Formatting uses Markdown.</span>
      {post.image ? (
        <div className="cp-image">
          <img src={post.image} alt="Selected image" />
          <button
            type="button"
            className="cp-image-remove"
            onClick={() => update("image", "")}
            aria-label="Remove image"
          >
            ×
          </button>
        </div>
      ) : (
        <div
          className={dragging ? "cp-drop cp-drop--active" : "cp-drop"}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            chooseImage(e.dataTransfer.files[0]);
          }}
        >
          <span>Drag and drop an image or</span>
          <label className="cp-btn cp-btn--small">
            Upload
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              hidden
              onChange={(e) => {
                chooseImage(e.target.files[0]);
                e.target.value = "";
              }}
            />
          </label>
        </div>
      )}
      {error && <p className="cp-error">{error}</p>}

      <div className="cp-actions">
        <span className="cp-muted">{message}</span>
        <button type="button" className="cp-btn" onClick={saveDraft}>
          Save Draft
        </button>
        <button
          type="submit"
          className="cp-btn cp-btn--blue"
          disabled={!canPost}
        >
          {loading ? "Posting…" : "Post"}
        </button>
      </div>
    </form>
  );
}
