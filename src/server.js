require("dotenv").config();
const cron = require("node-cron");

const app = require("./app");
const connectDB = require("./config/db");
const Task = require("./models/Task");

const port = process.env.PORT || 5000;

const runReminderJob = async () => {
  const now = new Date();
  const nextHour = new Date(now.getTime() + 60 * 60 * 1000);

  const result = await Task.updateMany(
    {
      status: { $ne: "done" },
      reminderSent: false,
      deadline: { $gte: now, $lte: nextHour },
    },
    {
      $set: { reminderSent: true },
    }
  );

  if (result.modifiedCount > 0) {
    console.log(`Reminder job marked ${result.modifiedCount} task(s) for reminder.`);
  }
};

const start = async () => {
  await connectDB();

  cron.schedule("*/30 * * * *", async () => {
    try {
      await runReminderJob();
    } catch (error) {
      console.error(`Reminder job failed: ${error.message}`);
    }
  });

  app.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`);
  });
};

start();
