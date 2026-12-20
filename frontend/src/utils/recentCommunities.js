const KEY = "recentCommunities";
const MAX = 5;

export function getRecentCommunities() {
    try {
        const saved = JSON.parse(localStorage.getItem(KEY));
        return Array.isArray(saved) ? saved : [];
    } catch {
        return [];
    }
}

export function addRecentCommunity(name) {
    const others = getRecentCommunities().filter(
        (n) => n.toLowerCase() !== name.toLowerCase()
    );
    const updated = [name, ...others].slice(0, MAX);

    try {
        localStorage.setItem(KEY, JSON.stringify(updated));
    } catch {
        return;
    }

    window.dispatchEvent(new Event("recent-changed"));
}