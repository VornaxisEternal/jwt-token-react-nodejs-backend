import Task from '../models/Task.js';
import { AppError } from '../utils/errorHandler.js';

/** Normalize date string to noon UTC (YYYY-MM-DD or ISO); return null for empty. */
function parseDateOnly(value) {
  if (value == null || value === '') return null;
  const s = String(value).trim();
  if (!s) return null;
  const match = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) return new Date(`${match[1]}-${match[2]}-${match[3]}T12:00:00.000Z`);
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return null;
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return new Date(`${y}-${m}-${day}T12:00:00.000Z`);
}

/**
 * @route   POST /api/tasks
 * @desc    Create a new task (protected)
 */
export const createTask = async (req, res, next) => {
  try {
    const { title, description, completed, startDate, endDate } = req.body;

    if (!title?.trim()) {
      throw new AppError('Please provide a task title', 400);
    }
    const parsedStart = parseDateOnly(startDate);
    const parsedEnd = parseDateOnly(endDate);
    if (!parsedStart || !parsedEnd) {
      throw new AppError('Start date and end date are required', 400);
    }

    const task = await Task.create({
      title: title.trim(),
      description: description?.trim() || '',
      completed: completed ?? false,
      startDate: parsedStart,
      endDate: parsedEnd,
      user: req.user.id,
    });

    res.status(201).json({
      success: true,
      message: 'Task created successfully',
      data: { task },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/tasks
 * @desc    Get all tasks for the authenticated user
 */
export const getTasks = async (req, res, next) => {
  try {
    const tasks = await Task.find({ user: req.user.id }).sort({ createdAt: -1 });
    const taskList = tasks.map((t) => (t.toObject ? t.toObject() : t));
    res.status(200).json({
      success: true,
      count: taskList.length,
      data: { tasks: taskList },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/tasks/:id
 * @desc    Get single task by ID (must belong to user)
 */
export const getTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      throw new AppError('Task not found', 404);
    }
    if (task.user.toString() !== req.user.id) {
      throw new AppError('Not authorized to access this task', 403);
    }
    const taskObj = task.toObject ? task.toObject() : task;
    res.status(200).json({
      success: true,
      data: { task: taskObj },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PUT /api/tasks/:id
 * @desc    Update a task (must belong to user)
 */
export const updateTask = async (req, res, next) => {
  try {
    let task = await Task.findById(req.params.id);
    if (!task) {
      throw new AppError('Task not found', 404);
    }
    if (task.user.toString() !== req.user.id) {
      throw new AppError('Not authorized to update this task', 403);
    }

    const { title, description, completed, startDate, endDate } = req.body;
    if (title !== undefined) task.title = title.trim();
    if (description !== undefined) task.description = description?.trim() ?? task.description;
    if (typeof completed === 'boolean') task.completed = completed;
    if (startDate !== undefined) task.startDate = parseDateOnly(startDate);
    if (endDate !== undefined) task.endDate = parseDateOnly(endDate);

    await task.save();

    const taskObj = task.toObject ? task.toObject() : task;
    res.status(200).json({
      success: true,
      message: 'Task updated successfully',
      data: { task: taskObj },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   DELETE /api/tasks/:id
 * @desc    Delete a task (must belong to user)
 */
export const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      throw new AppError('Task not found', 404);
    }
    if (task.user.toString() !== req.user.id) {
      throw new AppError('Not authorized to delete this task', 403);
    }
    await task.deleteOne();
    res.status(200).json({
      success: true,
      message: 'Task deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};
