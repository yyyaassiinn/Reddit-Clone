import CommunityCard from "../CommunityCard";
import { NameMax, DescriptionMax, isValidName } from "../communityOptions";

export default function DetailsStep({ name, onNameChange, description, onDescriptionChange }) {
  return (
    <>
      <h2>Tell us about your community</h2>
      <p className="cc-sub">A name and description help people understand what your community is all about.</p>

      <div className="cc-columns">
        <div className="cc-form">
          <input
            className="cc-input"
            placeholder="Community name *"
            maxLength={NameMax}
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
          />
          <div className="cc-count">
            {name !== "" && !isValidName(name) && (
              <span className="cc-error">3–21 characters: letters, numbers or _ only</span>
            )}
            {name.length}/{NameMax}
          </div>

          <textarea
            className="cc-input cc-textarea"
            placeholder="Description *"
            maxLength={DescriptionMax}
            value={description}
            onChange={(e) => onDescriptionChange(e.target.value)}
          />
          <div className="cc-count">{description.length}</div>
        </div>

        <CommunityCard name={name} description={description} />
      </div>
    </>
  );
}