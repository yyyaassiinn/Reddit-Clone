import { useEffect, useRef, useState } from "react";
import { WORDS } from "./upwordWords.js";
import "./Upword.css";

const WORD_LENGTH = 5;
const MAX_GUESSES = 6;
const STORAGE_KEY = "upword_daily";
const KEY_ROWS = [
    [..."qwertyuiop"],
    [..."asdfghjkl"],
    ["enter", ..."zxcvbnm", "back"],
];

// Number of days since 1 Jan 1970, using the player's own calendar date
function getToday() {
    const now = new Date();
    return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000;
}

// The saved guesses only count if they were made today
function loadGuesses(day) {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (saved?.day === day && Array.isArray(saved.guesses)) return saved.guesses;
    } catch {
        // Ignore storage errors
    }
    return [];
}

function saveGuesses(day, guesses) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ day, guesses }));
    } catch {
        // Ignore storage errors
    }
}

// Returns "up" (right place), "down" (wrong place) or "none" for each letter
function scoreGuess(guess, answer) {
    const result = Array(WORD_LENGTH).fill("none");
    const left = [...answer];

    // First the exact matches, so each one uses up its letter
    for (let i = 0; i < WORD_LENGTH; i++) {
        if (guess[i] === answer[i]) {
            result[i] = "up";
            left[i] = null;
        }
    }
    // Then the letters that are in the word, but somewhere else
    for (let i = 0; i < WORD_LENGTH; i++) {
        if (result[i] === "up") continue;
        const found = left.indexOf(guess[i]);
        if (found !== -1) {
            result[i] = "down";
            left[found] = null;
        }
    }
    return result;
}

// The best result each letter has had so far, for the keyboard colors
function getKeyColors(guesses, answer) {
    const rank = { none: 0, down: 1, up: 2 };
    const colors = {};
    for (const guess of guesses) {
        scoreGuess(guess, answer).forEach((result, i) => {
            const letter = guess[i];
            if (!colors[letter] || rank[result] > rank[colors[letter]]) {
                colors[letter] = result;
            }
        });
    }
    return colors;
}

function Upword() {
    const [day] = useState(getToday);
    const [practiceWord, setPracticeWord] = useState(null); // null = daily game
    const [guesses, setGuesses] = useState(() => loadGuesses(day));
    const [current, setCurrent] = useState("");
    const [message, setMessage] = useState("");
    const gameRef = useRef(null);

    const answer = practiceWord ?? WORDS[day % WORDS.length];
    const won = guesses.includes(answer);
    const isOver = won || guesses.length === MAX_GUESSES;
    const keyColors = getKeyColors(guesses, answer);

    function handleKey(key) {
        if (isOver) return;
        setMessage("");

        if (key === "back") {
            setCurrent(current.slice(0, -1));
        } else if (key === "enter") {
            if (current.length < WORD_LENGTH) {
                setMessage("Not enough letters");
                return;
            }
            if (guesses.includes(current)) {
                setMessage("You already tried that word");
                return;
            }
            const next = [...guesses, current];
            setGuesses(next);
            setCurrent("");
            if (!practiceWord) saveGuesses(day, next);
        } else if (current.length < WORD_LENGTH) {
            setCurrent(current + key);
        }
    }

    // Take the focus off the sidebar link, so Enter submits a guess
    useEffect(() => {
        gameRef.current?.focus();
    }, []);

    // Physical keyboard. Runs after every render, so handleKey is never old.
    useEffect(() => {
        function onKeyDown(e) {
            if (e.ctrlKey || e.metaKey || e.altKey) return;
            // Don't steal keys from the search bar, the chat, or a focused button
            if (e.target.closest?.("input, textarea, select, [contenteditable]")) return;
            if (e.key === "Enter" && e.target.closest?.("a, button")) return;

            if (e.key === "Enter") handleKey("enter");
            else if (e.key === "Backspace") handleKey("back");
            else if (/^[a-z]$/i.test(e.key)) handleKey(e.key.toLowerCase());
        }

        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    });

    function startPractice() {
        const others = WORDS.filter((w) => w !== answer && w !== WORDS[day % WORDS.length]);
        setPracticeWord(others[Math.floor(Math.random() * others.length)]);
        setGuesses([]);
        setCurrent("");
        setMessage("");
        gameRef.current?.focus();
    }

    function backToDaily() {
        setPracticeWord(null);
        setGuesses(loadGuesses(day));
        setCurrent("");
        setMessage("");
        gameRef.current?.focus();
    }

    let status = message;
    if (won) status = `Solved in ${guesses.length}/${MAX_GUESSES}!`;
    else if (isOver) status = `The word was ${answer.toUpperCase()}`;

    return (
        <div className="upword" ref={gameRef} tabIndex={-1}>
            <h1 className="upword-title">Upword</h1>
            <p className="upword-help">
                {practiceWord ? "Practice word." : "Today's word."} Guess it in {MAX_GUESSES} tries.{" "}
                <span className="upword-legend up">Orange</span> is the right place,{" "}
                <span className="upword-legend down">blue</span> is the wrong place.
            </p>

            <div className="upword-board">
                {Array.from({ length: MAX_GUESSES }, (_, row) => {
                    const isDone = row < guesses.length;
                    const word = isDone ? guesses[row] : row === guesses.length ? current : "";
                    const result = isDone ? scoreGuess(word, answer) : [];
                    return (
                        <div className="upword-row" key={row}>
                            {Array.from({ length: WORD_LENGTH }, (_, i) => (
                                <div
                                    key={i}
                                    className={`upword-tile ${result[i] ?? (word[i] ? "typed" : "")}`}
                                >
                                    {word[i]}
                                </div>
                            ))}
                        </div>
                    );
                })}
            </div>

            <p className="upword-status" role="status">{status}</p>

            <div className="upword-keyboard">
                {KEY_ROWS.map((keys, i) => (
                    <div className="upword-row" key={i}>
                        {keys.map((key) => (
                            <button
                                key={key}
                                type="button"
                                className={`upword-key ${keyColors[key] ?? ""}`}
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => handleKey(key)}
                                disabled={isOver}
                                aria-label={key === "back" ? "Backspace" : key}
                            >
                                {key === "back" ? "⌫" : key}
                            </button>
                        ))}
                    </div>
                ))}
            </div>

            <div className="upword-actions">
                <button type="button" className="upword-button" onClick={startPractice}>
                    {practiceWord ? "New practice word" : "Practice"}
                </button>
                {practiceWord && (
                    <button type="button" className="upword-button" onClick={backToDaily}>
                        Back to today's word
                    </button>
                )}
            </div>
        </div>
    );
}

export default Upword;