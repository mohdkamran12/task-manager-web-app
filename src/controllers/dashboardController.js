const Task = require("../models/Task");

const summary = async (req, res) => {
  try {
    const scopeQuery = req.user.role === "admin" && req.query.all === "true" ? {} : { owner: req.user._id };
    const tasks = await Task.find(scopeQuery).lean();

    const now = Date.now();
    const oneDay = 24 * 60 * 60 * 1000;

    const data = {
      total: tasks.length,
      byStatus: {
        todo: 0,
        "in-progress": 0,
        done: 0,
      },
      byPriority: {
        low: 0,
        medium: 0,
        high: 0,
      },
      overdue: 0,
      dueSoon: 0,
      completionRate: 0,
    };

    tasks.forEach((task) => {
      data.byStatus[task.status] += 1;
      data.byPriority[task.priority] += 1;

      if (task.deadline && task.status !== "done") {
        const deadlineTime = new Date(task.deadline).getTime();
        if (deadlineTime < now) {
          data.overdue += 1;
        } else if (deadlineTime - now <= oneDay) {
          data.dueSoon += 1;
        }
      }
    });

    data.completionRate = data.total === 0 ? 0 : Math.round((data.byStatus.done / data.total) * 100);

    return res.status(200).json(data);
  } catch (error) {
    return res.status(500).json({ message: "Failed to load summary", error: error.message });
  }
};

const reminders = async (req, res) => {
  try {
    const scopeQuery = req.user.role === "admin" && req.query.all === "true" ? {} : { owner: req.user._id };
    const now = new Date();
    const nextDay = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    const reminderQuery = {
      ...scopeQuery,
      status: { $ne: "done" },
      deadline: { $gte: now, $lte: nextDay },
    };

    const items = await Task.find(reminderQuery)
      .populate("owner", "name email")
      .sort({ deadline: 1, priority: -1 });

    return res.status(200).json(items);
  } catch (error) {
    return res.status(500).json({ message: "Failed to load reminders", error: error.message });
  }
};

module.exports = { summary, reminders };
