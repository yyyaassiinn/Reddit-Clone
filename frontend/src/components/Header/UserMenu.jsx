import { useState } from "react";
import { PiSignOut, PiMegaphone, PiGear } from "react-icons/pi";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";

function UserMenu() {
    const { user, logout } = useAuth();
    const { isDark, toggleTheme } = useTheme();
    const [isOpen, setIsOpen] = useState(false);

    const username = user?.username || "user";
    const avatarInitial = username.charAt(0).toUpperCase();

    return (
        <div className="header-user">
            <button className="header-avatar-btn" onClick={() => setIsOpen(!isOpen)}>
                <span className="header-avatar">{avatarInitial}</span>
                <span className="header-username">{username}</span>
            </button>

            {isOpen && (
                <div className="header-user-dropdown">
                    <ul className="header-user-list">
                        <li>
                            <a href={`/user/${encodeURIComponent(username)}`} className="header-user-item">
                                <span className="header-avatar">{avatarInitial}</span>
                                <div>
                                    <p>View Profile</p>
                                    <p className="header-user-sub">u/{username}</p>
                                </div>
                            </a>
                        </li>
                        <li>
                            <button className="header-user-item" type="button" onClick={toggleTheme}>
                                <span className={isDark ? "header-toggle on" : "header-toggle"}></span>
                                <p>Dark Mode</p>
                            </button>
                        </li>
                        <li>
                            <button
                                className="header-user-item"
                                onClick={() => {
                                    setIsOpen(false);
                                    logout();
                                }}
                            >
                                <PiSignOut />
                                <p>Log Out</p>
                            </button>
                        </li>

                        <li><hr className="header-user-divider" /></li>

                        <li>
                            <a
                                href="https://ads.reddit.com/register?utm_source=web3x_consumer&utm_name=left_nav_cta"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="header-user-item"
                            >
                                <PiMegaphone />
                                <p>Advertise on Reddit</p>
                            </a>
                        </li>

                        <li><hr className="header-user-divider" /></li>

                        <li>
                            <a href="/settings" className="header-user-item">
                                <PiGear />
                                <p>Settings</p>
                            </a>
                        </li>
                    </ul>
                </div>
            )}
        </div>
    );
}

export default UserMenu;