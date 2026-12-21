import { GoHome } from "react-icons/go";
import { BsArrowUpRightCircle } from "react-icons/bs";
import { BiNews } from "react-icons/bi";
import { MdOutlineExplore, MdOutlineAccessibilityNew } from "react-icons/md";
import { FaRedditAlien } from "react-icons/fa";
import { HiOutlineSpeakerphone } from "react-icons/hi";
import {
    FiBarChart2, FiHelpCircle, FiBookOpen, FiBriefcase,
    FiMic, FiUsers, FiShield, FiFileText,
} from "react-icons/fi";
import { LuCopy, LuHexagon, LuPuzzle, LuScale } from "react-icons/lu";
export const gameLinks = [
    { label: "Upword", path: "/games/upword", icon: LuPuzzle },
    { label: "Match Up", path: "/games/matchup", icon: LuCopy },
];


export const links = [
    { label: "Home", path: "/", icon: GoHome },
    { label: "Popular", path: "/popular", icon: BsArrowUpRightCircle },
    { label: "News", path: "/news", icon: BiNews },
    { label: "Explore", path: "/explore", icon: MdOutlineExplore },
];

export const resourceLinks = [
    { label: "About Reddit", path: "https://redditinc.com/", icon: FaRedditAlien },
    { label: "Advertise", path: "https://ads.reddit.com/register?utm_source=web3x_consumer&utm_name=left_nav_cta", icon: HiOutlineSpeakerphone },
    { label: "Help", path: "https://support.reddithelp.com/hc/en-us?utm_campaign=evergreen&utm_medium=footer&utm_source=reddit", icon: FiHelpCircle },
];