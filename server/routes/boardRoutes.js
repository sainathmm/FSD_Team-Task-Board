const express = require('express');
const router = express.Router();
const Board = require('../models/Board');
const User = require('../models/User');
const { protect } = require('../middleware/authMiddleware');

// @desc    Create a new board
// @route   POST /api/boards
// @access  Private
router.post('/', protect, async (req, res) => {
    const { name, description, startDate, endDate } = req.body;

    try {
        const board = await Board.create({
            name,
            description,
            startDate,
            endDate,
            creator: req.user._id,
            members: [{ user: req.user._id, role: 'admin' }],
            columns: [
                { id: 'todo', title: 'To Do', order: 1 },
                { id: 'inprogress', title: 'In Progress', order: 2 },
                { id: 'done', title: 'Done', order: 3 }
            ]
        });

        res.status(201).json(board);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @desc    Get all boards for user
// @route   GET /api/boards
// @access  Private
router.get('/', protect, async (req, res) => {
    try {
        const boards = await Board.find({
            'members.user': req.user._id
        }).populate('creator', 'name email');
        res.json(boards);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @desc    Get single board
// @route   GET /api/boards/:id
// @access  Private
router.get('/:id', protect, async (req, res) => {
    try {
        const board = await Board.findById(req.params.id)
            .populate('creator', 'name email')
            .populate('members.user', 'name email avatar');

        if (!board) {
            return res.status(404).json({ message: 'Board not found' });
        }

        // Check if user is member
        const isMember = board.members.some(member => member.user._id.toString() === req.user._id.toString());
        if (!isMember) {
            return res.status(401).json({ message: 'Not authorized' });
        }

        res.json(board);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @desc    Invite user to board
// @route   POST /api/boards/:id/invite
// @access  Private (Admin only)
router.post('/:id/invite', protect, async (req, res) => {
    const { email, role } = req.body; // role: 'worker' or 'viewer'

    try {
        const board = await Board.findById(req.params.id);

        if (!board) {
            return res.status(404).json({ message: 'Board not found' });
        }

        // Check if requester is admin/creator
        const requester = board.members.find(m => m.user.toString() === req.user._id.toString());
        if (!requester || requester.role !== 'admin') {
            return res.status(401).json({ message: 'Not authorized to invite' });
        }

        const userToInvite = await User.findOne({ email });
        if (!userToInvite) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Check if already member
        if (board.members.some(m => m.user.toString() === userToInvite._id.toString())) {
            return res.status(400).json({ message: 'User already a member' });
        }

        board.members.push({ user: userToInvite._id, role: role || 'worker' });
        await board.save();

        // Create Notification
        const Notification = require('../models/Notification');
        await Notification.create({
            user: userToInvite._id,
            message: `You have been invited to join board "${board.name}"`,
            type: 'invite',
            link: `/board/${board._id}`
        });

        // Emit socket event
        const io = req.app.get('socketio');
        io.to(userToInvite._id.toString()).emit('notification_received', {
            message: `You have been invited to join board "${board.name}"`,
            link: `/board/${board._id}`
        });

        res.json(board);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @desc    Delete board
// @route   DELETE /api/boards/:id
// @access  Private (Creator only)
router.delete('/:id', protect, async (req, res) => {
    try {
        const board = await Board.findById(req.params.id);

        if (!board) {
            return res.status(404).json({ message: 'Board not found' });
        }

        // Check if user is creator
        if (board.creator.toString() !== req.user._id.toString()) {
            return res.status(401).json({ message: 'Not authorized to delete this board' });
        }

        await board.deleteOne();
        res.json({ message: 'Board removed' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
