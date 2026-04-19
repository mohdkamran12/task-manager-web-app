const Task = require("../models/Task");

const buildTaskQuery = (user, query) => {
  const taskQuery = user.role === "admin" && query.all === "true" ? {} : { owner: user._id };

  if (query.status) {
    taskQuery.status = query.status;
  }

  if (query.priority) {
    taskQuery.priority = query.priority;
  }

  if (query.search) {
    taskQuery.title = { $regex: query.search, $options: "i" };
  }

  return taskQuery;
};

const createTask = async (req, res) => {
  try {
    const { title, description, priority, status, deadline } = req.body;

    if (!title) {
      return res.status(400).json({ message: "Task title is required" });
    }

    const task = await Task.create({
      title: title.trim(),
      description: description || "",
      priority: priority || "medium",
      status: status || "todo",
      deadline: deadline || null,
      owner: req.user._id,
    });

    return res.status(201).json(task);
  } catch (error) {
    return res.status(500).json({ message: "Failed to create task", error: error.message });
  }
};

const getTasks = async (req, res) => {
  try {
    const taskQuery = buildTaskQuery(req.user, req.query);
    const sortBy = req.query.sortBy || "createdAt";
    const sortOrder = req.query.order === "asc" ? 1 : -1;

    const tasks = await Task.find(taskQuery)
      .populate("owner", "name email role")
      .sort({ [sortBy]: sortOrder, createdAt: -1 });

    return res.status(200).json(tasks);
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch tasks", error: error.message });
  }
};

const updateTask = async (req, res) => {
  try {
    const { id } = req.params;
    const task = await Task.findById(id);

    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    const canEdit = req.user.role === "admin" || task.owner.toString() === req.user._id.toString();
    if (!canEdit) {
      return res.status(403).json({ message: "Not allowed to update this task" });
    }

    const fields = ["title", "description", "priority", "status", "deadline"];
    fields.forEach((field) => {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        task[field] = req.body[field];
      }
    });

    if (task.status === "done") {
      task.reminderSent = true;
    }

    await task.save();
    const updatedTask = await Task.findById(task._id).populate("owner", "name email role");

    return res.status(200).json(updatedTask);
  } catch (error) {
    return res.status(500).json({ message: "Failed to update task", error: error.message });
  }
};

const deleteTask = async (req, res) => {
  try {
    const { id } = req.params;
    const task = await Task.findById(id);

    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    const canDelete = req.user.role === "admin" || task.owner.toString() === req.user._id.toString();
    if (!canDelete) {
      return res.status(403).json({ message: "Not allowed to delete this task" });
    }

    await task.deleteOne();
    return res.status(200).json({ message: "Task deleted" });
  } catch (error) {
    return res.status(500).json({ message: "Failed to delete task", error: error.message });
  }
};

module.exports = {
  createTask,
  getTasks,
  updateTask,
  deleteTask,
};
