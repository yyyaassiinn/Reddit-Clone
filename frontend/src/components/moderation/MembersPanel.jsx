import { useEffect, useState } from "react";
import { PiCheck, PiX } from "react-icons/pi";
import { useAuth } from "../../context/AuthContext";
import "./Moderation.css";

// Mod Tools: join requests (private communities) and approved posters (restricted ones)
export default function MembersPanel({ communityName }) {
  const { token } = useAuth();
  const [type, setType] = useState(null);
  const [requests, setRequests] = useState([]);
  const [username, setUsername] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const url = `/api/communities/${encodeURIComponent(communityName)}`;

  // One helper for every request: sends the token and reports errors
  async function send(path, method = "GET") {
    const res = await fetch(`${url}${path}`, {
      method,
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Something went wrong");
    return data;
  }

  useEffect(() => {
    let ignore = false;

    async function load() {
      try {
        const community = await send("");
        if (ignore || !community.isModerator) return;
        const list = community.type === "private" ? await send("/requests") : [];
        if (ignore) return;
        setRequests(list);
        setType(community.type);
      } catch (err) {
        if (!ignore) setError(err.message);
      }
    }

    load();
    return () => {
      ignore = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [communityName, token]);

  // Runs one action, then shows the result
  async function run(action, successMessage) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await action();
      setMessage(successMessage);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function answer(request, approve) {
    const path = `/requests/${request._id}`;
    run(
      async () => {
        await (approve ? send(`${path}/approve`, "POST") : send(path, "DELETE"));
        setRequests((prev) => prev.filter((r) => r._id !== request._id));
      },
      `u/${request.user.username} was ${approve ? "approved" : "rejected"}.`,
    );
  }

  function approvePoster(event) {
    event.preventDefault();
    const name = username.trim().replace(/^u\//, "");
    if (!name) return;
    run(
      async () => {
        await send(`/members/${encodeURIComponent(name)}/approve`, "PATCH");
        setUsername("");
      },
      `u/${name} can now post here.`,
    );
  }

  if (type !== "private" && type !== "restricted" && !error) return null;

  return (
    <section className="mod-community">
      {type === "private" && (
        <>
          <h2>Join requests ({requests.length})</h2>
          {requests.length === 0 ? (
            <p className="mod-status">No one is waiting to join.</p>
          ) : (
            <ul className="mod-list">
              {requests.map((request) => (
                <li key={request._id} className="mod-request">
                  <img src={request.user.avatar || "/default-avatar.png"} alt="" />
                  <span className="mod-post-author">u/{request.user.username}</span>
                  <span className="mod-post-date">
                    {new Date(request.requestedAt).toLocaleDateString()}
                  </span>
                  <button
                    type="button"
                    title="Approve"
                    className="mod-icon-btn"
                    disabled={busy}
                    onClick={() => answer(request, true)}
                  >
                    <PiCheck />
                  </button>
                  <button
                    type="button"
                    title="Reject"
                    className="mod-icon-btn"
                    disabled={busy}
                    onClick={() => answer(request, false)}
                  >
                    <PiX />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {type === "restricted" && (
        <>
          <h2>Approve a poster</h2>
          <form className="mod-approve-form" onSubmit={approvePoster}>
            <input
              aria-label="Username"
              placeholder="Username of a member"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
            />
            <button type="submit" className="mod-tab" disabled={busy || !username.trim()}>
              Approve
            </button>
          </form>
        </>
      )}

      {message && <p role="status">{message}</p>}
      {error && <p className="mod-status--error">{error}</p>}
    </section>
  );
}