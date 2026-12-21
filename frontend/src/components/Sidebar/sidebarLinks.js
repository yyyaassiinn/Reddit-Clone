import { GoHome } from "react-icons/go";
import { FaRedditAlien } from "react-icons/fa";
import { HiOutlineSpeakerphone } from "react-icons/hi";
import { FiHelpCircle } from "react-icons/fi";
import { LuCopy, LuPuzzle } from "react-icons/lu";

export const gameLinks = [
    { label: "Upword", path: "/games/upword", icon: LuPuzzle },
    { label: "Match Up", path: "/games/matchup", icon: LuCopy },
];

export const links = [
    { label: "Home", path: "/", icon: GoHome },
];

export const resourceLinks = [
    { label: "About Reddit", path: "https://redditinc.com/", icon: FaRedditAlien },
    { label: "Advertise", path: "https://ads.reddit.com/register?utm_source=web3x_consumer&utm_name=left_nav_cta", icon: HiOutlineSpeakerphone },
    { label: "Help", path: "https://support.reddithelp.com/hc/en-us?utm_campaign=evergreen&utm_medium=footer&utm_source=reddit", icon: FiHelpCircle },
];