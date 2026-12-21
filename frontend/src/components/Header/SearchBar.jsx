import { useState, useEffect } from "react";
import { PiX } from "react-icons/pi";

function SearchBar() {
    const [searchTerm, setSearchTerm] = useState("");
    const [results, setResults] = useState({ communities: [], users: [] });
    const text = searchTerm.trim().toLowerCase();

    useEffect(() => {
        if (text === "") {
            setResults({ communities: [], users: [] });
            return;
        }

        const controller = new AbortController();

        async function loadResults() {
            try {
                const response = await fetch(`/api/search?q=${encodeURIComponent(text)}`, {
                    signal: controller.signal,
                });
                if (!response.ok) {
                    setResults({ communities: [], users: [] });
                    return;
                }
                const data = await response.json();
                setResults({
                    communities: Array.isArray(data?.communities) ? data.communities : [],
                    users: Array.isArray(data?.users) ? data.users : [],
                });
            } catch {
                if (!controller.signal.aborted) {
                    setResults({ communities: [], users: [] });
                }
            }
        }
        loadResults();
        return () => controller.abort();
    }, [text]);
    const Communities = results.communities || [];
    const Users = results.users || [];
    const noResults = Communities.length === 0 && Users.length === 0;

    return (
        <div className="header-search">
            <img src="/Reddit-symbol.png" alt="" className="header-search-logo" />

            <input
                type="text"
                placeholder="Search Reddit"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
            />
            {searchTerm !== "" && (
                <button className="header-search-clear" onClick={() => setSearchTerm("")}>
                    <PiX />
                </button>
            )}
            {text !== "" && (
                <div className="header-search-dropdown">

                    {Communities.length > 0 && (
                        <>
                            <p className="header-search-section">Communities</p>
                            <ul className="header-search-list">
                                {Communities.map((community) => (
                                    <li key={community._id}>
                                        <a href={`/r/${community.name}`} className="header-search-item">
                                            r/{community.name}
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </>
                    )}

                    {Users.length > 0 && (
                        <>
                            <p className="header-search-section">People</p>
                            <ul className="header-search-list">
                                {Users.map((user) => (
                                    <li key={user._id}>
                                        <a href={`/user/${user.username}`} className="header-search-item">
                                            u/{user.username}
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </>
                    )}

                    {noResults && (
                        <p className="header-search-empty">No results for "{searchTerm}"</p>
                    )}
                </div>
            )}
        </div>
    );
}

export default SearchBar;