import { LuGlobe, LuEye, LuLock } from "react-icons/lu";


export const TOPICS = [
  "🎎 Anime & Cosplay", "🎨 Art", "💵 Business & Finance", "🧩 Collectibles & Other Hobbies",
  "🎓 Education & Career", "💄 Fashion & Beauty", "🍔 Food & Drinks", "🎮 Games", "💗 Health",
  "🏡 Home & Garden", "📜 Humanities & Law", "🌈 Identity & Relationships", "😂 Internet Culture",
  "🎬 Movies & TV", "🎵 Music", "🌿 Nature & Outdoors", "📰 News & Politics", "🌐 Places & Travel",
  "✨ Pop Culture", "✏️ Q&As & Stories", "📖 Reading & Writing", "🧪 Sciences", "💀 Spooky",
  "🏅 Sports", "💻 Technology", "🚗 Vehicles", "🧘 Wellness",
];

export const TYPES = [
  { value: "public", icon: LuGlobe, label: "Public", info: "Anyone can view, post, and comment to this community" },
  { value: "restricted", icon: LuEye, label: "Restricted", info: "Anyone can view, but only approved users can contribute" },
  { value: "private", icon: LuLock, label: "Private", info: "Only approved users can view and contribute" },
];

export const NameMax = 21;
export const DescriptionMax = 500;


export function isValidName(name) {
  return /^[A-Za-z0-9_]{3,21}$/.test(name);
}