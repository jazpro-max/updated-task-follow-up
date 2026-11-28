const Task = require('../models/Task');
const Alert = require('../models/Alert');
const {
  createCalendarEvent,
  updateCalendarEvent,
  deleteCalendarEvent,
} = require('../utils/googleCalendar');

// @desc    Get all tasks for user
// @route   GET /api/tasks
exports.getTasks = async (req, res) => {
  try {
    const { category, status, from, to } = req.query;
    const filter = { user: req.user._id };

    if (category) filter.category = category;
    if (status) filter.status = status;
    if (from || to) {
      filter.scheduledStart = {};
      if (from) filter.scheduledStart.$gte = new Date(from);
      if (to) filter.scheduledStart.$lte = new Date(to);
    }

    const tasks = await Task.find(filter).sort({ scheduledStart: 1 });
    res.json({ success: true, count: tasks.length, data: tasks });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single task
// @route   GET /api/tasks/:id
exports.getTask = async (req, res) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }
    res.json({ success: true, data: task });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create task
// @route   POST /api/tasks
exports.createTask = async (req, res) => {
  try {
    const taskData = { ...req.body, user: req.user._id };

    // Calculate end if duration given
    if (taskData.scheduledStart && taskData.durationMinutes && !taskData.scheduledEnd) {
      const start = new Date(taskData.scheduledStart);
      taskData.scheduledEnd = new Date(start.getTime() + taskData.durationMinutes * 60000);
    }

    const task = await Task.create(taskData);

    // Sync to Google Calendar if connected and has schedule
    if (
      req.user.googleTokens?.refresh_token &&
      task.scheduledStart &&
      task.scheduledEnd
    ) {
      try {
        const event = await createCalendarEvent(req.user.googleTokens, {
          title: `[${task.category.toUpperCase()}] ${task.title}`,
          description: task.description,
          start: task.scheduledStart,
          end: task.scheduledEnd,
          timeZone: req.user.preferences?.timezone || 'Africa/Nairobi',
        });
        task.googleEventId = event.id;
        await task.save();
      } catch (gErr) {
        console.error('Google Calendar sync failed:', gErr.message);
      }
    }

    // Create in-app reminder alert if scheduled
    if (task.scheduledStart) {
      const reminderTime = new Date(task.scheduledStart.getTime() - 15 * 60000);
      // Use a safe enum value (task-reminder works for all categories)
      await Alert.create({
        user: req.user._id,
        type: 'task-reminder',
        title: `Upcoming: ${task.title}`,
        message: `Your ${task.category} task starts in 15 minutes.`,
        relatedId: task._id,
        relatedModel: 'Task',
        scheduledFor: reminderTime,
      });
    }

    res.status(201).json({ success: true, data: task });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update task
// @route   PUT /api/tasks/:id
exports.updateTask = async (req, res) => {
  try {
    let task = await Task.findOne({ _id: req.params.id, user: req.user._id });
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    // Recalculate end if needed
    if (req.body.scheduledStart && req.body.durationMinutes) {
      const start = new Date(req.body.scheduledStart);
      req.body.scheduledEnd = new Date(start.getTime() + req.body.durationMinutes * 60000);
    }

    task = await Task.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    // Update Google event if exists
    if (task.googleEventId && req.user.googleTokens?.refresh_token) {
      try {
        await updateCalendarEvent(req.user.googleTokens, task.googleEventId, {
          title: `[${task.category.toUpperCase()}] ${task.title}`,
          description: task.description,
          start: task.scheduledStart,
          end: task.scheduledEnd,
          timeZone: req.user.preferences?.timezone || 'Africa/Nairobi',
        });
      } catch (gErr) {
        console.error('Google update failed:', gErr.message);
      }
    }

    res.json({ success: true, data: task });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete task
// @route   DELETE /api/tasks/:id
exports.deleteTask = async (req, res) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    if (task.googleEventId && req.user.googleTokens?.refresh_token) {
      try {
        await deleteCalendarEvent(req.user.googleTokens, task.googleEventId);
      } catch (gErr) {
        console.error('Google delete failed:', gErr.message);
      }
    }

    await task.deleteOne();
    res.json({ success: true, message: 'Task deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get Forex journal summary
// @route   GET /api/tasks/forex/journal
exports.getForexJournal = async (req, res) => {
  try {
    const trades = await Task.find({
      user: req.user._id,
      category: 'forex',
      'forexJournal.pair': { $exists: true },
    }).sort({ scheduledStart: -1 });

    const summary = {
      totalTrades: trades.length,
      wins: trades.filter((t) => t.forexJournal?.profitLoss > 0).length,
      losses: trades.filter((t) => t.forexJournal?.profitLoss < 0).length,
      totalPnL: trades.reduce((sum, t) => sum + (t.forexJournal?.profitLoss || 0), 0),
    };

    res.json({ success: true, summary, trades });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
