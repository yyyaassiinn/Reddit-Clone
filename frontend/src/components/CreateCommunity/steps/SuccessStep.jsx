import { LuCheck } from "react-icons/lu";
import CommunityCard from "../CommunityCard";

// Step 4: "You launched a new community!"
export default function SuccessStep({ name, description }) {
  return (
    <div className="cc-columns cc-done">
      <div>
        <h2>You launched a new community!</h2>
        <p className="cc-sub">
          <b>Here's what you should know</b>
          <br />
          We've applied some settings to help you get started. You can view and edit them anytime in your mod tools.
        </p>
        <div className="cc-chips">
          <span className="cc-chip"><LuCheck color="#46d160" /> Rules</span>
          <span className="cc-chip"><LuCheck color="#46d160" /> Welcome guide</span>
        </div>
      </div>
      <CommunityCard name={name} description={description} />
    </div>
  );
}