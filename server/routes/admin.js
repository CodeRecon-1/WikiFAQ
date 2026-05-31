const express = require('express');
const Thread = require('../models/Thread');
const Answer = require('../models/Answer');
const User = require('../models/User');
const { auth, moderatorAuth } = require('../middleware/auth');

const router = express.Router();

router.use(auth, moderatorAuth);

router.get('/queue/count', async (req, res) => {
  try {
    const count = await Thread.countDocuments({ adminApprovalStatus: 'pending' });
    res.json({ count });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/queue', async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;

    const threads = await Thread.find({ adminApprovalStatus: 'pending' })
      .populate('author', 'username reputation trustScore')
      .populate('acceptedAnswer')
      .sort({ upvotes: -1, views: -1 })
      .skip((page - 1) * Number(limit))
      .limit(Number(limit));

    const total = await Thread.countDocuments({ adminApprovalStatus: 'pending' });

    const queueData = await Promise.all(threads.map(async (thread) => {
      const answers = await Answer.find({ thread: thread._id })
        .populate('author', 'username reputation trustScore')
        .sort({ isAccepted: -1, upvotes: -1 });

      return {
        _id: thread._id,
        question: thread.title,
        body: thread.body,
        tags: thread.tags,
        views: thread.views,
        upvotes: thread.upvotes,
        answerCount: thread.answerCount,
        author: thread.author,
        status: thread.status,
        acceptedAnswer: thread.acceptedAnswer,
        adminEditedQuestion: thread.adminEditedQuestion,
        adminEditedAnswer: thread.adminEditedAnswer,
        adminAnswerSource: thread.adminAnswerSource,
        answers,
        createdAt: thread.createdAt
      };
    }));

    res.json({ queue: queueData, total, pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/queue/dismissed', async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;

    const threads = await Thread.find({ adminApprovalStatus: 'dismissed' })
      .populate('author', 'username reputation trustScore')
      .populate('adminReviewedBy', 'username')
      .sort({ adminReviewedAt: -1 })
      .skip((page - 1) * Number(limit))
      .limit(Number(limit));

    const total = await Thread.countDocuments({ adminApprovalStatus: 'dismissed' });

    res.json({
      queue: threads.map(t => ({
        _id: t._id,
        question: t.title,
        body: t.body,
        tags: t.tags,
        author: t.author,
        dismissedAt: t.adminReviewedAt,
        dismissedBy: t.adminReviewedBy
      })),
      total,
      pages: Math.ceil(total / limit)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/edit-question/:id', async (req, res) => {
  try {
    const { editedQuestion } = req.body;
    if (!editedQuestion || !editedQuestion.trim()) {
      return res.status(400).json({ error: 'Edited question text is required' });
    }

    const thread = await Thread.findById(req.params.id);
    if (!thread) return res.status(404).json({ error: 'Thread not found' });
    if (thread.adminApprovalStatus !== 'pending') {
      return res.status(400).json({ error: 'Thread is not in pending review' });
    }

    thread.adminEditedQuestion = editedQuestion.trim();
    await thread.save();

    res.json({ message: 'Question updated', adminEditedQuestion: thread.adminEditedQuestion });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/formulate-answer/:id', async (req, res) => {
  try {
    const { answerText, source } = req.body;
    if (!answerText || !answerText.trim()) {
      return res.status(400).json({ error: 'Answer text is required' });
    }
    if (!['accepted', 'edited', 'custom'].includes(source)) {
      return res.status(400).json({ error: 'Source must be accepted, edited, or custom' });
    }

    const thread = await Thread.findById(req.params.id);
    if (!thread) return res.status(404).json({ error: 'Thread not found' });
    if (thread.adminApprovalStatus !== 'pending') {
      return res.status(400).json({ error: 'Thread is not in pending review' });
    }

    if (source === 'accepted') {
      const accepted = await Answer.findById(thread.acceptedAnswer);
      if (!accepted) {
        return res.status(400).json({ error: 'No accepted answer exists on this thread' });
      }
      thread.adminEditedAnswer = accepted.body;
      thread.adminAnswerSource = 'accepted';
    } else {
      thread.adminEditedAnswer = answerText.trim();
      thread.adminAnswerSource = source;
    }

    await thread.save();
    res.json({ message: 'Answer updated', adminEditedAnswer: thread.adminEditedAnswer, adminAnswerSource: thread.adminAnswerSource });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/approve/:id', async (req, res) => {
  try {
    const thread = await Thread.findById(req.params.id).populate('author');
    if (!thread) return res.status(404).json({ error: 'Thread not found' });
    if (thread.adminApprovalStatus !== 'pending') {
      return res.status(400).json({ error: 'Thread is not in pending review' });
    }

    const finalQuestion = thread.adminEditedQuestion || thread.title;

    let finalAnswer = thread.adminEditedAnswer;
    if (!finalAnswer && thread.acceptedAnswer) {
      const accepted = await Answer.findById(thread.acceptedAnswer);
      if (accepted) finalAnswer = accepted.body;
    }
    if (!finalAnswer) {
      return res.status(400).json({ error: 'No answer available. Formulate an answer before approving.' });
    }

    const existingFAQ = await Thread.findOne({
      _id: { $ne: thread._id },
      isFAQ: true,
      tags: { $in: thread.tags }
    });
    if (existingFAQ) {
      return res.status(400).json({ error: 'Similar FAQ already exists with overlapping tags' });
    }

    if (thread.adminEditedQuestion) {
      thread.title = thread.adminEditedQuestion;
    }
    thread.isFAQ = true;
    thread.faqPromotedAt = new Date();
    thread.adminApprovalStatus = 'approved';
    thread.adminReviewedAt = new Date();
    thread.adminReviewedBy = req.user._id;

    if (thread.adminEditedAnswer && thread.adminAnswerSource !== 'accepted') {
      const adminAnswer = await Answer.create({
        body: thread.adminEditedAnswer,
        thread: thread._id,
        author: req.user._id,
        isAccepted: true
      });
      if (thread.acceptedAnswer) {
        const prev = await Answer.findById(thread.acceptedAnswer);
        if (prev) { prev.isAccepted = false; await prev.save(); }
      }
      thread.acceptedAnswer = adminAnswer._id;
    }

    await thread.save();

    await User.findByIdAndUpdate(thread.author._id, { $inc: { reputation: 10 } });

    res.json({ message: 'FAQ approved and published', thread });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/dismiss/:id', async (req, res) => {
  try {
    const thread = await Thread.findById(req.params.id);
    if (!thread) return res.status(404).json({ error: 'Thread not found' });

    thread.adminApprovalStatus = 'dismissed';
    thread.adminReviewedAt = new Date();
    thread.adminReviewedBy = req.user._id;
    await thread.save();

    res.json({ message: 'Question dismissed from admin queue', thread });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/restore/:id', async (req, res) => {
  try {
    const thread = await Thread.findById(req.params.id);
    if (!thread) return res.status(404).json({ error: 'Thread not found' });
    if (thread.adminApprovalStatus !== 'dismissed') {
      return res.status(400).json({ error: 'Thread is not dismissed' });
    }

    thread.adminApprovalStatus = 'pending';
    thread.adminReviewedAt = null;
    thread.adminReviewedBy = null;
    thread.adminEditedQuestion = null;
    thread.adminEditedAnswer = null;
    thread.adminAnswerSource = null;
    await thread.save();

    res.json({ message: 'Question restored to pending queue', thread });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
