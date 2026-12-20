const express = require('express');
const mongoose = require('mongoose');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const User = require('../models/User');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// GET /api/chats -> list conversations for logged-in user
router.get('/', authMiddleware, async (req, res) => {
  try {
    const conversations = await Conversation.find({ participants: req.user.id })
      .populate('participants', 'username avatar')
      .sort({ lastMessageAt: -1 })
      .lean();
    res.json(conversations);
  } catch (err) {
    console.error('GET /api/chats failed:', err);
    res.status(500).json({ error: 'Could not load chats' });
  }
});

// POST /api/chats -> start or open a 1-on-1 conversation by username
router.post('/', authMiddleware, async (req, res) => {
  const rawUsername = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
  const username = rawUsername.replace(/^u\//i, '');
  if (!username) {
    return res.status(400).json({ error: 'Username is required' });
  }

  try {
    const targetUser = await User.findOne({
      username: new RegExp(`^${escapeRegex(username)}$`, 'i'),
    }).select('_id username avatar');

    if (!targetUser) {
      return res.status(404).json({ error: `User u/${username} not found` });
    }
    if (targetUser._id.equals(req.user.id)) {
      return res.status(400).json({ error: 'You cannot start a chat with yourself' });
    }

    let conversation = await Conversation.findOne({
      participants: { $all: [req.user.id, targetUser._id], $size: 2 },
    }).populate('participants', 'username avatar');

    if (!conversation) {
      conversation = await Conversation.create({
        participants: [req.user.id, targetUser._id],
      });
      await conversation.populate('participants', 'username avatar');
    }

    return res.status(200).json(conversation);
  } catch (err) {
    console.error('POST /api/chats failed:', err);
    return res.status(500).json({ error: 'Could not start chat' });
  }
});

// GET /api/chats/:conversationId/messages -> list messages in a conversation
router.get('/:conversationId/messages', authMiddleware, async (req, res) => {
  const { conversationId } = req.params;
  if (!mongoose.isValidObjectId(conversationId)) {
    return res.status(400).json({ error: 'Invalid conversation id' });
  }

  try {
    const conversation = await Conversation.findOne({
      _id: conversationId,
      participants: req.user.id,
    }).lean();

    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    const messages = await Message.find({ conversation: conversationId })
      .populate('sender', 'username avatar')
      .sort({ createdAt: 1 })
      .lean();

    return res.json(messages);
  } catch (err) {
    console.error('GET /api/chats/:id/messages failed:', err);
    return res.status(500).json({ error: 'Could not load messages' });
  }
});

// POST /api/chats/:conversationId/messages -> send a message
router.post('/:conversationId/messages', authMiddleware, async (req, res) => {
  const { conversationId } = req.params;
  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';

  if (!mongoose.isValidObjectId(conversationId)) {
    return res.status(400).json({ error: 'Invalid conversation id' });
  }
  if (!text) {
    return res.status(400).json({ error: 'Message cannot be empty' });
  }
  if (text.length > 2000) {
    return res.status(400).json({ error: 'Message cannot exceed 2000 characters' });
  }

  try {
    const conversation = await Conversation.findOne({
      _id: conversationId,
      participants: req.user.id,
    });
    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    const message = await Message.create({
      conversation: conversationId,
      sender: req.user.id,
      text,
    });

    conversation.lastMessage = text.slice(0, 120);
    conversation.lastMessageAt = message.createdAt;
    await conversation.save();

    await message.populate('sender', 'username avatar');
    return res.status(201).json(message);
  } catch (err) {
    console.error('POST /api/chats/:id/messages failed:', err);
    return res.status(500).json({ error: 'Could not send message' });
  }
});

module.exports = router;
