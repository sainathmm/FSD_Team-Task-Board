const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const Task = require('../models/Task');
const Board = require('../models/Board');

// @desc    Worker takes up a task
// @route   POST /api/worker/tasks/:id/take-up
// @access  Private (Worker)
router.post('/:id/take-up', protect, async (req, res) => {
    try {
        const task = await Task.findById(req.params.id);

        if (!task) {
            return res.status(404).json({ message: 'Task not found' });
        }

        // Update task status and assign to worker
        task.status = 'inprogress';
        if (!task.assignedTo.includes(req.user._id)) {
            task.assignedTo.push(req.user._id);
        }

        // Add activity log
        task.activityLog.push({
            user: req.user._id,
            action: 'took_up_task',
            details: `${req.user.name} took up this task`,
            timestamp: new Date()
        });

        await task.save();

        const io = req.app.get('socketio');
        io.to(task.board.toString()).emit('task_updated', task);

        res.json(task);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @desc    Add progress update
// @route   POST /api/worker/tasks/:id/progress
// @access  Private (Worker)
router.post('/:id/progress', protect, async (req, res) => {
    try {
        const { percentage, note, status, attachments } = req.body;
        const task = await Task.findById(req.params.id);

        if (!task) {
            return res.status(404).json({ message: 'Task not found' });
        }

        // Check if user is assigned to task
        // Ensure assignedTo contains strings for comparison
        const isAssigned = task.assignedTo.some(u => u.toString() === req.user._id.toString());
        if (!isAssigned) {
            return res.status(403).json({ message: 'Not authorized to update this task' });
        }

        // Add progress update
        task.progressUpdates.push({
            user: req.user._id,
            percentage: percentage || 0,
            note: note || '',
            status: status || 'on-track',
            attachments: attachments || [],
            timestamp: new Date()
        });

        // Add activity log
        task.activityLog.push({
            user: req.user._id,
            action: 'progress_update',
            details: `Updated progress to ${percentage}%`,
            timestamp: new Date()
        });

        await task.save();

        const io = req.app.get('socketio');
        io.to(task.board.toString()).emit('task_updated', task);

        res.json(task);
    } catch (error) {
        console.error('Error adding progress update:', error);
        res.status(500).json({ message: error.message });
    }
});

// @desc    Request completion (worker)
// @route   POST /api/worker/tasks/:id/request-completion
// @access  Private (Worker)
router.post('/:id/request-completion', protect, async (req, res) => {
    try {
        const task = await Task.findById(req.params.id);

        if (!task) {
            return res.status(404).json({ message: 'Task not found' });
        }

        // Check if user is assigned to task
        if (!task.assignedTo.some(u => u.toString() === req.user._id.toString())) {
            return res.status(403).json({ message: 'Not authorized' });
        }

        // Set awaiting approval
        task.awaitingApproval = true;
        task.completedBy = req.user._id;

        // Add activity log
        task.activityLog.push({
            user: req.user._id,
            action: 'requested_completion',
            details: `${req.user.name} requested completion approval`,
            timestamp: new Date()
        });

        await task.save();

        const io = req.app.get('socketio');
        io.to(task.board.toString()).emit('task_updated', task);

        // Notify creator
        const board = await Board.findById(task.board).populate('members.user');
        const creator = board.members.find(m => m.role === 'admin');
        if (creator) {
            io.to(creator.user._id.toString()).emit('completion_requested', {
                task: task,
                worker: req.user.name
            });
        }

        res.json(task);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @desc    Get progress history
// @route   GET /api/worker/tasks/:id/progress
// @access  Private
router.get('/:id/progress', protect, async (req, res) => {
    try {
        const task = await Task.findById(req.params.id)
            .populate('progressUpdates.user', 'name email avatar');

        if (!task) {
            return res.status(404).json({ message: 'Task not found' });
        }

        res.json(task.progressUpdates);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
