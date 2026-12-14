const express = require("express");
const router = express.Router();

const Community = require("../models/Community");
const User = require("../models/User");


router.get("/", async (req, res) => {
    const q = (req.query.q || "").trim();
    if (q == "") {
        return res.json({ communities: [], users: [] });
    }
    try {
        const context = new RegExp(q, 'i')
        const communities = await Community.find({ name: context }).select("name description memberCount").limit(5);
        const users = await User.find({ username: context }).select("username avatar").limit(5);
        res.json({ communities, users });
    } catch (error) {
        res.status(500).json({ error: "Search failed" });
    }
});


module.exports = router;