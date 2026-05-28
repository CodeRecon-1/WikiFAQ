const express = require('express');
const User = require('../models/User');
const Thread = require('../models/Thread');
const Answer = require('../models/Answer');
const { auth } = require('../middleware/auth');

const router = express.Router();

router.get('/leaderboard', async (req, res) => {
  try {
    const users = await User.find({})
      .select('username reputation trustScore acceptedAnswers upvotesReceived')
      .sort({ reputation: -1 })
      .limit(50);
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) return res.status(404).json({ error: 'User not found' });

    const threads = await Thread.find({ author: user._id }).sort({ createdAt: -1 }).limit(10);
    const answers = await Answer.find({ author: user._id }).sort({ createdAt: -1 }).limit(10);

    res.json({ user, threads, answers });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/profile', auth, async (req, res) => {
  const updates = {};
  if (req.body.username) updates.username = req.body.username;
  if (req.body.email) updates.email = req.body.email;
  const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true });
  res.json(user);
});

module.exports = router;
