const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: require('path').resolve(__dirname, '..', '..', '.env') });

const User = require('../models/User');
const Thread = require('../models/Thread');
const Answer = require('../models/Answer');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/wiki-faq';

async function seed() {
  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB');

  await User.deleteMany({});
  await Thread.deleteMany({});
  await Answer.deleteMany({});
  console.log('Cleared existing data');

  const users = await User.create([
    { username: 'admin', email: 'admin@example.com', password: 'password123', role: 'admin', trustScore: 50, reputation: 100 },
    { username: 'moderator', email: 'mod@example.com', password: 'password123', role: 'moderator', trustScore: 40, reputation: 80 },
    { username: 'alice', email: 'alice@example.com', password: 'password123', trustScore: 25, reputation: 45 },
    { username: 'bob', email: 'bob@example.com', password: 'password123', trustScore: 20, reputation: 35 },
    { username: 'charlie', email: 'charlie@example.com', password: 'password123', trustScore: 15, reputation: 20 },
    { username: 'newuser', email: 'new@example.com', password: 'password123', trustScore: 0, reputation: 0 },
  ]);

  const thread1 = await Thread.create({
    title: 'How do I reset my password?',
    body: 'I forgot my account password and cannot log in. What is the process to reset it?',
    tags: ['question', 'account', 'password'],
    author: users[5]._id,
    views: 120,
    upvotes: 15,
    upvoters: [users[0]._id, users[1]._id, users[2]._id],
  });

  const thread2 = await Thread.create({
    title: 'How to integrate payment gateway in React?',
    body: 'I am building an e-commerce site with React and need to add Stripe payment. Any guides?',
    tags: ['question', 'react', 'payment', 'stripe'],
    author: users[2]._id,
    views: 85,
    upvotes: 12,
    upvoters: [users[0]._id, users[1]._id, users[3]._id],
  });

  const thread3 = await Thread.create({
    title: 'What is the difference between let and var in JavaScript?',
    body: 'I see both being used. When should I use one over the other?',
    tags: ['question', 'javascript', 'basics'],
    author: users[3]._id,
    views: 200,
    upvotes: 25,
    upvoters: [users[0]._id, users[1]._id, users[2]._id, users[4]._id],
  });

  const thread4 = await Thread.create({
    title: 'MongoDB connection keeps dropping',
    body: 'My Node.js app loses connection to MongoDB every few hours. Any ideas?',
    tags: ['question', 'mongodb', 'node'],
    author: users[4]._id,
    views: 30,
    upvotes: 3,
    upvoters: [users[0]._id],
  });

  const answer1 = await Answer.create({
    body: 'Go to the login page and click "Forgot Password". Enter your email and you will receive a reset link. Follow the link to set a new password. Make sure to check your spam folder if you do not see the email within a few minutes.',
    thread: thread1._id,
    author: users[2]._id,
    upvotes: 10,
    upvoters: [users[0]._id, users[1]._id, users[3]._id],
    isAccepted: true,
  });

  const answer2 = await Answer.create({
    body: 'You can use Stripe.js or React Stripe.js library. First install @stripe/stripe-js and @stripe/react-stripe-js. Then wrap your app with Elements provider and use PaymentElement component.',
    thread: thread2._id,
    author: users[0]._id,
    upvotes: 8,
    upvoters: [users[2]._id, users[1]._id, users[3]._id],
    isAccepted: true,
  });

  const answer3 = await Answer.create({
    body: 'let is block-scoped while var is function-scoped. let does not allow redeclaration in the same scope. let also has a Temporal Dead Zone (TDZ) which means you cannot access it before declaration.',
    thread: thread3._id,
    author: users[0]._id,
    upvotes: 20,
    upvoters: [users[1]._id, users[2]._id, users[3]._id, users[4]._id],
    isAccepted: true,
  });

  thread1.acceptedAnswer = answer1._id;
  thread1.isFAQ = true;
  thread1.faqPromotedAt = new Date();
  await thread1.save();

  thread2.acceptedAnswer = answer2._id;
  thread2.isFAQ = true;
  thread2.faqPromotedAt = new Date();
  await thread2.save();

  thread3.acceptedAnswer = answer3._id;
  thread3.isFAQ = true;
  thread3.faqPromotedAt = new Date();
  await thread3.save();

  await User.findByIdAndUpdate(users[2]._id, { $inc: { acceptedAnswers: 1, reputation: 5, trustScore: 3 } });
  await User.findByIdAndUpdate(users[0]._id, { $inc: { acceptedAnswers: 2, reputation: 10, trustScore: 6 } });

  console.log('Seed data created successfully');
  console.log(`  ${users.length} users`);
  console.log(`  4 threads (3 promoted to FAQ)`);
  console.log(`  3 answers (all accepted)`);
  console.log('\nDemo accounts:');
  console.log('  admin@example.com / password123');
  console.log('  alice@example.com / password123');
  console.log('  bob@example.com / password123');

  await mongoose.disconnect();
}

seed().catch(err => {
  console.error('Seed failed:', err);
  process.exit(1);
});
