const Notification = require('../models/Notification');
const {
    sendTaskAssignmentEmail,
    sendDeadlineReminderEmail,
    sendMentionEmail,
    sendTaskApprovedEmail,
    sendTaskRejectedEmail,
    sendCommentEmail
} = require('./emailService');

// Create a new notification
const createNotification = async (userId, type, message, link, taskId = null, boardId = null, relatedUserId = null) => {
    try {
        const notification = await Notification.create({
            user: userId,
            type,
            message,
            link,
            relatedTask: taskId,
            relatedBoard: boardId,
            relatedUser: relatedUserId,
            read: false
        });
        return notification;
    } catch (error) {
        console.error('Error creating notification:', error);
        return null;
    }
};

// Notify user about task assignment
const notifyTaskAssignment = async (user, task, board, io) => {
    const message = `You have been assigned to task "${task.title}"`;
    const link = `/board/${board._id}`;

    const notification = await createNotification(
        user._id,
        'task_assigned',
        message,
        link,
        task._id,
        board._id
    );

    if (io && notification) {
        io.to(user._id.toString()).emit('notification', notification);
    }

    if (user.notificationPreferences?.email?.taskAssigned !== false) {
        const taskLink = `${process.env.CLIENT_URL}/board/${board._id}`;
        await sendTaskAssignmentEmail(user.email, user.name, task.title, board.name, taskLink);
    }

    return notification;
};

// Notify user about deadline
const notifyDeadline = async (user, task, board, io) => {
    const message = `Deadline approaching for task "${task.title}"`;
    const link = `/board/${board._id}`;

    const notification = await createNotification(
        user._id,
        'deadline_reminder',
        message,
        link,
        task._id,
        board._id
    );

    if (io && notification) {
        io.to(user._id.toString()).emit('notification', notification);
    }

    if (user.notificationPreferences?.email?.deadlineReminder !== false) {
        const taskLink = `${process.env.CLIENT_URL}/board/${board._id}`;
        await sendDeadlineReminderEmail(user.email, user.name, task.title, task.deadline, taskLink);
    }

    return notification;
};

// Notify user about mention
const notifyMention = async (user, task, board, mentionedBy, context, io) => {
    const message = `${mentionedBy.name} mentioned you in "${task.title}"`;
    const link = `/board/${board._id}`;

    const notification = await createNotification(
        user._id,
        'mention',
        message,
        link,
        task._id,
        board._id,
        mentionedBy._id
    );

    if (io && notification) {
        io.to(user._id.toString()).emit('notification', notification);
    }

    if (user.notificationPreferences?.email?.comments !== false) {
        const taskLink = `${process.env.CLIENT_URL}/board/${board._id}`;
        await sendMentionEmail(user.email, user.name, mentionedBy.name, context, taskLink);
    }

    return notification;
};

// Notify user about task update
const notifyTaskUpdate = async (user, task, board, updatedBy, io) => {
    const message = `Task "${task.title}" was updated by ${updatedBy.name}`;
    const link = `/board/${board._id}`;

    const notification = await createNotification(
        user._id,
        'task_updated',
        message,
        link,
        task._id,
        board._id,
        updatedBy._id
    );

    if (io && notification) {
        io.to(user._id.toString()).emit('notification', notification);
    }

    return notification;
};

// Notify user about task approval
const notifyTaskApproval = async (user, task, board, approvedBy, io) => {
    const message = `Your task "${task.title}" has been approved by ${approvedBy.name}`;
    const link = `/board/${board._id}`;

    // Create in-app notification
    const notification = await createNotification(
        user._id,
        'task_updated', // Reusing task_updated type or could add 'task_approved' to enum if needed
        message,
        link,
        task._id,
        board._id,
        approvedBy._id
    );

    // Emit Socket.io event
    if (io && notification) {
        io.to(user._id.toString()).emit('notification', notification);
    }

    // Send email
    if (user.notificationPreferences?.email?.taskStatus !== false) {
        const taskLink = `${process.env.CLIENT_URL}/board/${board._id}`;
        await sendTaskApprovedEmail(user.email, user.name, task.title, board.name, taskLink);
    }

    return notification;
};

// Notify user about task rejection
const notifyTaskRejection = async (user, task, board, rejectedBy, reason, io) => {
    const message = `Your task "${task.title}" was returned by ${rejectedBy.name}`;
    const link = `/board/${board._id}`;

    // Create in-app notification
    const notification = await createNotification(
        user._id,
        'task_updated',
        message,
        link,
        task._id,
        board._id,
        rejectedBy._id
    );

    // Emit Socket.io event
    if (io && notification) {
        io.to(user._id.toString()).emit('notification', notification);
    }

    // Send email
    if (user.notificationPreferences?.email?.taskStatus !== false) {
        const taskLink = `${process.env.CLIENT_URL}/board/${board._id}`;
        await sendTaskRejectedEmail(user.email, user.name, task.title, board.name, reason, taskLink);
    }

    return notification;
};

// Notify users about new comment
const notifyComment = async (task, board, comment, commenter, io) => {
    // Notify assigned users (except commenter)
    if (task.assignedTo && task.assignedTo.length > 0) {
        for (const userId of task.assignedTo) {
            if (userId.toString() === commenter._id.toString()) continue;

            // We need to fetch the user to get email and prefs
            const User = require('../models/User');
            const user = await User.findById(userId);

            if (!user) continue;

            const message = `${commenter.name} commented on "${task.title}"`;
            const link = `/board/${board._id}`;

            const notification = await createNotification(
                user._id,
                'comment',
                message,
                link,
                task._id,
                board._id,
                commenter._id
            );

            if (io && notification) {
                io.to(user._id.toString()).emit('notification', notification);
            }

            if (user.notificationPreferences?.email?.comments !== false) {
                const taskLink = `${process.env.CLIENT_URL}/board/${board._id}`;
                await sendCommentEmail(user.email, user.name, commenter.name, task.title, comment.text, taskLink);
            }
        }
    }
};

module.exports = {
    createNotification,
    notifyTaskAssignment,
    notifyDeadline,
    notifyMention,
    notifyTaskUpdate,
    notifyTaskApproval,
    notifyTaskRejection,
    notifyComment
};
