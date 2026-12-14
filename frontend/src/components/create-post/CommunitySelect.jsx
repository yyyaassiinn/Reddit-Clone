import { useState } from 'react';

const COLORS = ['#ff4500', '#0079d3', '#46d160', '#ffb000', '#7193ff', '#ff66ac'];

// "Select a community" button that opens a searchable list
export default function CommunitySelect({ communities, value, onChange }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const close = () => {
    setOpen(false);
    setSearch('');
  };

  const choose = (id) => {
    onChange(id);
    close();
  };

  const selected = communities.find((c) => c._id === value);
  const results = communities.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase().replace('r/', ''))
  );

  // Coloured circle with the first letter of the name
  const icon = (name) => (
    <span className="cp-icon" style={{ background: COLORS[name.length % COLORS.length] }}>
      {name[0].toUpperCase()}
    </span>
  );

  return (
    <div className="cp-menu" onKeyDown={(e) => e.key === 'Escape' && close()}>
      <button type="button" className="cp-pill" onClick={() => setOpen(!open)}>
        {selected ? icon(selected.name) : <span className="cp-icon">r/</span>}
        {selected ? `r/${selected.name}` : 'Select a community'}
        <span className="cp-muted">▾</span>
      </button>

      {open && (
        <>
          {/* invisible layer: clicking anywhere outside closes the menu */}
          <div className="cp-backdrop" onClick={close} />

          <div className="cp-dropdown">
            <input
              className="cp-search"
              placeholder="Search communities"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && results[0]) {
                  e.preventDefault();
                  choose(results[0]._id);
                }
              }}
              autoFocus
            />

            {results.length === 0 && <p className="cp-muted">No communities found</p>}

            {results.map((c) => (
              <button key={c._id} type="button" className="cp-option" onClick={() => choose(c._id)}>
                {icon(c.name)}
                <span>
                  <b>r/{c.name}</b>
                  <small className="cp-muted">
                    {Intl.NumberFormat('en', { notation: 'compact' }).format(c.memberCount)} members
                  </small>
                </span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
