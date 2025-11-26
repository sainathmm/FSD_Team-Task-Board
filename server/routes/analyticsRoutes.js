const express = require('express');
const router = express.Router();
const Task = require('../models/Task');
const Board = require('../models/Board');
const { protect } = require('../middleware/authMiddleware');

// @desc    Get workspace analytics (aggregated)
// @route   GET /api/analytics/workspace
// @access  Private
router.get('/workspace', protect, async (req, res) => {
    try {
        // 1. Get all boards where user is a member
        const boards = await Board.find({ 'members.user': req.user._id });
        const boardIds = boards.map(b => b._id);

        // 2. Get all tasks for these boards
        const tasks = await Task.find({ board: { $in: boardIds } }).populate('assignedTo');

        // 3. Calculate Stats
        const totalTasks = tasks.length;
        const completedTasks = tasks.filter(t => t.status === 'done').length; // Assuming 'done' is the completed status ID
        const pendingTasks = totalTasks - completedTasks;
        const overdueTasks = tasks.filter(t => t.deadline && new Date(t.deadline) < new Date() && t.status !== 'done').length;

        // 4. Tasks by Priority
        const priorityMap = { High: 0, Balanced: 0, Low: 0 };
        tasks.forEach(t => {
            if (t.priority) priorityMap[t.priority] = (priorityMap[t.priority] || 0) + 1;
        });
        const tasksByPriority = Object.keys(priorityMap).map(key => ({ name: key, value: priorityMap[key] }));

        // 5. Board Progress
        const boardProgress = boards.map(board => {
            const boardTasks = tasks.filter(t => t.board.toString() === board._id.toString());
            const total = boardTasks.length;
            const completed = boardTasks.filter(t => t.status === 'done').length;
            return {
                name: board.name,
                progress: total === 0 ? 0 : Math.round((completed / total) * 100)
            };
        });

        // 6. Worker Productivity (Tasks Completed)
        const workerMap = {};
        tasks.forEach(t => {
            if (!t.assignedTo) return;
            t.assignedTo.forEach(user => {
                if (!user) return; // Skip if user was deleted or populate failed
                if (!workerMap[user._id]) {
                    workerMap[user._id] = { name: user.name, completed: 0, assigned: 0 };
                }
                workerMap[user._id].assigned++;
                if (t.status === 'done') {
                    workerMap[user._id].completed++;
                }
            });
        });
        const workerProductivity = Object.values(workerMap);

        // 7. Time-Based Analytics
        // On Time vs Late
        let onTime = 0;
        let late = 0;
        tasks.filter(t => t.status === 'done' && t.completedAt && t.deadline).forEach(t => {
            if (new Date(t.completedAt) <= new Date(t.deadline)) {
                onTime++;
            } else {
                late++;
            }
        });
        const onTimeVsLate = [
            { name: 'On Time', value: onTime },
            { name: 'Late', value: late }
        ];

        // Weekly Productivity (Last 4 weeks)
        const weeklyProductivity = [];
        const now = new Date();
        for (let i = 3; i >= 0; i--) {
            const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (i * 7) - 6);
            const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (i * 7));
            const count = tasks.filter(t =>
                t.status === 'done' &&
                t.completedAt &&
                new Date(t.completedAt) >= start &&
                new Date(t.completedAt) <= end
            ).length;
            weeklyProductivity.push({
                name: `Week ${4 - i}`,
                completed: count
            });
        }

        // Overdue per Board
        const overduePerBoard = boards.map(board => {
            const count = tasks.filter(t =>
                t.board &&
                t.board.toString() === board._id.toString() &&
                t.deadline &&
                new Date(t.deadline) < new Date() &&
                t.status !== 'done'
            ).length;
            return {
                name: board.name,
                overdue: count
            };
        });

        // Upcoming Deadlines (Next 7 days)
        const upcomingDeadlines = tasks.filter(t =>
            t.deadline &&
            new Date(t.deadline) > new Date() &&
            new Date(t.deadline) <= new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) &&
            t.status !== 'done'
        ).map(t => ({
            id: t._id,
            title: t.title,
            deadline: t.deadline,
            boardName: (t.board && boards.find(b => b._id.toString() === t.board.toString())?.name) || 'Unknown'
        })).sort((a, b) => new Date(a.deadline) - new Date(b.deadline));

        res.json({
            totalTasks,
            completedTasks,
            pendingTasks,
            overdueTasks,
            tasksByPriority,
            boardProgress,
            workerProductivity,
            onTimeVsLate,
            weeklyProductivity,
            overduePerBoard,
            upcomingDeadlines
        });

    } catch (error) {
        console.error('Analytics Error:', error);
        res.status(500).json({ message: error.message });
    }
});

// @desc    Get board analytics
// @route   GET /api/analytics/:boardId
// @access  Private (Creator only)
router.get('/:boardId', protect, async (req, res) => {
    try {
        const board = await Board.findById(req.params.boardId);
        if (!board) return res.status(404).json({ message: 'Board not found' });

        if (board.creator.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'Only board creator can view analytics' });
        }

        const tasks = await Task.find({ board: req.params.boardId });

        const totalTasks = tasks.length;
        const completedTasks = tasks.filter(t => t.status === 'done').length; // Assuming 'done' is the ID/status
        const pendingTasks = totalTasks - completedTasks;

        // User-wise completion
        const userPerformance = {};
        tasks.forEach(task => {
            task.assignedTo.forEach(userId => {
                if (!userPerformance[userId]) {
                    userPerformance[userId] = { total: 0, completed: 0 };
                }
                userPerformance[userId].total++;
                if (task.status === 'done') {
                    userPerformance[userId].completed++;
                }
            });
        });

        // Weekly Progress (mock logic or real if we had completion dates)
        // We only have `updatedAt`. We can check if `status` is done and `updatedAt` is in last 7 days.
        const oneWeekAgo = new Date();
        oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

        const weeklyProgress = tasks.filter(t => t.status === 'done' && new Date(t.updatedAt) > oneWeekAgo).length;

        res.json({
            totalTasks,
            completedTasks,
            pendingTasks,
            userPerformance,
            weeklyProgress
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
