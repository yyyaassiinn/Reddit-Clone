// TEMP: mock data. Will be replaced by the backend later
export const communities = [
    {
        name: "webdev",
        title: "Web Development",
        description: "A community for web developers to share and learn.",
        createdAt: "2012-01-25",
        members: 2400000,
        online: 1200,
        type: "public",
        rules: [
            { title: "Respect others and be civil", description: "No insults or harassment." },
            { title: "No spam", description: "No self-promotion without permission." },
        ],
        moderators: ["Mental-Lead-1283", "webdev_mod"],
    },
    {
        name: "reactjs",
        title: "React",
        description: "Everything about React, the JavaScript library for building UIs.",
        createdAt: "2013-06-01",
        members: 450000,
        online: 300,
        type: "public",
        rules: [
            { title: "Posts must be about React", description: "Keep it on topic." },
        ],
        moderators: ["react_mod"],
    },
    {
        name: "AskReddit",
        title: "Ask Reddit...",
        description: "r/AskReddit is the place to ask and answer thought-provoking questions.",
        createdAt: "2008-01-25",
        members: 50000000,
        online: 15000,
        type: "public",
        rules: [
            { title: "Questions only", description: "Every post must be a question." },
            { title: "No personal info", description: "Don't share anyone's personal information." },
        ],
        moderators: ["ask_mod"],
    },
];