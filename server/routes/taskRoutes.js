const express = require('express');
const router = express.Router();
const Task = require('../models/Task');
const Board = require('../models/Board');
const User = require('../models/User');
const { protect } = require('../middleware/authMiddleware');
const { notifyTaskAssignment, notifyTaskUpdate, notifyTaskApproval, notifyTaskRejection } = require('../utils/notificationService');

// @desc    Create a new task
// @route   POST /api/tasks
// @access  Private
router.post('/', protect, async (req, res) => {
    const { title, description, deadline, priority, status, boardId, assignedTo } = req.body;

    try {
        const board = await Board.findById(boardId);
        if (!board) return res.status(404).json({ message: 'Board not found' });

        // Check permissions (Worker can create tasks? Prompt says "Only creator... Add/remove tasks". Workers "Can update task status... Can comment... Can report issues". So Workers CANNOT create tasks.)
        // "Only creator of the board will have: ... Add/remove tasks"
        // So I must check if user is admin/creator.
        const member = board.members.find(m => m.user.toString() === req.user._id.toString());
        if (!member || member.role !== 'admin') {
            return res.status(403).json({ message: 'Only admins can create tasks' });
        }

        const task = await Task.create({
            title,
            description,
            deadline,
            priority,
            status,
            board: boardId,
            assignedTo: assignedTo || []
        });

        // Notify via Socket.io
        const io = req.app.get('socketio');
        io.to(boardId).emit('task_created', task);

        // Send notifications to assigned users
        if (assignedTo && assignedTo.length > 0) {
            for (const userId of assignedTo) {
                const user = await User.findById(userId);
                if (user && user.notificationPreferences?.inApp?.taskAssigned !== false) {
                    await notifyTaskAssignment(user, task, board, io);
                }
            }
        }

        res.status(201).json(task);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @desc    Get tasks for a board
// @route   GET /api/tasks/board/:boardId
// @access  Private
router.get('/board/:boardId', protect, async (req, res) => {
    try {
        const tasks = await Task.find({ board: req.params.boardId })
            .populate('assignedTo', 'name avatar');
        res.json(tasks);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @desc    Update task
// @route   PUT /api/tasks/:id
// @access  Private
router.put('/:id', protect, async (req, res) => {
    try {
        const task = await Task.findById(req.params.id);
        if (!task) return res.status(404).json({ message: 'Task not found' });

        const board = await Board.findById(task.board);
        const member = board.members.find(m => m.user.toString() === req.user._id.toString());

        if (!member) return res.status(401).json({ message: 'Not authorized' });

        // Workers can only update status. Admins can update everything.
        // Workers can only update status. Admins can update everything.
        if (member.role !== 'admin') {
            // Check if only status is being updated
            // Actually, prompt says "Workers: Can update task status".
            // If they try to update other things, we should block or just ignore.
            // For simplicity, I'll allow status update and ignore others if worker.
            // But wait, "Can comment" is separate.

            if (req.body.status) {
                // Check if status is changing to 'done'
                if (req.body.status === 'done' && task.status !== 'done') {
                    task.completedBy = req.user._id;
                    task.completedAt = new Date();
                } else if (req.body.status && req.body.status !== 'done' && task.status === 'done') {
                    // If moving back from done, clear these fields
                    task.completedBy = undefined;
                    task.completedAt = undefined;
                }
                task.status = req.body.status;
            }

            if (req.body.attachments) {
                task.attachments = [...task.attachments, ...req.body.attachments];
            }
        } else {
            // Admin
            // Check if status is changing to 'done'
            if (req.body.status === 'done' && task.status !== 'done') {
                task.completedBy = req.user._id;
                task.completedAt = new Date();
            } else if (req.body.status && req.body.status !== 'done' && task.status === 'done') {
                // If moving back from done, clear these fields
                task.completedBy = undefined;
                task.completedAt = undefined;
            }

            Object.assign(task, req.body);
        }

        await task.save();

        const updatedTask = await Task.findById(req.params.id).populate('assignedTo', 'name avatar');

        // Notify
        const io = req.app.get('socketio');
        io.to(task.board.toString()).emit('task_updated', updatedTask);

        res.json(updatedTask);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @desc    Delete task
// @route   DELETE /api/tasks/:id
// @access  Private (Admin only)
router.delete('/:id', protect, async (req, res) => {
    try {
        const task = await Task.findById(req.params.id);
        if (!task) return res.status(404).json({ message: 'Task not found' });

        const board = await Board.findById(task.board);
        const member = board.members.find(m => m.user.toString() === req.user._id.toString());

        if (!member || member.role !== 'admin') {
            return res.status(403).json({ message: 'Only admins can delete tasks' });
        }

        await task.deleteOne();

        // Notify
        const io = req.app.get('socketio');
        io.to(task.board.toString()).emit('task_deleted', req.params.id);

        res.json({ message: 'Task removed' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @desc    Add material to task
// @route   POST /api/tasks/:id/materials
// @access  Private (Creator only)
router.post('/:id/materials', protect, async (req, res) => {
    try {
        const task = await Task.findById(req.params.id).populate('board');
        if (!task) return res.status(404).json({ message: 'Task not found' });

        const board = await Board.findById(task.board);
        const member = board.members.find(m => m.user.toString() === req.user._id.toString());
        if (!member || member.role !== 'admin') {
            return res.status(403).json({ message: 'Only board creator can add materials' });
        }

        task.materials.push(req.body);
        task.activityLog.push({
            user: req.user._id,
            action: 'added_material',
            field: 'materials',
            newValue: req.body.title,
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

// @desc    Delete material from task
// @route   DELETE /api/tasks/:id/materials/:materialId
// @access  Private (Creator only)
router.delete('/:id/materials/:materialId', protect, async (req, res) => {
    try {
        const task = await Task.findById(req.params.id).populate('board');
        if (!task) return res.status(404).json({ message: 'Task not found' });

        const board = await Board.findById(task.board);
        const member = board.members.find(m => m.user.toString() === req.user._id.toString());
        if (!member || member.role !== 'admin') {
            return res.status(403).json({ message: 'Only board creator can remove materials' });
        }

        task.materials = task.materials.filter(m => m._id.toString() !== req.params.materialId);
        task.activityLog.push({
            user: req.user._id,
            action: 'removed_material',
            field: 'materials',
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

// @desc    Add subtask
// @route   POST /api/tasks/:id/subtasks
// @access  Private
router.post('/:id/subtasks', protect, async (req, res) => {
    try {
        const task = await Task.findById(req.params.id);
        if (!task) return res.status(404).json({ message: 'Task not found' });

        task.subtasks.push(req.body);
        task.activityLog.push({
            user: req.user._id,
            action: 'added_subtask',
            field: 'subtasks',
            newValue: req.body.title,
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

// @desc    Update subtask
// @route   PUT /api/tasks/:id/subtasks/:subtaskId
// @access  Private
router.put('/:id/subtasks/:subtaskId', protect, async (req, res) => {
    try {
        const task = await Task.findById(req.params.id);
        if (!task) return res.status(404).json({ message: 'Task not found' });

        const subtask = task.subtasks.id(req.params.subtaskId);
        if (!subtask) return res.status(404).json({ message: 'Subtask not found' });

        Object.assign(subtask, req.body);
        task.activityLog.push({
            user: req.user._id,
            action: 'updated_subtask',
            field: 'subtasks',
            newValue: subtask.completed ? 'completed' : 'incomplete',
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

// @desc    Add feedback
// @route   POST /api/tasks/:id/feedback
// @access  Private (Assigned workers)
router.post('/:id/feedback', protect, async (req, res) => {
    try {
        const task = await Task.findById(req.params.id);
        if (!task) return res.status(404).json({ message: 'Task not found' });

        task.feedback.push({
            user: req.user._id,
            message: req.body.message,
            type: req.body.type || 'note'
        });
        task.activityLog.push({
            user: req.user._id,
            action: 'added_feedback',
            field: 'feedback',
            newValue: req.body.type,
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

// @desc    Resolve feedback
// @route   PUT /api/tasks/:id/feedback/:feedbackId
// @access  Private (Creator)
router.put('/:id/feedback/:feedbackId', protect, async (req, res) => {
    try {
        const task = await Task.findById(req.params.id).populate('board');
        if (!task) return res.status(404).json({ message: 'Task not found' });

        const board = await Board.findById(task.board);
        const member = board.members.find(m => m.user.toString() === req.user._id.toString());
        if (!member || member.role !== 'admin') {
            return res.status(403).json({ message: 'Only board creator can resolve feedback' });
        }

        const feedback = task.feedback.id(req.params.feedbackId);
        if (!feedback) return res.status(404).json({ message: 'Feedback not found' });

        feedback.resolved = true;
        feedback.resolvedBy = req.user._id;
        feedback.response = req.body.response;
        task.activityLog.push({
            user: req.user._id,
            action: 'resolved_feedback',
            field: 'feedback',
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

// @desc    Add label to task
// @route   POST /api/tasks/:id/labels
// @access  Private
router.post('/:id/labels', protect, async (req, res) => {
    try {
        const task = await Task.findById(req.params.id);
        if (!task) return res.status(404).json({ message: 'Task not found' });

        task.labels.push(req.body);
        task.activityLog.push({
            user: req.user._id,
            action: 'added_label',
            field: 'labels',
            newValue: req.body.name,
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

// @desc    Remove label from task
// @route   DELETE /api/tasks/:id/labels/:labelId
// @access  Private
router.delete('/:id/labels/:labelId', protect, async (req, res) => {
    try {
        const task = await Task.findById(req.params.id);
        if (!task) return res.status(404).json({ message: 'Task not found' });

        task.labels = task.labels.filter(l => l._id.toString() !== req.params.labelId);
        task.activityLog.push({
            user: req.user._id,
            action: 'removed_label',
            field: 'labels',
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

// @desc    Approve task completion (Creator only)
// @route   POST /api/tasks/:id/approve
// @access  Private (Creator)
router.post('/:id/approve', protect, async (req, res) => {
    try {
        const task = await Task.findById(req.params.id).populate('board');

        if (!task) {
            return res.status(404).json({ message: 'Task not found' });
        }

        // Check if user is board creator
        const board = await Board.findById(task.board);
        const isCreator = board.members.find(m => m.user.toString() === req.user._id.toString() && m.role === 'admin');

        if (!isCreator) {
            return res.status(403).json({ message: 'Only board creator can approve tasks' });
        }

        // Approve task
        task.status = 'done';
        task.awaitingApproval = false;
        task.completedAt = new Date();

        // Add activity log
        task.activityLog.push({
            user: req.user._id,
            action: 'approved_completion',
            details: `${req.user.name} approved task completion`,
            timestamp: new Date()
        });

        await task.save();

        const io = req.app.get('socketio');
        io.to(task.board.toString()).emit('task_updated', task);

        // Notify worker
        if (task.completedBy) {
            const worker = await User.findById(task.completedBy);
            if (worker) {
                await notifyTaskApproval(worker, task, board, req.user, io);
            }

            io.to(task.completedBy.toString()).emit('task_approved', {
                task: task,
                approvedBy: req.user.name
            });
        }

        res.json(task);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @desc    Reject task completion (Creator only)
// @route   POST /api/tasks/:id/reject
// @access  Private (Creator)
router.post('/:id/reject', protect, async (req, res) => {
    try {
        const { reason } = req.body;
        const task = await Task.findById(req.params.id).populate('board');

        if (!task) {
            return res.status(404).json({ message: 'Task not found' });
        }

        // Check if user is board creator
        const board = await Board.findById(task.board);
        const isCreator = board.members.find(m => m.user.toString() === req.user._id.toString() && m.role === 'admin');

        if (!isCreator) {
            return res.status(403).json({ message: 'Only board creator can reject tasks' });
        }

        // Reject task
        task.status = 'inprogress';
        task.awaitingApproval = false;
        task.rejectionReason = reason || 'No reason provided';

        // Add activity log
        task.activityLog.push({
            user: req.user._id,
            action: 'rejected_completion',
            details: `${req.user.name} rejected completion: ${reason}`,
            timestamp: new Date()
        });

        await task.save();

        const io = req.app.get('socketio');
        io.to(task.board.toString()).emit('task_updated', task);

        // Notify worker
        if (task.completedBy) {
            const worker = await User.findById(task.completedBy);
            if (worker) {
                await notifyTaskRejection(worker, task, board, req.user, reason, io);
            }

            io.to(task.completedBy.toString()).emit('task_rejected', {
                task: task,
                rejectedBy: req.user.name,
                reason: reason
            });
        }

        res.json(task);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;

