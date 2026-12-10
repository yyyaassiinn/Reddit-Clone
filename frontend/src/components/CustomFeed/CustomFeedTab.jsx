import { useState } from "react";
import { LuX } from "react-icons/lu";
import { FiCheck } from "react-icons/fi";
import "./CustomFeedTab.css";

function CustomFeedTab({ onClose }) {
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [isPrivate, setIsPrivate] = useState(false);
    const [isShownOnProfile, setIsShownOnProfile] = useState(true);

    function handlePrivateClick() {
        const newValue = !isPrivate;
        setIsPrivate(newValue);
        if (newValue) {
            setIsShownOnProfile(false);
        }
    }

    function handleSubmit() {
        console.log("Custom feed created (fake):", { name, description, isPrivate, isShownOnProfile });
        onClose();
    }

    return (
        <div className="cf-overlay">
            <div className="cf-modal">
                <div className="cf-header">
                    <h2 className="cf-title">Create custom feed</h2>
                    <button type="button" className="cf-close" onClick={onClose}>
                        <LuX />
                    </button>
                </div>

                <label className="cf-field">
                    <span className="cf-label">Name<span className="cf-required">*</span></span>
                    <input type="text" className="cf-input" value={name}
                        onChange={(e) => setName(e.target.value)} maxLength={50} />
                </label>
                <p className="cf-counter">{name.length}/50</p>

                <label className="cf-field">
                    <span className="cf-label">Description</span>
                    <input type="text" className="cf-input" value={description}
                        onChange={(e) => setDescription(e.target.value)} maxLength={500} />
                </label>
                <p className="cf-counter">{description.length}/500</p>

                <div className="cf-toggle-row">
                    <div>
                        <p className="cf-toggle-title">Make private</p>
                        <p className="cf-toggle-subtitle">Only viewable by you</p>
                    </div>
                    <button type="button"
                        className={isPrivate ? "cf-toggle cf-toggle--on" : "cf-toggle"}
                        onClick={handlePrivateClick}>
                        <span className="cf-toggle-knob">{isPrivate && <FiCheck />}</span>
                    </button>
                </div>

                <div className="cf-toggle-row">
                    <div>
                        <p className="cf-toggle-title">Show on profile</p>
                        <p className="cf-toggle-subtitle">Display this feed on your profile so others can find it</p>
                    </div>
                    <button type="button"
                        className={isShownOnProfile ? "cf-toggle cf-toggle--on" : "cf-toggle"}
                        disabled={isPrivate}
                        onClick={() => setIsShownOnProfile(!isShownOnProfile)}>
                        <span className="cf-toggle-knob">{isShownOnProfile && <FiCheck />}</span>
                    </button>
                </div>

                <div className="cf-buttons">
                    <button type="button" className="cf-btn" onClick={onClose}>Cancel</button>
                    <button type="button" className="cf-btn cf-btn--white"
                        disabled={name.trim() === ""} onClick={handleSubmit}>Submit</button>
                </div>
            </div>
        </div>
    );
}

export default CustomFeedTab;