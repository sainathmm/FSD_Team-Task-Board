const express = require('express');
const router = express.Router();
const TaskTemplate = require('../models/TaskTemplate');
const Board = require('../models/Board');
const Task = require('../models/Task');
const { protect } = require('../middleware/authMiddleware');

// @desc    Get all templates for a board
// @route   GET /api/templates/board/:boardId
// @access  Private
router.get('/board/:boardId', protect, async (req, res) => {
    try {
        const templates = await TaskTemplate.find({ board: req.params.boardId })
            .populate('creator', 'name email')
            .sort('-createdAt');
        res.json(templates);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @desc    Create a new template
// @route   POST /api/templates
// @access  Private (Creator only)
router.post('/', protect, async (req, res) => {
    try {
        const board = await Board.findById(req.body.board);
        if (!board) return res.status(404).json({ message: 'Board not found' });

        const member = board.members.find(m => m.user.toString() === req.user._id.toString());
        if (!member || member.role !== 'admin') {
            return res.status(403).json({ message: 'Only board creator can create templates' });
        }

        const template = await TaskTemplate.create({
            ...req.body,
            creator: req.user._id
        });

        res.status(201).json(template);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @desc    Update a template
// @route   PUT /api/templates/:id
// @access  Private (Creator only)
router.put('/:id', protect, async (req, res) => {
    try {
        const template = await TaskTemplate.findById(req.params.id);
        if (!template) return res.status(404).json({ message: 'Template not found' });

        if (template.creator.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'Not authorized' });
        }

        Object.assign(template, req.body);
        await template.save();

        res.json(template);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @desc    Delete a template
// @route   DELETE /api/templates/:id
// @access  Private (Creator only)
router.delete('/:id', protect, async (req, res) => {
    try {
        const template = await TaskTemplate.findById(req.params.id);
        if (!template) return res.status(404).json({ message: 'Template not found' });

        if (template.creator.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'Not authorized' });
        }

        await template.deleteOne();
        res.json({ message: 'Template removed' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @desc    Apply template to create a new task
// @route   POST /api/templates/:id/apply
// @access  Private
router.post('/:id/apply', protect, async (req, res) => {
    try {
        const template = await TaskTemplate.findById(req.params.id);
        if (!template) return res.status(404).json({ message: 'Template not found' });

        const task = await Task.create({
            title: req.body.title || template.name,
            description: template.description,
            priority: template.priority,
            estimatedTime: template.estimatedTime,
            materials: template.materials,
            labels: template.labels,
            subtasks: template.subtasks.map(st => ({ title: st.title, completed: false })),
            status: req.body.status || 'todo',
            board: template.board,
            assignedTo: req.body.assignedTo || []
        });

        const io = req.app.get('socketio');
        io.to(template.board.toString()).emit('task_created', task);

        res.status(201).json(task);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
