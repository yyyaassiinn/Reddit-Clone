import { useState } from "react";
import { PiChatCircleDots, PiPlusSquare, PiBell } from "react-icons/pi";
import "./Header.css";
import SearchBar from "./SearchBar";
import UserMenu from "./UserMenu";
import AuthModal from "../auth/AuthModal";

// TEMP: no backend login yet. Change to true to see the logged-in header
const isLoggedIn = false;

function Header() {
    const [authMode, setAuthMode] = useState(null); // null = closed, "login" or "signup"

    return (
        <header className="header">

            <a href="/" className="header-logo">
                reddit
            </a>

            <SearchBar />

            <div className="header-actions">
                {isLoggedIn ? (
                    <>
                        <button className="header-icon-btn" title="Advertise on Reddit">
                            <span className="header-ad-icon">AD</span>
                        </button>

                        <button className="header-icon-btn" title="Open chat">
                            <PiChatCircleDots />
                        </button>

                        <a href="/submit" className="header-create-btn" title="Create post">
                            <PiPlusSquare />
                            <span>Create</span>
                        </a>

                        <button className="header-icon-btn" title="Open inbox">
                            <PiBell />
                        </button>

                        <UserMenu />
                    </>
                ) : (
                    <>
                        <button className="header-signup-btn" onClick={() => setAuthMode("signup")}>
                            Sign Up
                        </button>
                        <button className="header-login-btn" onClick={() => setAuthMode("login")}>
                            Log In
                        </button>
                    </>
                )}
            </div>

            {authMode && (
                <AuthModal
                    mode={authMode}
                    onClose={() => setAuthMode(null)}
                    onSwitchMode={setAuthMode}
                />
            )}
        </header>
    );
}

export default Header;