const express = require('express');
const router = express.Router();
const Comment = require('../models/Comment');
const Task = require('../models/Task');
const Board = require('../models/Board');
const { protect } = require('../middleware/authMiddleware');
const { notifyComment } = require('../utils/notificationService');

// @desc    Add a comment (Task or Board Issue)
// @route   POST /api/comments
// @access  Private
router.post('/', protect, async (req, res) => {
    const { text, taskId, boardId, isIssue, issuePriority } = req.body;

    try {
        let boardIdToUse = boardId;
        if (taskId) {
            const task = await Task.findById(taskId);
            if (!task) return res.status(404).json({ message: 'Task not found' });
            boardIdToUse = task.board;
        }

        // Verify membership
        const board = await Board.findById(boardIdToUse);
        if (!board) return res.status(404).json({ message: 'Board not found' });

        const isMember = board.members.some(m => m.user.toString() === req.user._id.toString());
        if (!isMember) return res.status(401).json({ message: 'Not authorized' });

        const comment = await Comment.create({
            text,
            user: req.user._id,
            task: taskId || null,
            board: boardIdToUse,
            isIssue: isIssue || false,
            issuePriority: issuePriority || 'Low'
        });

        const populatedComment = await Comment.findById(comment._id).populate('user', 'name avatar');

        // Notify
        const io = req.app.get('socketio');
        io.to(boardIdToUse.toString()).emit('comment_added', populatedComment);

        // Send notifications
        if (taskId) {
            const task = await Task.findById(taskId);
            await notifyComment(task, board, comment, req.user, io);
        }

        res.status(201).json(populatedComment);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @desc    Get comments for a task
// @route   GET /api/comments/task/:taskId
// @access  Private
router.get('/task/:taskId', protect, async (req, res) => {
    try {
        const comments = await Comment.find({ task: req.params.taskId })
            .populate('user', 'name avatar')
            .sort({ createdAt: 1 });
        res.json(comments);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @desc    Get issues/chat for a board
// @route   GET /api/comments/board/:boardId
// @access  Private
router.get('/board/:boardId', protect, async (req, res) => {
    try {
        // Get comments that are EITHER board-level OR issues
        // Prompt says "Build a comment/chat section inside each board".
        // I'll return comments that have `board` set and `task` is null (General Chat) OR `isIssue` is true.
        const comments = await Comment.find({
            board: req.params.boardId,
            task: null
        })
            .populate('user', 'name avatar')
            .sort({ createdAt: 1 });

        res.json(comments);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
