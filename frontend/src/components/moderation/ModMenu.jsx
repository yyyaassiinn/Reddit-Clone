import { useState } from 'react';
import { PiProhibit,PiTrash,PiShieldCheck} from "react-icons/pi";
export default function ModMenu({ onRemove }) {
    const [isOpen, setIsOpen] = useState(false);
    return (
        <div className="mod-menu">
            <button className="	mod-shield-btn" onClick={() => setIsOpen(!isOpen)}>
                <PiShieldCheck />
            </button>
            {isOpen && (
             <>
          <div className="mod-backdrop" onClick={() => setIsOpen(false)} />
          <div className="mod-dropdown">
            <button
              type="button"
              className="mod-dropdown-item"
              onClick={() => {
                setIsOpen(false); 
                onRemove();       
              }}
            >
              <PiTrash /> Remove post
            </button>
          </div>
        </>
      )}
    </div>
  );
}