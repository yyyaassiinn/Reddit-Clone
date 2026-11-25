import { useState } from "react";
import {
    PiTShirt, PiFileText, PiTrophy, PiCurrencyCircleDollar, PiShieldCheck,
    PiSignOut, PiMegaphone, PiChartPieSlice, PiGear,
} from "react-icons/pi";

function UserMenu() {
    const [isOpen, setIsOpen] = useState(false);
    const [darkMode, setDarkMode] = useState(true);

    return (
        <div className="header-user">
            <button className="header-avatar-btn" onClick={() => setIsOpen(!isOpen)}>
                <span className="header-avatar">Y</span>
            </button>

            {isOpen && (
                <div className="header-user-dropdown">
                    <ul className="header-user-list">
                        <li>
                            <a href="/user/youssef_dev" className="header-user-item">
                                <span className="header-avatar">Y</span>
                                <div>
                                    <p>View Profile</p>
                                    <p className="header-user-sub">u/youssef_dev</p>
                                </div>
                            </a>
                        </li>
                        <li>
                            <a href="/avatar" className="header-user-item">
                                <PiTShirt />
                                <p>Edit Avatar</p>
                            </a>
                        </li>
                        <li>
                            <a href="/drafts" className="header-user-item">
                                <PiFileText />
                                <p>Drafts</p>
                            </a>
                        </li>
                        <li>
                            <a href="/achievements" className="header-user-item">
                                <PiTrophy />
                                <div>
                                    <p>Achievements</p>
                                </div>
                            </a>
                        </li>
                        <li>
                            <a href="/earn" className="header-user-item">
                                <PiCurrencyCircleDollar />
                                <div>
                                    <p>Earn</p>
                                    <p className="header-user-sub">Earn cash on Reddit</p>
                                </div>
                            </a>
                        </li>
                        <li>
                            <a href="/premium" className="header-user-item">
                                <PiShieldCheck />
                                <p>Premium</p>
                            </a>
                        </li>
                        <li>
                            <button className="header-user-item" onClick={() => setDarkMode(!darkMode)}>
                                <span className={darkMode ? "header-toggle on" : "header-toggle"}></span>
                                <p>Display Mode</p>
                            </button>
                        </li>
                        <li>
                            <button className="header-user-item">
                                <PiSignOut />
                                <p>Log Out</p>
                            </button>
                        </li>

                        <li><hr className="header-user-divider" /></li>

                        <li>
                            <a href="/advertise" className="header-user-item">
                                <PiMegaphone />
                                <p>Advertise on Reddit</p>
                            </a>
                        </li>
                        <li>
                            <a href="/pro" className="header-user-item">
                                <PiChartPieSlice />
                                <p>Try Reddit Pro <span className="header-user-beta">BETA</span></p>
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