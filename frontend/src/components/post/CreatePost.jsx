import { useState, useEffect } from 'react';
import CommunitySelect from './CommunitySelect';
import TagsPicker from './TagsPicker';
import EditorToolbar from './EditorToolbar';
import DraftsMenu from './DraftsMenu';
import './CreatePost.css';

// Set to false once the backend has /api/communities and /api/posts
const USE_MOCK = true;
const MOCK_COMMUNITIES = [
  { _id: '1', name: 'webdev', members: 3100000 },
  { _id: '2', name: 'programming', members: 6800000 },
  { _id: '3', name: 'askreddit', members: 49000000 },
  { _id: '4', name: 'reactjs', members: 450000 },
];

const EMPTY_POST = { community: '', title: '', body: '', spoiler: false, nsfw: false };

export default function CreatePost({ onCreated }) {
  const [post, setPost] = useState(EMPTY_POST);
  const [communities, setCommunities] = useState([]);
  const [drafts, setDrafts] = useState(() => JSON.parse(localStorage.getItem('drafts')) || []);
  const [draftId, setDraftId] = useState(null); // the draft that is open right now
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const token = localStorage.getItem('token'); // match how login stores it

  // Load the communities once when the page opens
  useEffect(() => {
    if (USE_MOCK) return setCommunities(MOCK_COMMUNITIES);
    fetch('/api/communities', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then(setCommunities)
      .catch(() => setError('Could not load communities'));
  }, [token]);

  const hasText = post.title.trim() !== '' || post.body.trim() !== '';

  // Warn before closing the tab if something is written
  useEffect(() => {
    if (!hasText) return;
    const warn = (e) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [hasText]);

  // Change one field of the post, e.g. update('title', 'Hello')
  const update = (field, value) => {
    setPost({ ...post, [field]: value });
    setError('');
  };

  // Show a grey message for 3 seconds
  const showMessage = (text) => {
    setMessage(text);
    setTimeout(() => setMessage(''), 3000);
  };

  // ----- Drafts (kept in the browser's localStorage) -----
  const saveDrafts = (list) => {
    setDrafts(list);
    localStorage.setItem('drafts', JSON.stringify(list));
  };

  const saveDraft = () => {
    if (!hasText) return setError('Write something before saving a draft');
    const id = draftId || Date.now();
    const others = drafts.filter((d) => d.id !== id);
    saveDrafts([{ ...post, id, savedAt: Date.now() }, ...others]);
    setDraftId(id);
    showMessage('Draft saved');
  };

  const loadDraft = (draft) => {
    if (hasText && !window.confirm('Replace what you wrote with this draft?')) return;
    setPost(draft);
    setDraftId(draft.id);
  };

  const deleteDraft = (id) => {
    saveDrafts(drafts.filter((d) => d.id !== id));
    if (id === draftId) setDraftId(null);
  };

  // ----- Post -----
  const handleSubmit = async (e) => {
    e.preventDefault();
    const { community, title, body, spoiler, nsfw } = post;
    const data = { community, title: title.trim(), body, spoiler, nsfw };

    setLoading(true);
    try {
      if (USE_MOCK) {
        console.log('Would send:', data);
      } else {
        const res = await fetch('/api/posts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify(data),
        });
        const result = await res.json();
        if (!res.ok) throw new Error(result.error || 'Failed to create post');
      }

      if (draftId) deleteDraft(draftId); // posted, so the draft isn't needed
      setPost(EMPTY_POST);
      setDraftId(null);
      showMessage('Post created!');
      onCreated?.(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // The Post button only works when there's a community and a title
  const canPost = post.community && post.title.trim() && !loading;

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
        onChange={(id) => update('community', id)}
      />

      <input
        className="cp-title"
        placeholder="Title*"
        value={post.title}
        onChange={(e) => update('title', e.target.value)}
        maxLength={300}
      />
      <span className={post.title.length === 300 ? 'cp-count cp-count--max' : 'cp-count'}>{post.title.length}/300</span>

      <TagsPicker post={post} onChange={update} />

      <EditorToolbar value={post.body} onChange={(text) => update('body', text)} maxLength={40000} />
      <span className="cp-hint">Formatting uses Markdown.</span>

      {error && <p className="cp-error">{error}</p>}

      <div className="cp-actions">
        <span className="cp-muted">{message}</span>
        <button type="button" className="cp-btn" onClick={saveDraft}>
          Save Draft
        </button>
        <button type="submit" className="cp-btn cp-btn--blue" disabled={!canPost}>
          {loading ? 'Posting…' : 'Post'}
        </button>
      </div>
    </form>
  );
}
