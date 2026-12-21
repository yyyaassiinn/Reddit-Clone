import { useState } from "react";
import { PiChatCircleDots, PiPlusSquare, PiSun, PiMoon } from "react-icons/pi";
import "./Header.css";
import SearchBar from "./SearchBar";
import UserMenu from "./UserMenu";
import AuthModal from "../auth/AuthModal";
import ChatPanel from "../Chat/ChatPanel";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";

function Header() {
    const { user, authModalMode, openAuthModal, closeAuthModal } = useAuth();
    const { isDark, toggleTheme } = useTheme();
    const isLoggedIn = Boolean(user);
    const [isChatOpen, setIsChatOpen] = useState(false);

    return (
        <header className="header">

            <a href="/" className="header-logo">
                reddit
            </a>

            <SearchBar />

            <div className="header-actions">
                <button
                    type="button"
                    className="header-icon-btn"
                    onClick={toggleTheme}
                    title={isDark ? "Switch to bright mode" : "Switch to dark mode"}
                    aria-label={isDark ? "Switch to bright mode" : "Switch to dark mode"}
                >
                    {isDark ? <PiSun /> : <PiMoon />}
                </button>
                {isLoggedIn ? (
                    <>
                        <a
                            href="https://ads.reddit.com/register?utm_source=web3x_consumer&utm_name=left_nav_cta"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="header-icon-btn"
                            title="Advertise on Reddit"
                            style={{ textDecoration: "none" }}
                        >
                            <span className="header-ad-icon">AD</span>
                        </a>

                        <button
                            className="header-icon-btn"
                            title="Open chat"
                            onClick={() => setIsChatOpen((prev) => !prev)}
                        >
                            <PiChatCircleDots />
                        </button>

                        <a href="/submit" className="header-create-btn" title="Create post">
                            <PiPlusSquare />
                            <span>Create</span>
                        </a>

                        <UserMenu />
                    </>
                ) : (
                    <>
                        <button className="header-signup-btn" onClick={() => openAuthModal("signup")}>
                            Sign Up
                        </button>
                        <button className="header-login-btn" onClick={() => openAuthModal("login")}>
                            Log In
                        </button>
                    </>
                )}
            </div>

            {isLoggedIn && isChatOpen && (
                <ChatPanel onClose={() => setIsChatOpen(false)} />
            )}

            {authModalMode && (
                <AuthModal
                    mode={authModalMode}
                    onClose={closeAuthModal}
                    onSwitchMode={openAuthModal}
                />
            )}
        </header>
    );
}

export default Header;