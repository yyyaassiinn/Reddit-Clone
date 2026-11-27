import { useState } from 'react';

// "Drafts" button at the top right with the list of saved drafts
export default function DraftsMenu({ drafts, communities, onLoad, onDelete }) {
  const [open, setOpen] = useState(false);

  const communityName = (id) => communities.find((c) => c._id === id)?.name;

  return (
    <div className="cp-menu" onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
      <button type="button" className="cp-pill cp-pill--plain" onClick={() => setOpen(!open)}>
        Drafts {drafts.length > 0 && <span className="cp-badge">{drafts.length}</span>}
      </button>

      {open && (
        <>
          <div className="cp-backdrop" onClick={() => setOpen(false)} />
          <div className="cp-dropdown cp-dropdown--right">
            {drafts.length === 0 && <p className="cp-muted">No drafts yet.</p>}

            {drafts.map((d) => (
              <div key={d.id} className="cp-option">
                <button
                  type="button"
                  className="cp-draft"
                  onClick={() => {
                    onLoad(d);
                    setOpen(false);
                  }}
                >
                  <b>{d.title || '(No title)'}</b>
                  <small className="cp-muted">
                    {communityName(d.community) && `r/${communityName(d.community)} · `}
                    {new Date(d.savedAt).toLocaleString()}
                  </small>
                </button>
                <button type="button" title="Delete draft" onClick={() => onDelete(d.id)}>
                  🗑
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
