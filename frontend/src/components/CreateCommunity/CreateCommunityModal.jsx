import { useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { LuX } from "react-icons/lu";
import TopicStep from "./steps/TopicStep";
import TypeStep from "./steps/TypeStep";
import DetailsStep from "./steps/DetailsStep";
import SuccessStep from "./steps/SuccessStep";
import { isValidName } from "./communityOptions";
import "./CreateCommunityModal.css";

export default function CreateCommunityModal({ onClose }) {
  const [step, setStep] = useState(1);
  const [topic, setTopic] = useState("");
  const [type, setType] = useState("public");
  const [mature, setMature] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const navigate = useNavigate();

  const canCreate = isValidName(name) && description.trim() !== "";

  async function handleCreate() {
    setLoading(true);
    setError("");

    try {
      const token = localStorage.getItem("token");

      const res = await fetch("/api/communities", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token && { Authorization: `Bearer ${token}` }),
        },
        body: JSON.stringify({ name, description, topic, type, mature }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Something went wrong");
        return;
      }

      setStep(4);
      window.dispatchEvent(new Event("communities-changed"));
    } catch {
      setError("Could not reach the server");
    } finally {
      setLoading(false);
    }
  }

  function goToCommunity() {
    onClose();
    navigate("/r/" + name);
  }

  return createPortal(
    <div className="cc-overlay">
      <div className="cc-modal">
        <button className="cc-close" onClick={onClose} title="Close">
          <LuX size={20} />
        </button>

        {step === 1 && <TopicStep topic={topic} onChange={setTopic} />}
        {step === 2 && (
          <TypeStep type={type} onTypeChange={setType} mature={mature} onMatureChange={setMature} />
        )}
        {step === 3 && (
          <DetailsStep
            name={name}
            onNameChange={(value) => { setName(value); setError(""); }}
            description={description}
            onDescriptionChange={setDescription}
          />
        )}
        {step === 4 && <SuccessStep name={name} description={description} />}

        {step === 3 && error && <p className="cc-error">{error}</p>}

        <div className="cc-footer">
          {step < 4 && (
            <div className="cc-dots">
              {[1, 2, 3, 4].map((n) => (
                <span key={n} className={"cc-dot" + (n === step ? " cc-dot--active" : "")} />
              ))}
            </div>
          )}

          <div className="cc-buttons">
            {step === 1 && <button className="cc-btn" onClick={onClose}>Cancel</button>}
            {(step === 2 || step === 3) && <button className="cc-btn" onClick={() => setStep(step - 1)}>Back</button>}

            {step === 1 && <button className="cc-btn cc-btn--white" disabled={topic === ""} onClick={() => setStep(2)}>Next</button>}
            {step === 2 && <button className="cc-btn cc-btn--white" onClick={() => setStep(3)}>Next</button>}
            {step === 3 && (
              <button className="cc-btn cc-btn--white" disabled={!canCreate || loading} onClick={handleCreate}>
                {loading ? "Creating..." : "Create Community"}
              </button>
            )}
            {step === 4 && <button className="cc-btn cc-btn--link" onClick={goToCommunity}>Go To Community Page</button>}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}