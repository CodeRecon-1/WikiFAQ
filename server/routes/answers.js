const express = require('express');
const Answer = require('../models/Answer');
const Thread = require('../models/Thread');
const User = require('../models/User');
const { auth } = require('../middleware/auth');

const router = express.Router();

router.post('/', auth, async (req, res) => {
  try {
    const { body, threadId } = req.body;
    if (!body || !threadId) {
      return res.status(400).json({ error: 'Body and threadId are required' });
    }
    const thread = await Thread.findById(threadId);
    if (!thread) return res.status(404).json({ error: 'Thread not found' });

    const answer = await Answer.create({
      body, thread: threadId, author: req.user._id
    });

    thread.answerCount += 1;
    await thread.save();

    await User.findByIdAndUpdate(req.user._id, { $inc: { answersGiven: 1, trustScore: 1 } });

    const populated = await answer.populate('author', 'username reputation trustScore');
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/upvote', auth, async (req, res) => {
  try {
    const answer = await Answer.findById(req.params.id);
    if (!answer) return res.status(404).json({ error: 'Answer not found' });

    const userId = req.user._id;
    if (answer.upvoters.includes(userId)) {
      return res.status(400).json({ error: 'Already upvoted' });
    }
    if (answer.downvoters.includes(userId)) {
      answer.downvoters.pull(userId);
      answer.downvotes -= 1;
    }
    answer.upvoters.push(userId);
    answer.upvotes += 1;
    await answer.save();

    await User.findByIdAndUpdate(answer.author, { $inc: { upvotesReceived: 1 } });
    res.json(answer);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/downvote', auth, async (req, res) => {
  try {
    const answer = await Answer.findById(req.params.id);
    if (!answer) return res.status(404).json({ error: 'Answer not found' });

    const userId = req.user._id;
    if (answer.downvoters.includes(userId)) {
      return res.status(400).json({ error: 'Already downvoted' });
    }
    if (answer.upvoters.includes(userId)) {
      answer.upvoters.pull(userId);
      answer.upvotes -= 1;
    }
    answer.downvoters.push(userId);
    answer.downvotes += 1;
    await answer.save();
    res.json(answer);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/accept', auth, async (req, res) => {
  try {
    const answer = await Answer.findById(req.params.id);
    if (!answer) return res.status(404).json({ error: 'Answer not found' });

    const thread = await Thread.findById(answer.thread);
    if (!thread) return res.status(404).json({ error: 'Thread not found' });

    const isOP = thread.author.toString() === req.user._id.toString();
    const isMod = req.user.role === 'moderator' || req.user.role === 'admin';

    if (!isOP && !isMod) {
      return res.status(403).json({ error: 'Only the thread author or a moderator can accept answers' });
    }

    if (thread.acceptedAnswer) {
      const prevAccepted = await Answer.findById(thread.acceptedAnswer);
      if (prevAccepted) {
        prevAccepted.isAccepted = false;
        await prevAccepted.save();
      }
    }

    answer.isAccepted = true;
    await answer.save();

    thread.acceptedAnswer = answer._id;
    thread.status = 'resolved';
    await thread.save();

    await User.findByIdAndUpdate(answer.author, {
      $inc: { acceptedAnswers: 1, reputation: 5, trustScore: 3 }
    });

    res.json({ answer, thread });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
