const express = require('express');
const Thread = require('../models/Thread');
const Answer = require('../models/Answer');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { tag, page = 1, limit = 20 } = req.query;
    const query = { isFAQ: true };
    if (tag) query.tags = tag.toLowerCase();

    const faqs = await Thread.find(query)
      .populate('author', 'username reputation trustScore')
      .sort({ faqPromotedAt: -1 })
      .skip((page - 1) * Number(limit))
      .limit(Number(limit));

    const total = await Thread.countDocuments(query);

    const faqData = await Promise.all(faqs.map(async (thread) => {
      const acceptedAnswer = thread.acceptedAnswer
        ? await Answer.findById(thread.acceptedAnswer)
          .populate('author', 'username reputation trustScore')
        : null;

      return {
        _id: thread._id,
        question: thread.title,
        body: thread.body,
        tags: thread.tags,
        views: thread.views,
        upvotes: thread.upvotes,
        acceptedAnswer: acceptedAnswer ? {
          body: acceptedAnswer.body,
          author: acceptedAnswer.author,
          upvotes: acceptedAnswer.upvotes,
          acceptedAt: acceptedAnswer.updatedAt
        } : null,
        author: thread.author,
        promotedAt: thread.faqPromotedAt
      };
    }));

    res.json({ faqs: faqData, total, pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/tags', async (req, res) => {
  try {
    const tags = await Thread.distinct('tags', { isFAQ: true });
    res.json(tags.filter(t => t !== 'question').sort());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/search', async (req, res) => {
  try {
    const { q } = req.query;
    if (!q) return res.status(400).json({ error: 'Search query required' });

    const faqs = await Thread.find({
      isFAQ: true,
      $or: [
        { title: { $regex: q, $options: 'i' } },
        { body: { $regex: q, $options: 'i' } },
        { tags: { $regex: q, $options: 'i' } }
      ]
    })
      .populate('author', 'username reputation trustScore')
      .sort({ upvotes: -1 });

    const faqData = await Promise.all(faqs.map(async (thread) => {
      const acceptedAnswer = thread.acceptedAnswer
        ? await Answer.findById(thread.acceptedAnswer)
          .populate('author', 'username reputation trustScore')
        : null;

      return {
        _id: thread._id,
        question: thread.title,
        body: thread.body,
        tags: thread.tags,
        views: thread.views,
        upvotes: thread.upvotes,
        acceptedAnswer: acceptedAnswer ? {
          body: acceptedAnswer.body,
          author: acceptedAnswer.author,
          upvotes: acceptedAnswer.upvotes
        } : null,
        author: thread.author,
        promotedAt: thread.faqPromotedAt
      };
    }));

    res.json({ faqs: faqData, total: faqData.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
