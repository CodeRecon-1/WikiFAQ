const mongoose = require('mongoose');

const threadSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  body: { type: String, required: true },
  tags: [{ type: String, trim: true, lowercase: true }],
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  views: { type: Number, default: 0 },
  upvotes: { type: Number, default: 0 },
  upvoters: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  downvotes: { type: Number, default: 0 },
  downvoters: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  acceptedAnswer: { type: mongoose.Schema.Types.ObjectId, ref: 'Answer', default: null },
  isFAQ: { type: Boolean, default: false },
  faqPromotedAt: { type: Date, default: null },
  answerCount: { type: Number, default: 0 },
  status: { type: String, enum: ['open', 'closed', 'resolved'], default: 'open' },
  adminApprovalStatus: { type: String, enum: ['pending', 'approved', 'dismissed'], default: null },
  adminReviewedAt: { type: Date, default: null },
  adminReviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  adminEditedQuestion: { type: String, default: null },
  adminEditedAnswer: { type: String, default: null },
  adminAnswerSource: { type: String, enum: ['accepted', 'edited', 'custom'], default: null }
}, { timestamps: true });

threadSchema.index({ tags: 1 });
threadSchema.index({ isFAQ: 1 });
threadSchema.index({ adminApprovalStatus: 1 });
threadSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('Thread', threadSchema);
