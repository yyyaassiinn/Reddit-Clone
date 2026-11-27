import "./VoteButtons.css";
import { useState } from 'react';

function VoteButtons() {
    const [upVote, setUpVote] = useState(false);
    const [downVote, setDownVote] = useState(false);
    const [counter, setCounter] = useState(0);
    function handleUpVote() {
        if (upVote) {
            setUpVote(false);
            setCounter(counter - 1);
        } else if (downVote) {
            setDownVote(false);
            setUpVote(true);
            setCounter(counter + 2);
        } else {
            setUpVote(true);
            setCounter(counter + 1);
        }
    }

    function handleDownVote() {
        if (downVote) {
            setDownVote(false);
            setCounter(counter + 1);
        } else if (upVote) {
            setUpVote(false);
            setDownVote(true);
            setCounter(counter - 2);
        } else {
            setDownVote(true);
            setCounter(counter - 1);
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