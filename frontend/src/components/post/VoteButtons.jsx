import "./VoteButtons.css";
import { useState, useRef, useEffect } from 'react';
import { useAuth } from "../../context/AuthContext";

const DEBOUNCE_MS = 500;

function sendVote(voteUrl, vote, token, keepalive = false) {
    return fetch(voteUrl, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ vote }),
        keepalive,
    });
}

function VoteButtons({ voteUrl, initialScore = 0, initialVote = 0 }) {
    const { user, token, openAuthModal } = useAuth();
    const [upVote, setUpVote] = useState(initialVote === 1);
    const [downVote, setDownVote] = useState(initialVote === -1);
    const [counter, setCounter] = useState(initialScore);

    const currentVoteRef = useRef(initialVote);
    const lastSyncedVoteRef = useRef(initialVote);
    const timerRef = useRef(null);

    function scheduleSync(newVote) {
        currentVoteRef.current = newVote;
        clearTimeout(timerRef.current);
        timerRef.current = setTimeout(syncVote, DEBOUNCE_MS);
    }

    async function syncVote() {
        timerRef.current = null;
        const finalVote = currentVoteRef.current;
        if (finalVote === lastSyncedVoteRef.current) return; // nothing changed

        try {
            const res = await sendVote(voteUrl, finalVote, token);
            if (!res.ok) throw new Error(`Vote failed (${res.status})`);
            lastSyncedVoteRef.current = finalVote;
        } catch (err) {
            console.error(err);
        }
    }

    useEffect(() => {
        return () => {
            if (timerRef.current && currentVoteRef.current !== lastSyncedVoteRef.current) {
                clearTimeout(timerRef.current);
                sendVote(voteUrl, currentVoteRef.current, token, true);
            }
        };
    }, [voteUrl, token]);

    function handleUpVote() {
        if (!user) {
            openAuthModal("login");
            return;
        }
        if (upVote) {
            setUpVote(false);
            setCounter(counter - 1);
            scheduleSync(0);
        } else if (downVote) {
            setDownVote(false);
            setUpVote(true);
            setCounter(counter + 2);
            scheduleSync(1);
        } else {
            setUpVote(true);
            setCounter(counter + 1);
            scheduleSync(1);
        }
    }

    function handleDownVote() {
        if (!user) {
            openAuthModal("login");
            return;
        }
        if (downVote) {
            setDownVote(false);
            setCounter(counter + 1);
            scheduleSync(0);
        } else if (upVote) {
            setUpVote(false);
            setDownVote(true);
            setCounter(counter - 2);
            scheduleSync(-1);
        } else {
            setDownVote(true);
            setCounter(counter - 1);
            scheduleSync(-1);
        }
    }

    return (
        <div className="vote-buttons">
            <button
                type="button"
                aria-label="Upvote"
                aria-pressed={upVote}
                onClick={handleUpVote}
                className={upVote ? 'vote-btn vote-btn--up active' : 'vote-btn vote-btn--up'}
            >
                <svg
                    width="18"
                    height="18"
                    viewBox="0 0 20 20"
                    fill={upVote ? 'currentColor' : 'none'}
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinejoin="round"
                    aria-hidden="true"
                >
                    <path d="M10 3.2 16.5 10h-3.6v6.5H7.1V10H3.5L10 3.2Z" />
                </svg>
            </button>
            <span className={upVote ? 'vote-score--up' : downVote ? 'vote-score--down' : ''}>
                {counter}
            </span>
            <button
                type="button"
                aria-label="Downvote"
                aria-pressed={downVote}
                onClick={handleDownVote}
                className={downVote ? 'vote-btn vote-btn--down active' : 'vote-btn vote-btn--down'}
            >
                <svg
                    width="18"
                    height="18"
                    viewBox="0 0 20 20"
                    fill={downVote ? 'currentColor' : 'none'}
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinejoin="round"
                    aria-hidden="true"
                >
                    <path d="M10 16.8 3.5 10h3.6V3.5h5.8V10h3.6L10 16.8Z" />
                </svg>
            </button>
        </div>
    );
}

export default VoteButtons;
