import { useState } from "react";
import { FiChevronUp, FiChevronDown } from "react-icons/fi";

function SidebarSection({ title, children, defaultOpen = false }) {
    const [isOpen, setIsOpen] = useState(defaultOpen);

    return (
        <>
            <hr className="sb-divider" />
            <button className="sb-section-title" onClick={() => setIsOpen(!isOpen)}>
                {title}
                {isOpen ? (
                    <FiChevronUp className="sb-arrow" />
                ) : (
                    <FiChevronDown className="sb-arrow" />
                )}
            </button>
            {isOpen && <div>{children}</div>}
        </>
    );
}

export default SidebarSection;