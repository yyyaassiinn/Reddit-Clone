import { useState } from "react";
import { PiX } from "react-icons/pi";
// FAKE DATA: later the backend will give us this
const FAKE_COMMUNITIES = [
    { id: 1, name: "programming", members: 6500000 },
    { id: 2, name: "webdev", members: 2900000 },
    { id: 3, name: "egypt", members: 450000 },
    { id: 4, name: "gaming", members: 44000000 },
    { id: 5, name: "MachineLearning", members: 3000000 },
];

const FAKE_USERS = [
    { id: 1, username: "youssef_dev" },
    { id: 2, username: "omar123" },
    { id: 3, username: "gamer_pro" },
];
function SearchBar() {
    const [searchTerm, setSearchTerm] = useState("");
    const text = searchTerm.trim().toLowerCase();
    let filteredCommunities = [];
    let filteredUsers = [];
    if (text !== "") {
        filteredCommunities = FAKE_COMMUNITIES.filter((community) =>
            community.name.toLowerCase().includes(text)
        );
        filteredUsers = FAKE_USERS.filter((user) =>
            user.username.toLowerCase().includes(text)
        );
    }
    const noResults = filteredCommunities.length === 0 && filteredUsers.length === 0;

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

                    {filteredCommunities.length > 0 && (
                        <>
                            <p className="header-search-section">Communities</p>
                            <ul className="header-search-list">
                                {filteredCommunities.map((community) => (
                                    <li key={community.id}>
                                        <a href={`/r/${community.name}`} className="header-search-item">
                                            r/{community.name}
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </>
                    )}

                    {filteredUsers.length > 0 && (
                        <>
                            <p className="header-search-section">People</p>
                            <ul className="header-search-list">
                                {filteredUsers.map((user) => (
                                    <li key={user.id}>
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