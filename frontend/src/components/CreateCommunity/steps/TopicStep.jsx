import { TOPICS } from "../communityOptions";


export default function TopicStep({ topic, onChange }) {
  return (
    <>
      <h2>What will your community be about?</h2>
      <p className="cc-sub">Choose a topic to help redditors discover your community</p>
      <div className="cc-topics">
        {TOPICS.map((t) => (
          <button
            key={t}
            className={"cc-topic" + (topic === t ? " cc-topic--selected" : "")}
            onClick={() => onChange(t)}
          >
            {t}
          </button>
        ))}
      </div>
    </>
  );
}