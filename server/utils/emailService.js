const nodemailer = require('nodemailer');

// Create transporter
const createTransporter = () => {
    // Check if email is configured
    if (!process.env.EMAIL_HOST || !process.env.EMAIL_USER) {
        console.warn('Email service not configured. Emails will not be sent.');
        return null;
    }

    return nodemailer.createTransporter({
        host: process.env.EMAIL_HOST,
        port: process.env.EMAIL_PORT || 587,
        secure: process.env.EMAIL_PORT == 465, // true for 465, false for other ports
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
        }
    });
};

// Send task assignment email
const sendTaskAssignmentEmail = async (userEmail, userName, taskTitle, boardName, taskLink) => {
    const transporter = createTransporter();
    if (!transporter) return;

    const mailOptions = {
        from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
        to: userEmail,
        subject: `New Task Assigned: ${taskTitle}`,
        html: `
            <h2>You've been assigned a new task!</h2>
            <p>Hi ${userName},</p>
            <p>You have been assigned to the task <strong>${taskTitle}</strong> in the board <strong>${boardName}</strong>.</p>
            <p><a href="${taskLink}" style="background-color: #4F46E5; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">View Task</a></p>
            <p>Best regards,<br>Gravity Team</p>
        `
    };

    try {
        await transporter.sendMail(mailOptions);
        console.log(`Task assignment email sent to ${userEmail}`);
    } catch (error) {
        console.error('Error sending task assignment email:', error);
    }
};

// Send deadline reminder email
const sendDeadlineReminderEmail = async (userEmail, userName, taskTitle, deadline, taskLink) => {
    const transporter = createTransporter();
    if (!transporter) return;

    const deadlineDate = new Date(deadline).toLocaleDateString();

    const mailOptions = {
        from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
        to: userEmail,
        subject: `Deadline Reminder: ${taskTitle}`,
        html: `
            <h2>Task Deadline Approaching!</h2>
            <p>Hi ${userName},</p>
            <p>This is a reminder that the task <strong>${taskTitle}</strong> is due on <strong>${deadlineDate}</strong>.</p>
            <p><a href="${taskLink}" style="background-color: #4F46E5; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">View Task</a></p>
            <p>Best regards,<br>Gravity Team</p>
        `
    };

    try {
        await transporter.sendMail(mailOptions);
        console.log(`Deadline reminder email sent to ${userEmail}`);
    } catch (error) {
        console.error('Error sending deadline reminder email:', error);
    }
};

// Send mention email
const sendMentionEmail = async (userEmail, userName, mentionedBy, context, link) => {
    const transporter = createTransporter();
    if (!transporter) return;

    const mailOptions = {
        from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
        to: userEmail,
        subject: `${mentionedBy} mentioned you`,
        html: `
            <h2>You were mentioned!</h2>
            <p>Hi ${userName},</p>
            <p><strong>${mentionedBy}</strong> mentioned you in a comment:</p>
            <blockquote style="border-left: 3px solid #4F46E5; padding-left: 15px; color: #666;">${context}</blockquote>
            <p><a href="${link}" style="background-color: #4F46E5; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">View Comment</a></p>
            <p>Best regards,<br>Gravity Team</p>
        `
    };

    try {
        await transporter.sendMail(mailOptions);
        console.log(`Mention email sent to ${userEmail}`);
    } catch (error) {
        console.error('Error sending mention email:', error);
    }
};

// Send task approval email
const sendTaskApprovedEmail = async (userEmail, userName, taskTitle, boardName, taskLink) => {
    const transporter = createTransporter();
    if (!transporter) return;

    const mailOptions = {
        from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
        to: userEmail,
        subject: `Task Approved: ${taskTitle}`,
        html: `
            <h2>Task Approved! 🎉</h2>
            <p>Hi ${userName},</p>
            <p>Your work on <strong>${taskTitle}</strong> in <strong>${boardName}</strong> has been approved.</p>
            <p>Great job!</p>
            <p><a href="${taskLink}" style="background-color: #10B981; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">View Task</a></p>
            <p>Best regards,<br>Gravity Team</p>
        `
    };

    try {
        await transporter.sendMail(mailOptions);
        console.log(`Task approval email sent to ${userEmail}`);
    } catch (error) {
        console.error('Error sending task approval email:', error);
    }
};

// Send task rejection email
const sendTaskRejectedEmail = async (userEmail, userName, taskTitle, boardName, reason, taskLink) => {
    const transporter = createTransporter();
    if (!transporter) return;

    const mailOptions = {
        from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
        to: userEmail,
        subject: `Task Returned: ${taskTitle}`,
        html: `
            <h2>Task Returned for Revision</h2>
            <p>Hi ${userName},</p>
            <p>Your completion request for <strong>${taskTitle}</strong> in <strong>${boardName}</strong> was rejected.</p>
            <p><strong>Reason:</strong></p>
            <blockquote style="border-left: 3px solid #EF4444; padding-left: 15px; color: #666;">${reason}</blockquote>
            <p>Please address the feedback and request completion again.</p>
            <p><a href="${taskLink}" style="background-color: #EF4444; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">View Task</a></p>
            <p>Best regards,<br>Gravity Team</p>
        `
    };

    try {
        await transporter.sendMail(mailOptions);
        console.log(`Task rejection email sent to ${userEmail}`);
    } catch (error) {
        console.error('Error sending task rejection email:', error);
    }
};

// Send comment email
const sendCommentEmail = async (userEmail, userName, commenterName, taskTitle, commentText, taskLink) => {
    const transporter = createTransporter();
    if (!transporter) return;

    const mailOptions = {
        from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
        to: userEmail,
        subject: `New Comment on ${taskTitle}`,
        html: `
            <h2>New Comment</h2>
            <p>Hi ${userName},</p>
            <p><strong>${commenterName}</strong> commented on <strong>${taskTitle}</strong>:</p>
            <blockquote style="border-left: 3px solid #4F46E5; padding-left: 15px; color: #666;">${commentText}</blockquote>
            <p><a href="${taskLink}" style="background-color: #4F46E5; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">View Comment</a></p>
            <p>Best regards,<br>Gravity Team</p>
        `
    };

    try {
        await transporter.sendMail(mailOptions);
        console.log(`Comment email sent to ${userEmail}`);
    } catch (error) {
        console.error('Error sending comment email:', error);
    }
};

module.exports = {
    sendTaskAssignmentEmail,
    sendDeadlineReminderEmail,
    sendMentionEmail,
    sendTaskApprovedEmail,
    sendTaskRejectedEmail,
    sendCommentEmail
};
