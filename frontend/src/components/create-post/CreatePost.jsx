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
};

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
  const [searchParams] = useSearchParams();
  const startCommunity = searchParams.get("community");
  const { user, token, loading: authLoading, openAuthModal } = useAuth();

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
     const found = communities.find((c) => c.name.toLowerCase() === startCommunity.toLowerCase());
     if (found) setPost(prev => ({ ...prev, community: found._id }));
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
    const others = drafts.filter((d) => d.id !== id);
    saveDrafts([{ ...post, id, savedAt: Date.now() }, ...others]);
    setDraftId(id);
    showMessage("Draft saved");
  };

  const loadDraft = (draft) => {
    if (hasText && !window.confirm("Replace what you wrote with this draft?"))
      return;
    setPost(draft);
    setDraftId(draft.id);
  };

  const deleteDraft = (id) => {
    saveDrafts(drafts.filter((d) => d.id !== id));
    if (id === draftId) setDraftId(null);
  };

  // Posting
  const handleSubmit = async (e) => {
    e.preventDefault();
    const { community, title, body, spoiler, nsfw, brandAffiliate } = post;
    const data = {
      community,
      title: title.trim(),
      body,
      spoiler,
      nsfw,
      brandAffiliate,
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
