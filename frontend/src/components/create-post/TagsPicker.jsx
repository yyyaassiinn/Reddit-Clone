import { useState } from 'react';

const TAGS = [
  { key: 'spoiler', label: 'Spoiler', info: 'May ruin a surprise'},
  { key: 'nsfw', label: 'Not Safe For Work (NSFW)', info: 'Contains mature or adult content'},
  { key: 'Brand affiliate', label: 'Brand affiliate', info: 'Made for a brand or business' },
];

// "Add tags" button. `post` is the whole post, onChange(tagKey, true/false)
export default function TagsPicker({ post, onChange }) {
  const [open, setOpen] = useState(false);
  const activeTags = TAGS.filter((t) => post[t.key]);

  return (
    <div className="cp-menu cp-tags" onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
      {/* chips for the tags that are on */}
      {activeTags.map((t) => (
        <span key={t.key} className={`cp-chip cp-chip--${t.key}`}>
          {t.label}
          <button type="button" onClick={() => onChange(t.key, false)}>×</button>
        </span>
      ))}

      <button type="button" className="cp-btn cp-btn--small" onClick={() => setOpen(!open)}>
        {activeTags.length ? 'Edit tags' : 'Add tags'}
      </button>

      {open && (
        <>
          <div className="cp-backdrop" onClick={() => setOpen(false)} />
          <div className="cp-dropdown">
            {TAGS.map((t) => (
              <label key={t.key} className="cp-option">
                <span>
                  <b>{t.label}</b>
                  <small className="cp-muted">{t.info}</small>
                </span>
                <input
                  type="checkbox"
                  className="cp-switch"
                  checked={post[t.key]}
                  onChange={(e) => onChange(t.key, e.target.checked)}
                />
              </label>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
