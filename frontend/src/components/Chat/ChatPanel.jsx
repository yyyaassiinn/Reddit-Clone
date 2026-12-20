import { useEffect, useRef, useState } from "react";
import { FaRedditAlien } from "react-icons/fa";
import {
  PiArrowBendUpLeft,
  PiArrowSquareOut,
  PiCaretDown,
  PiCaretRight,
  PiEnvelopeOpen,
  PiPaperPlaneRight,
  PiPlusCircle,
  PiSlidersHorizontal,
  PiX,
} from "react-icons/pi";
import { useAuth } from "../../context/AuthContext";
import "./ChatPanel.css";

function getOtherParticipant(conversation, currentUserId) {
  const list = conversation?.participants || [];
  return list.find((p) => String(p._id) !== String(currentUserId)) || list[0] || null;
}

export default function ChatPanel({ onClose }) {
  const { user, token } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [activeView, setActiveView] = useState("threads"); // "threads" | "new" | "chat"
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState("");
  const [recipientUsername, setRecipientUsername] = useState("");
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [minimized, setMinimized] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const messagesEndRef = useRef(null);

  const activeConversation = conversations.find((c) => c._id === activeConversationId) || null;
  const activeOther = activeConversation ? getOtherParticipant(activeConversation, user?.id) : null;

  async function fetchConversations() {
    if (!token) return;
    try {
      const res = await fetch("/api/chats", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data)) setConversations(data);
    } catch {
      // ignore transient network errors
    }
  }

  async function fetchMessages(conversationId, showLoader = false) {
    if (!token || !conversationId) return;
    if (showLoader) setLoadingMessages(true);
    try {
      const res = await fetch(`/api/chats/${conversationId}/messages`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data)) setMessages(data);
    } catch {
      // ignore
    } finally {
      if (showLoader) setLoadingMessages(false);
    }
  }

  useEffect(() => {
    fetchConversations();
  }, [token]);

  useEffect(() => {
    if (activeView !== "chat" || !activeConversationId) return;
    fetchMessages(activeConversationId, true);
    const interval = setInterval(() => {
      fetchMessages(activeConversationId, false);
    }, 4000);
    return () => clearInterval(interval);
  }, [activeView, activeConversationId, token]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function handleStartChat(event) {
    event.preventDefault();
    if (!recipientUsername.trim() || sending) return;
    setError("");
    setSending(true);
    try {
      const res = await fetch("/api/chats", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ username: recipientUsername.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not start chat");
        return;
      }
      setConversations((prev) => [data, ...prev.filter((c) => c._id !== data._id)]);
      setActiveConversationId(data._id);
      setActiveView("chat");
      setRecipientUsername("");
    } catch {
      setError("Could not reach the server");
    } finally {
      setSending(false);
    }
  }

  async function handleSendMessage(event) {
    event.preventDefault();
    if (!messageText.trim() || !activeConversationId || sending) return;
    setError("");
    setSending(true);
    try {
      const res = await fetch(`/api/chats/${activeConversationId}/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ text: messageText.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not send message");
        return;
      }
      setMessages((prev) => [...prev, data]);
      setConversations((prev) =>
        prev
          .map((c) =>
            c._id === activeConversationId
              ? { ...c, lastMessage: data.text, lastMessageAt: data.createdAt }
              : c
          )
          .sort((a, b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt))
      );
      setMessageText("");
    } catch {
      setError("Could not reach the server");
    } finally {
      setSending(false);
    }
  }

  function handleGoToMessages() {
    setError("");
    if (conversations.length > 0) {
      setActiveConversationId(conversations[0]._id);
      setActiveView("chat");
    } else {
      setActiveView("new");
    }
  }

  const rightHeaderTitle =
    activeView === "threads"
      ? "Threads"
      : activeView === "new"
        ? "New Chat"
        : activeOther
          ? `u/${activeOther.username}`
          : "Messages";

  const panelClassName = [
    "chat-panel",
    minimized ? "chat-panel--minimized" : "",
    expanded && !minimized ? "chat-panel--expanded" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <aside className={panelClassName} aria-label="Chats">
      {/* Left Column */}
      <div className="chat-sidebar">
        <div className="chat-sidebar-header">
          <div className="chat-brand" onClick={() => setMinimized(false)}>
            <span className="chat-brand-icon">
              <FaRedditAlien />
            </span>
            <span className="chat-brand-title">Chats</span>
          </div>
          <div className="chat-sidebar-tools">
            <button
              type="button"
              className="chat-icon-btn"
              title="Mark all as read"
              onClick={fetchConversations}
            >
              <PiEnvelopeOpen />
            </button>
            <button
              type="button"
              className="chat-icon-btn"
              title="Start new chat"
              onClick={() => {
                setMinimized(false);
                setError("");
                setActiveView("new");
              }}
            >
              <PiPlusCircle />
            </button>
            <button
              type="button"
              className="chat-icon-btn chat-filter-btn"
              title="Filter chats"
              onClick={() => {
                setMinimized(false);
                setActiveView("threads");
              }}
            >
              <PiSlidersHorizontal />
              <PiCaretDown className="chat-tiny-caret" />
            </button>
          </div>
        </div>

        {!minimized && (
          <div className="chat-sidebar-list">
            <button
              type="button"
              className={`chat-threads-row${activeView === "threads" ? " active" : ""}`}
              onClick={() => {
                setError("");
                setActiveView("threads");
              }}
            >
              <span className="chat-threads-left">
                <PiArrowBendUpLeft className="chat-threads-icon" />
                <span>Threads</span>
              </span>
              <PiCaretRight className="chat-threads-arrow" />
            </button>

            <div className="chat-conversation-list">
              {conversations.map((conv) => {
                const other = getOtherParticipant(conv, user?.id);
                const otherName = other?.username || "redditor";
                const isSelected = activeView === "chat" && activeConversationId === conv._id;
                return (
                  <button
                    key={conv._id}
                    type="button"
                    className={`chat-conv-item${isSelected ? " active" : ""}`}
                    onClick={() => {
                      setError("");
                      setActiveConversationId(conv._id);
                      setActiveView("chat");
                    }}
                  >
                    <span className="chat-conv-avatar">
                      {otherName.charAt(0).toUpperCase()}
                    </span>
                    <div className="chat-conv-meta">
                      <span className="chat-conv-name">u/{otherName}</span>
                      <span className="chat-conv-preview">
                        {conv.lastMessage || "No messages yet"}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Right Column */}
      <div className="chat-main">
        <div className="chat-main-header">
          <span className="chat-main-title">{rightHeaderTitle}</span>
          <div className="chat-window-controls">
            <button
              type="button"
              className="chat-icon-btn"
              title={expanded ? "Restore size" : "Expand"}
              onClick={() => {
                setMinimized(false);
                setExpanded((prev) => !prev);
              }}
            >
              <PiArrowSquareOut />
            </button>
            <button
              type="button"
              className="chat-icon-btn"
              title={minimized ? "Restore chat" : "Minimize"}
              onClick={() => setMinimized((prev) => !prev)}
            >
              <PiCaretDown className={minimized ? "chat-caret-up" : ""} />
            </button>
            <button
              type="button"
              className="chat-icon-btn"
              title="Close chat"
              onClick={onClose}
            >
              <PiX />
            </button>
          </div>
        </div>

        {!minimized && (
          <div className="chat-main-body">
            {activeView === "threads" && (
              <div className="chat-empty-state">
                <h2>You don&apos;t have any threads yet</h2>
                <p>When you do, they&apos;ll show up here.</p>
                <button
                  type="button"
                  className="chat-primary-pill"
                  onClick={handleGoToMessages}
                >
                  Go to messages
                </button>
              </div>
            )}

            {activeView === "new" && (
              <form className="chat-new-form" onSubmit={handleStartChat}>
                <h3>Start a new chat</h3>
                <p>Enter the Reddit username of the person you want to message.</p>
                <input
                  type="text"
                  className="chat-input"
                  placeholder="Username (e.g. youssef_dev)"
                  value={recipientUsername}
                  onChange={(e) => setRecipientUsername(e.target.value)}
                  autoFocus
                  required
                />
                {error && <p className="chat-error">{error}</p>}
                <button
                  type="submit"
                  className="chat-primary-pill"
                  disabled={!recipientUsername.trim() || sending}
                >
                  {sending ? "Starting..." : "Start Chat"}
                </button>
              </form>
            )}

            {activeView === "chat" && activeConversation && (
              <div className="chat-thread-view">
                <div className="chat-messages">
                  {loadingMessages ? (
                    <p className="chat-status">Loading messages...</p>
                  ) : messages.length === 0 ? (
                    <p className="chat-status">
                      Say hi to u/{activeOther?.username || "redditor"}!
                    </p>
                  ) : (
                    messages.map((msg) => {
                      const isMine = String(msg.sender?._id) === String(user?.id);
                      return (
                        <div
                          key={msg._id}
                          className={`chat-bubble-row${isMine ? " mine" : ""}`}
                        >
                          <div className="chat-bubble">
                            <span className="chat-bubble-author">
                              {isMine ? "You" : `u/${msg.sender?.username || "redditor"}`}
                            </span>
                            <p className="chat-bubble-text">{msg.text}</p>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {error && <p className="chat-error chat-error--inline">{error}</p>}

                <form className="chat-composer" onSubmit={handleSendMessage}>
                  <input
                    type="text"
                    className="chat-composer-input"
                    placeholder="Message"
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    maxLength={2000}
                  />
                  <button
                    type="submit"
                    className="chat-send-btn"
                    title="Send message"
                    disabled={!messageText.trim() || sending}
                  >
                    <PiPaperPlaneRight />
                  </button>
                </form>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
