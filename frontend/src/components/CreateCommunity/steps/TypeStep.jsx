import { TYPES } from "../communityOptions";

export default function TypeStep({ type, onTypeChange, mature, onMatureChange }) {
  return (
    <>
      <h2>What kind of community is this?</h2>
      <p className="cc-sub">
        Decide who can view and contribute in your community. Only public communities show up in
        search. <b>Important:</b> Once set, you will need to submit a request to change your community type.
      </p>

      {TYPES.map((t) => {
        const Icon = t.icon;
        
        return (
          <label key={t.value} className={"cc-option" + (type === t.value ? " cc-option--selected" : "")}>
            <Icon size={22} />
            <span className="cc-option__text">
              {t.label}
              <small>{t.info}</small>
            </span>
            <input type="radio" name="type" checked={type === t.value} onChange={() => onTypeChange(t.value)} />
          </label>
        );
      })}

      <hr />

      <label className="cc-option">
        <span className="cc-18">18</span>
        <span className="cc-option__text">
          Mature (18+)
          <small>Users must be over 18 to view and contribute</small>
        </span>
        <input type="checkbox" className="cc-switch" checked={mature} onChange={() => onMatureChange(!mature)} />
      </label>
    </>
  );
}