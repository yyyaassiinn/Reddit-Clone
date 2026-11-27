import { GoHome } from "react-icons/go";
import { BsArrowUpRightCircle } from "react-icons/bs";
import { BiNews } from "react-icons/bi";
import { MdOutlineExplore, MdOutlineAccessibilityNew } from "react-icons/md";
import { FaRedditAlien } from "react-icons/fa";
import { HiOutlineSpeakerphone } from "react-icons/hi";
import { LuHexagon, LuScale } from "react-icons/lu";
import {
    FiSettings, FiBarChart2, FiHelpCircle, FiBookOpen, FiBriefcase,
    FiMic, FiUsers, FiShield, FiFileText,
} from "react-icons/fi";


export const links = [
    { label: "Home", path: "/", icon: GoHome },
    { label: "Popular", path: "/popular", icon: BsArrowUpRightCircle },
    { label: "News", path: "/news", icon: BiNews },
    { label: "Explore", path: "/explore", icon: MdOutlineExplore },
];

// TEMP: mock data, replace with API data when backend is ready
export const recentCommunities = [
    { label: "r/AskReddit", path: "/r/AskReddit", icon: FaRedditAlien },
    { label: "r/AlexandriaEgy", path: "/r/AlexandriaEgy", icon: FaRedditAlien },
];

// TEMP: mock data, replace with API data when backend is ready
export const joinedCommunities = [
    { label: "r/webdev", path: "/r/webdev", icon: FaRedditAlien },
    { label: "r/reactjs", path: "/r/reactjs", icon: FaRedditAlien },
];

export const manageCommunitiesLink = {
    label: "Manage Communities", path: "/communities", icon: FiSettings,
};

export const resourceLinks = [
    { label: "About Reddit", path: "/about", icon: FaRedditAlien },
    { label: "Advertise", path: "/advertise", icon: HiOutlineSpeakerphone },
    { label: "Developer Platform", path: "/developers", icon: LuHexagon },
    { label: "Reddit Pro", path: "/pro", icon: FiBarChart2 },
    { label: "Help", path: "/help", icon: FiHelpCircle },
    { label: "Blog", path: "/blog", icon: FiBookOpen },
    { label: "Careers", path: "/careers", icon: FiBriefcase },
    { label: "Press", path: "/press", icon: FiMic },
    { label: "Best of Reddit", path: "/best", icon: FiUsers },
    { label: "Reddit Rules", path: "/rules", icon: LuScale },
    { label: "Privacy Policy", path: "/privacy", icon: FiShield },
    { label: "User Agreement", path: "/user-agreement", icon: FiFileText },
    { label: "Accessibility", path: "/accessibility", icon: MdOutlineAccessibilityNew },
];