import "./VoteButtons.css";
import { useState, useRef, useEffect } from 'react';
import { useAuth } from "../../context/AuthContext";

const DEBOUNCE_MS = 500;

function sendVote(postId, vote, token, keepalive = false) {
    return fetch(`/api/posts/${postId}/vote`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ vote }),
        keepalive,
    });
}

function VoteButtons({ postId, initialScore = 0, initialVote = 0 }) {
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
            const res = await sendVote(postId, finalVote, token);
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
                sendVote(postId, currentVoteRef.current, token, true);
            }
        };
    }, [postId, token]);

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
            <button onClick={handleUpVote} className={upVote ? 'active' : ''}>⬆</button>
            <span>{counter}</span>
            <button onClick={handleDownVote} className={downVote ? 'active' : ''}>⬇</button>
        </div>
    );
}

export default VoteButtons;
