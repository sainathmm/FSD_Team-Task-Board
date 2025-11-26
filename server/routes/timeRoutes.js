const express = require('express');
const router = express.Router();
const Task = require('../models/Task');
const { protect } = require('../middleware/authMiddleware');

// @desc    Start time tracking
// @route   POST /api/time/start
// @access  Private
router.post('/start', protect, async (req, res) => {
    const { taskId } = req.body;

    try {
        const task = await Task.findById(taskId);
        if (!task) {
            return res.status(404).json({ message: 'Task not found' });
        }

        // Check if user is assigned to this task
        const isAssigned = task.assignedTo.some(userId => userId.toString() === req.user._id.toString());
        if (!isAssigned) {
            return res.status(403).json({ message: 'You are not assigned to this task' });
        }

        // Check if there's already a running timer for this user on this task
        const runningEntry = task.timeEntries.find(
            entry => entry.user.toString() === req.user._id.toString() && !entry.endTime
        );

        if (runningEntry) {
            return res.status(400).json({ message: 'Timer already running for this task' });
        }

        // Add new time entry
        task.timeEntries.push({
            user: req.user._id,
            startTime: new Date(),
            description: req.body.description || ''
        });

        await task.save();

        res.json(task);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @desc    Stop time tracking
// @route   POST /api/time/stop
// @access  Private
router.post('/stop', protect, async (req, res) => {
    const { taskId } = req.body;

    try {
        const task = await Task.findById(taskId);
        if (!task) {
            return res.status(404).json({ message: 'Task not found' });
        }

        // Find running time entry for this user
        const runningEntry = task.timeEntries.find(
            entry => entry.user.toString() === req.user._id.toString() && !entry.endTime
        );

        if (!runningEntry) {
            return res.status(400).json({ message: 'No running timer found' });
        }

        // Stop the timer
        runningEntry.endTime = new Date();
        runningEntry.duration = Math.round((runningEntry.endTime - runningEntry.startTime) / 60000); // Convert to minutes

        await task.save();

        res.json(task);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @desc    Add manual time entry
// @route   POST /api/time/manual
// @access  Private
router.post('/manual', protect, async (req, res) => {
    const { taskId, duration, description, date } = req.body;

    try {
        const task = await Task.findById(taskId);
        if (!task) {
            return res.status(404).json({ message: 'Task not found' });
        }

        // Check if user is assigned to this task
        const isAssigned = task.assignedTo.some(userId => userId.toString() === req.user._id.toString());
        if (!isAssigned) {
            return res.status(403).json({ message: 'You are not assigned to this task' });
        }

        const entryDate = date ? new Date(date) : new Date();

        // Add manual time entry
        task.timeEntries.push({
            user: req.user._id,
            startTime: entryDate,
            endTime: entryDate,
            duration: parseInt(duration),
            description: description || '',
            createdAt: new Date()
        });

        await task.save();

        res.json(task);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @desc    Get time entries for a task
// @route   GET /api/time/task/:taskId
// @access  Private
router.get('/task/:taskId', protect, async (req, res) => {
    try {
        const task = await Task.findById(req.params.taskId).populate('timeEntries.user', 'name email');
        if (!task) {
            return res.status(404).json({ message: 'Task not found' });
        }

        // Calculate total time spent
        const totalTime = task.timeEntries.reduce((sum, entry) => sum + (entry.duration || 0), 0);

        res.json({
            timeEntries: task.timeEntries,
            totalTime,
            estimatedTime: task.estimatedTime
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @desc    Delete time entry
// @route   DELETE /api/time/:taskId/:entryId
// @access  Private
router.delete('/:taskId/:entryId', protect, async (req, res) => {
    try {
        const task = await Task.findById(req.params.taskId);
        if (!task) {
            return res.status(404).json({ message: 'Task not found' });
        }

        const entryIndex = task.timeEntries.findIndex(
            entry => entry._id.toString() === req.params.entryId
        );

        if (entryIndex === -1) {
            return res.status(404).json({ message: 'Time entry not found' });
        }

        // Check if user owns this entry or is admin
        if (task.timeEntries[entryIndex].user.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'Not authorized to delete this entry' });
        }

        task.timeEntries.splice(entryIndex, 1);
        await task.save();

        res.json({ message: 'Time entry deleted' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @desc    Get user's time report
// @route   GET /api/time/report
// @access  Private
router.get('/report', protect, async (req, res) => {
    try {
        const { startDate, endDate, boardId } = req.query;

        let query = { 'timeEntries.user': req.user._id };
        if (boardId) {
            query.board = boardId;
        }

        const tasks = await Task.find(query).populate('board', 'name');

        let totalTime = 0;
        const timeByTask = [];

        tasks.forEach(task => {
            const userEntries = task.timeEntries.filter(entry => {
                const matchesUser = entry.user.toString() === req.user._id.toString();
                if (!matchesUser) return false;

                if (startDate && endDate) {
                    const entryDate = new Date(entry.createdAt);
                    return entryDate >= new Date(startDate) && entryDate <= new Date(endDate);
                }
                return true;
            });

            const taskTime = userEntries.reduce((sum, entry) => sum + (entry.duration || 0), 0);
            if (taskTime > 0) {
                totalTime += taskTime;
                timeByTask.push({
                    taskId: task._id,
                    taskTitle: task.title,
                    boardName: task.board?.name || 'Unknown',
                    timeSpent: taskTime,
                    entries: userEntries
                });
            }
        });

        res.json({
            totalTime,
            timeByTask
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
