import { useState } from 'react';
import { PiWarningCircle,PiShieldCheck,PiWarningOctagon,PiSealWarning,PiLock,PiTag} from "react-icons/pi";
const OPTIONS = [
  { field: 'nsfw', icon: PiWarningOctagon, offLabel: 'Add NSFW tag', onLabel: 'Remove NSFW tag' },
  { field: 'spoiler', icon: PiSealWarning, offLabel: 'Add spoiler tag', onLabel: 'Remove spoiler tag' },
  { field: 'locked', icon: PiLock, offLabel: 'Lock comments', onLabel: 'Unlock comments' },
  { field: 'modLabel', icon: PiTag, offLabel: 'Show mod label', onLabel: 'Hide mod label' },
];
export default function ModMenu({ post,isOwnPost,onToggle,onSpam }) {
    const [isOpen, setIsOpen] = useState(false);
    return (
        <div className="mod-menu">
            <button className="mod-shield-btn" onClick={() => setIsOpen(!isOpen)}>
                <PiShieldCheck />
            </button>
            {isOpen && (
             <>
          <div className="mod-backdrop" onClick={() => setIsOpen(false)} />
           <div className="mod-dropdown">
            {OPTIONS
              // "Show mod label" only on your own posts
              .filter((option) => option.field !== 'modLabel' || isOwnPost)
              .map((option) => (
                <button
                  key={option.field}
                  type="button"
                  className="mod-dropdown-item"
                  onClick={() => {
                    setIsOpen(false);
                    onToggle(post._id, option.field);
                  }}
                >
                  <option.icon />
                  {post[option.field] ? option.onLabel : option.offLabel}
                </button>
              ))}

            <button
              type="button"
              className="mod-dropdown-item"
              onClick={() => {
                setIsOpen(false);
                onSpam(post._id);
              }}
            >
              <PiWarningCircle /> Mark as spam
            </button>
          </div>
        </>
      )}
    </div>
  );
}
