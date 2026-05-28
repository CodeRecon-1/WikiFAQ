const express = require('express');
const Thread = require('../models/Thread');
const User = require('../models/User');
const { auth, optionalAuth } = require('../middleware/auth');

const router = express.Router();

const MIN_VIEWS_FOR_FAQ = 50;
const MIN_UPVOTES_FOR_FAQ = 10;
const MIN_TRUST_SCORE_FOR_FAQ = 5;

router.get('/', optionalAuth, async (req, res) => {
  try {
    const { tag, status, sort, page = 1, limit = 20 } = req.query;
    const query = {};
    if (tag) query.tags = tag.toLowerCase();
    if (status) query.status = status;

    let sortOption = { createdAt: -1 };
    if (sort === 'views') sortOption = { views: -1 };
    if (sort === 'upvotes') sortOption = { upvotes: -1 };

    const threads = await Thread.find(query)
      .populate('author', 'username reputation trustScore')
      .sort(sortOption)
      .skip((page - 1) * Number(limit))
      .limit(Number(limit));

    const total = await Thread.countDocuments(query);
    res.json({ threads, total, pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const thread = await Thread.findByIdAndUpdate(
      req.params.id,
      { $inc: { views: 1 } },
      { new: true }
    ).populate('author', 'username reputation trustScore');

    if (!thread) return res.status(404).json({ error: 'Thread not found' });

    const answers = await require('mongoose').model('Answer')
      .find({ thread: thread._id })
      .populate('author', 'username reputation trustScore')
      .sort({ isAccepted: -1, upvotes: -1 });

    res.json({ thread, answers });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', auth, async (req, res) => {
  try {
    const { title, body, tags } = req.body;
    if (!title || !body) {
      return res.status(400).json({ error: 'Title and body are required' });
    }
    const tagList = (tags || []).map(t => t.toLowerCase().trim());
    if (!tagList.includes('question')) {
      tagList.unshift('question');
    }
    const thread = await Thread.create({
      title, body, tags: tagList, author: req.user._id
    });
    await User.findByIdAndUpdate(req.user._id, { $inc: { questionsAsked: 1 } });
    const populated = await thread.populate('author', 'username reputation trustScore');
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/upvote', auth, async (req, res) => {
  try {
    const thread = await Thread.findById(req.params.id);
    if (!thread) return res.status(404).json({ error: 'Thread not found' });

    const userId = req.user._id;
    if (thread.upvoters.includes(userId)) {
      return res.status(400).json({ error: 'Already upvoted' });
    }
    if (thread.downvoters.includes(userId)) {
      thread.downvoters.pull(userId);
      thread.downvotes -= 1;
    }
    thread.upvoters.push(userId);
    thread.upvotes += 1;
    await thread.save();

    await User.findByIdAndUpdate(thread.author, { $inc: { upvotesReceived: 1 } });
    res.json(thread);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/downvote', auth, async (req, res) => {
  try {
    const thread = await Thread.findById(req.params.id);
    if (!thread) return res.status(404).json({ error: 'Thread not found' });

    const userId = req.user._id;
    if (thread.downvoters.includes(userId)) {
      return res.status(400).json({ error: 'Already downvoted' });
    }
    if (thread.upvoters.includes(userId)) {
      thread.upvoters.pull(userId);
      thread.upvotes -= 1;
    }
    thread.downvoters.push(userId);
    thread.downvotes += 1;
    await thread.save();
    res.json(thread);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/check-faq-eligibility/:id', auth, async (req, res) => {
  try {
    const thread = await Thread.findById(req.params.id).populate('author');
    if (!thread) return res.status(404).json({ error: 'Thread not found' });

    const checks = { passed: true, details: [] };

    if (!thread.tags.includes('question')) {
      checks.passed = false;
      checks.details.push('Thread must be tagged as #question');
    }
    if (thread.views < MIN_VIEWS_FOR_FAQ) {
      checks.passed = false;
      checks.details.push(`Minimum ${MIN_VIEWS_FOR_FAQ} views required (has ${thread.views})`);
    }
    if (thread.upvotes < MIN_UPVOTES_FOR_FAQ) {
      checks.passed = false;
      checks.details.push(`Minimum ${MIN_UPVOTES_FOR_FAQ} upvotes required (has ${thread.upvotes})`);
    }
    if (!thread.acceptedAnswer) {
      checks.passed = false;
      checks.details.push('An accepted answer must be marked');
    }
    if (thread.author.trustScore < MIN_TRUST_SCORE_FOR_FAQ) {
      checks.passed = false;
      checks.details.push(`Author needs trust score >= ${MIN_TRUST_SCORE_FOR_FAQ} (has ${thread.author.trustScore})`);
    }
    const existingFAQ = await Thread.findOne({ _id: { $ne: thread._id }, isFAQ: true, tags: { $in: thread.tags } });
    if (existingFAQ) {
      checks.passed = false;
      checks.details.push('Similar FAQ already exists with overlapping tags');
    }

    res.json(checks);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/promote-to-faq', auth, async (req, res) => {
  try {
    const thread = await Thread.findById(req.params.id).populate('author');

    if (!thread) return res.status(404).json({ error: 'Thread not found' });

    const isOP = thread.author._id.toString() === req.user._id.toString();
    const isMod = req.user.role === 'moderator' || req.user.role === 'admin';

    if (!isOP && !isMod) {
      return res.status(403).json({ error: 'Only the original poster or a moderator can promote to FAQ' });
    }

    if (thread.isFAQ) {
      return res.status(400).json({ error: 'Already promoted to FAQ' });
    }

    if (thread.author.trustScore < MIN_TRUST_SCORE_FOR_FAQ) {
      return res.status(400).json({ error: `Author trust score too low (${thread.author.trustScore} < ${MIN_TRUST_SCORE_FOR_FAQ})` });
    }
    if (!thread.acceptedAnswer) {
      return res.status(400).json({ error: 'No accepted answer marked' });
    }
    if (thread.upvotes < MIN_UPVOTES_FOR_FAQ) {
      return res.status(400).json({ error: `Need at least ${MIN_UPVOTES_FOR_FAQ} upvotes (has ${thread.upvotes})` });
    }
    if (thread.views < MIN_VIEWS_FOR_FAQ) {
      return res.status(400).json({ error: `Need at least ${MIN_VIEWS_FOR_FAQ} views (has ${thread.views})` });
    }

    const existingFAQ = await Thread.findOne({
      _id: { $ne: thread._id },
      isFAQ: true,
      tags: { $in: thread.tags }
    });
    if (existingFAQ) {
      return res.status(400).json({ error: 'Similar FAQ already exists with overlapping tags' });
    }

    thread.isFAQ = true;
    thread.faqPromotedAt = new Date();
    await thread.save();

    await User.findByIdAndUpdate(thread.author._id, { $inc: { reputation: 10 } });

    res.json(thread);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
