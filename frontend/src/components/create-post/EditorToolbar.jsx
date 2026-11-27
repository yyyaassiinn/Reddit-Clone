import { useRef } from 'react';

// Each button adds Markdown.
// wrap   = text put before and after the selected text
// prefix = text put at the start of the line
// Small line drawings for the toolbar icons
const icon = (path) => (
  <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor"
    strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    {path}
  </svg>
);

const TOOLS = [
  { label: <b>B</b>, title: 'Bold (Ctrl+B)', wrap: ['**', '**'], shortcut: 'b' },
  { label: <i style={{ fontFamily: 'Georgia, serif' }}>I</i>, title: 'Italic (Ctrl+I)', wrap: ['*', '*'], shortcut: 'i' },
  { label: <s>S</s>, title: 'Strikethrough', wrap: ['~~', '~~'] },
  { label: <span>x<sup>2</sup></span>, title: 'Superscript', wrap: ['^(', ')'] },
  { label: icon(<path d="M8.5 11.5l3-3M7.5 9L6 10.5a2.5 2.5 0 003.5 3.5L11 12.5M12.5 11L14 9.5A2.5 2.5 0 0010.5 6L9 7.5" />),
    title: 'Link (Ctrl+K)', wrap: ['[', '](https://)'], shortcut: 'k' },
  { label: icon(<path d="M7 6l-4 4 4 4M13 6l4 4-4 4" />), title: 'Inline code', wrap: ['`', '`'] },
  'divider',
  { label: <b>H</b>, title: 'Heading', prefix: '# ' },
  { label: icon(<><circle cx="4" cy="5.5" r="1" fill="currentColor" /><circle cx="4" cy="10" r="1" fill="currentColor" /><circle cx="4" cy="14.5" r="1" fill="currentColor" /><path d="M8 5.5h9M8 10h9M8 14.5h9" /></>),
    title: 'Bulleted list', prefix: '- ' },
  { label: icon(<path d="M3 4h1.5v4M3 8h3M3 12.5h3l-3 3.5h3M9 6h8M9 14h8" />), title: 'Numbered list', prefix: '1. ' },
  { label: icon(<><path d="M4 4v12" strokeWidth="2.5" /><path d="M8 7h9M8 10h9M8 13h6" /></>), title: 'Quote', prefix: '> ' },
  { label: icon(<><rect x="2.5" y="3.5" width="15" height="13" rx="2" /><path d="M8 8l-2 2 2 2M12 8l2 2-2 2" /></>),
    title: 'Code block', wrap: ['```\n', '\n```'] },
];

// The body editor: the row of icons + the textarea under it
export default function EditorToolbar({ value, onChange, maxLength }) {
  const textareaRef = useRef(null);

  const applyTool = (tool) => {
    const ta = textareaRef.current;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const selected = value.slice(start, end) || 'text';

    let newText, cursor;
    if (tool.wrap) {
      const [before, after] = tool.wrap;
      newText = value.slice(0, start) + before + selected + after + value.slice(end);
      cursor = start + before.length; // select the wrapped text
    } else {
      const lineStart = value.slice(0, start).lastIndexOf('\n') + 1; // start of current line
      newText = value.slice(0, lineStart) + tool.prefix + value.slice(lineStart);
      cursor = start + tool.prefix.length;
    }

    onChange(newText);

    // after React updates the textarea, put the cursor/selection back
    setTimeout(() => {
      ta.focus();
      const selEnd = tool.wrap ? cursor + selected.length : cursor;
      ta.setSelectionRange(cursor, selEnd);
    });
  };

  // Ctrl+B / Ctrl+I / Ctrl+K while typing
  const handleKeyDown = (e) => {
    if (!e.ctrlKey && !e.metaKey) return;
    const tool = TOOLS.find((t) => t.shortcut === e.key.toLowerCase());
    if (tool) {
      e.preventDefault();
      applyTool(tool);
    }
  };

  return (
    <div className="cp-editor">
      <div className="cp-toolbar">
        {TOOLS.map((tool, i) =>
          tool === 'divider' ? (
            <span key={i} className="cp-divider" />
          ) : (
          <button
            key={tool.title}
            type="button"
            title={tool.title}
            onMouseDown={(e) => e.preventDefault()} // keeps the text selected
            onClick={() => applyTool(tool)}
          >
            {tool.label}
          </button>
          )
        )}
      </div>

      <textarea
        ref={textareaRef}
        placeholder="Body text (optional)"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        maxLength={maxLength}
        rows={8}
      />
    </div>
  );
}
