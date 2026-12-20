import { PiChatCircleDots, PiPlusSquare, PiBell, PiSun, PiMoon } from "react-icons/pi";
import "./Header.css";
import SearchBar from "./SearchBar";
import UserMenu from "./UserMenu";
import AuthModal from "../auth/AuthModal";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";

function Header() {
    const { user, authModalMode, openAuthModal, closeAuthModal } = useAuth();
    const { isDark, toggleTheme } = useTheme();
    const isLoggedIn = Boolean(user);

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
                        <button className="header-signup-btn" onClick={() => openAuthModal("signup")}>
                            Sign Up
                        </button>
                        <button className="header-login-btn" onClick={() => openAuthModal("login")}>
                            Log In
                        </button>
                    </>
                )}
            </div>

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