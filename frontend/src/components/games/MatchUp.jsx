import { useEffect, useState } from "react";
import {
    FiAward, FiBell, FiBookmark, FiCamera, FiGift, FiHeart, FiMessageCircle, FiStar,
} from "react-icons/fi";
import "./MatchUp.css";

const BEST_KEY = "matchup_best";
const PAIRS = [
    { name: "award", Icon: FiAward, color: "#e0a100" },
    { name: "bell", Icon: FiBell, color: "#d93a00" },
    { name: "bookmark", Icon: FiBookmark, color: "#2a9d62" },
    { name: "camera", Icon: FiCamera, color: "#8a5cd6" },
    { name: "gift", Icon: FiGift, color: "#d6458f" },
    { name: "heart", Icon: FiHeart, color: "#e03131" },
    { name: "comment", Icon: FiMessageCircle, color: "#4a7be0" },
    { name: "star", Icon: FiStar, color: "#1597a5" },
];

// Two of each picture, in random order (Fisher-Yates shuffle)
function makeCards() {
    const cards = [...PAIRS, ...PAIRS];
    for (let i = cards.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [cards[i], cards[j]] = [cards[j], cards[i]];
    }
    return cards;
}

function loadBest() {
    try {
        return Number(localStorage.getItem(BEST_KEY)) || null;
    } catch {
        return null;
    }
}

function saveBest(moves) {
    try {
        localStorage.setItem(BEST_KEY, String(moves));
    } catch {
        // Ignore storage errors
    }
}

function MatchUp() {
    const [cards, setCards] = useState(makeCards);
    const [open, setOpen] = useState([]);       // positions of the 1 or 2 cards being tried
    const [matched, setMatched] = useState([]); // names of the pairs already found
    const [moves, setMoves] = useState(0);
    const [best, setBest] = useState(loadBest);

    const won = matched.length === PAIRS.length;

    // Two open cards here are always a wrong pair: show them briefly, then close them
    useEffect(() => {
        if (open.length < 2) return;
        const timer = setTimeout(() => setOpen([]), 800);
        return () => clearTimeout(timer);
    }, [open]);

    function flip(position) {
        const card = cards[position];
        if (open.length === 2 || open.includes(position) || matched.includes(card.name)) return;

        if (open.length === 0) {
            setOpen([position]);
            return;
        }

        const newMoves = moves + 1;
        setMoves(newMoves);

        if (cards[open[0]].name !== card.name) {
            setOpen([open[0], position]);
            return;
        }

        const newMatched = [...matched, card.name];
        setMatched(newMatched);
        setOpen([]);
        if (newMatched.length === PAIRS.length && (best === null || newMoves < best)) {
            setBest(newMoves);
            saveBest(newMoves);
        }
    }

    function newGame() {
        setCards(makeCards());
        setOpen([]);
        setMatched([]);
        setMoves(0);
    }

    return (
        <div className="matchup">
            <h1 className="matchup-title">Match Up</h1>
            <p className="matchup-help">Flip two cards at a time and find all {PAIRS.length} pairs.</p>

            <p className="matchup-score">
                Moves: {moves}
                {best !== null && <span className="matchup-best">Best: {best}</span>}
            </p>

            <div className="matchup-board">
                {cards.map(({ name, Icon, color }, position) => {
                    const isMatched = matched.includes(name);
                    const isUp = isMatched || open.includes(position);
                    return (
                        <button
                            key={position}
                            type="button"
                            className={`matchup-card ${isUp ? "up" : ""} ${isMatched ? "matched" : ""}`}
                            style={isUp ? { backgroundColor: color } : undefined}
                            onClick={() => flip(position)}
                            aria-label={isUp ? name : `Hidden card ${position + 1}`}
                        >
                            {isUp && <Icon />}
                        </button>
                    );
                })}
            </div>

            <p className="matchup-status" role="status">
                {won && `You found every pair in ${moves} moves!`}
            </p>

            <button type="button" className="matchup-button" onClick={newGame}>
                New game
            </button>
        </div>
    );
}

export default MatchUp;