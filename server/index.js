const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const dotenv = require('dotenv');
const cron = require('node-cron');
const connectDB = require('./config/db');
const Alert = require('./models/Alert');
const Task = require('./models/Task');
const { sendReminderEmail } = require('./utils/email');

dotenv.config();

connectDB();

const app = express();

// Middleware
app.use(helmet());
const allowedOrigins = [
  process.env.CLIENT_URL,
  'http://localhost:5173',
  'https://updated-task-follow-up.vercel.app',
].filter(Boolean);

app.use(
  cors({
    origin: (origin, cb) => {
      // allow same-origin / tools with no origin, and listed frontends
      if (!origin || allowedOrigins.some((o) => origin === o || origin.startsWith(o))) {
        return cb(null, true);
      }
      // also allow any *.vercel.app preview
      if (origin && origin.endsWith('.vercel.app')) {
        return cb(null, true);
      }
      return cb(null, false);
    },
    credentials: true,
  })
);
app.use(express.json());
app.use(morgan('dev'));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/tasks', require('./routes/tasks'));
app.use('/api/transactions', require('./routes/transactions'));
app.use('/api/alerts', require('./routes/alerts'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// =====================================================
// EMAIL REMINDERS — runs every 5 minutes
// Sends email for tasks starting in the next 15–20 min
// =====================================================
cron.schedule('*/5 * * * *', async () => {
  try {
    const now = new Date();
    const in15Min = new Date(now.getTime() + 15 * 60 * 1000);
    const in20Min = new Date(now.getTime() + 20 * 60 * 1000);

    // Find pending tasks that start soon and haven't had a reminder yet
    const upcomingTasks = await Task.find({
      status: 'pending',
      scheduledStart: {
        $gte: in15Min,
        $lte: in20Min,
      },
      reminderSent: { $ne: true },
    }).populate('user', 'name email');

    for (const task of upcomingTasks) {
      if (!task.user?.email) continue;

      const timeStr = new Date(task.scheduledStart).toLocaleString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });

      await sendReminderEmail({
        to: task.user.email,
        subject: `⏰ Reminder: ${task.title} starts soon`,
        text: `Hi ${task.user.name},\n\nYour task "${task.title}" (${task.category}) starts at ${timeStr}.\n\nGet ready!\n\n— Personal Dashboard`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto;">
            <h2 style="color: #2563eb;">Upcoming Task Reminder</h2>
            <p>Hi <strong>${task.user.name}</strong>,</p>
            <p>Your task <strong>"${task.title}"</strong> 
               <span style="background:#e0e7ff; padding:2px 8px; border-radius:4px; font-size:12px;">
                 ${task.category}
               </span>
               starts at <strong>${timeStr}</strong>.
            </p>
            <p>Get ready!</p>
            <hr style="border:none; border-top:1px solid #e2e8f0; margin: 24px 0;" />
            <p style="color:#94a3b8; font-size:12px;">Personal Dashboard</p>
          </div>
        `,
      });

      // Mark as sent so we don't send again
      task.reminderSent = true;
      await task.save();
    }

    if (upcomingTasks.length > 0) {
      console.log(`[Cron] Sent ${upcomingTasks.length} reminder email(s)`);
    }
  } catch (err) {
    console.error('[Cron] Reminder error:', err.message);
  }
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: 'Server Error' });
});

const PORT = process.env.PORT || 5000;

// Export for Vercel serverless
module.exports = app;

// Local / Render only
if (process.env.VERCEL !== '1') {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}
