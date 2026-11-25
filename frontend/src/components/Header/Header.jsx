import { PiChatCircleDots, PiPlusSquare, PiBell } from "react-icons/pi";
import "./Header.css";
import SearchBar from "./SearchBar";
import UserMenu from "./UserMenu";
function Header() {
    return (
        <header className="header">

            <a href="/" className="header-logo">
                reddit
            </a>

            <SearchBar />

            <div className="header-actions">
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
            </div>
        </header>
    );
}

export default Header;