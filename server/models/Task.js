const mongoose = require('mongoose');

const taskSchema = mongoose.Schema({
    title: {
        type: String,
        required: true
    },
    description: {
        type: String
    },
    deadline: {
        type: Date
    },
    priority: {
        type: String,
        enum: ['High', 'Balanced', 'Low'],
        default: 'Balanced'
    },
    status: {
        type: String,
        required: true // Matches a column ID or Title
    },
    board: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Board',
        required: true
    },
    assignedTo: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    attachments: [{
        originalName: String,
        path: String,
        mimeType: String
    }],
    order: {
        type: Number,
        default: 0
    },
    completedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    completedAt: {
        type: Date
    },
    // Time Tracking
    timeEntries: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        startTime: Date,
        endTime: Date,
        duration: Number, // in minutes
        description: String,
        createdAt: {
            type: Date,
            default: Date.now
        }
    }],
    estimatedTime: {
        type: Number, // in minutes
        default: 0
    },
    // Materials & Resources (Creator only)
    materials: [{
        type: {
            type: String,
            enum: ['link', 'document', 'requirement', 'note'],
            default: 'link'
        },
        title: String,
        url: String,
        description: String,
        createdAt: {
            type: Date,
            default: Date.now
        }
    }],
    // Labels/Tags
    labels: [{
        name: String,
        color: String
    }],
    // Subtasks for progress tracking
    subtasks: [{
        title: String,
        completed: {
            type: Boolean,
            default: false
        },
        assignedTo: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        createdAt: {
            type: Date,
            default: Date.now
        }
    }],
    // Worker Feedback
    feedback: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        type: {
            type: String,
            enum: ['question', 'blocker', 'note'],
            default: 'note'
        },
        message: String,
        resolved: {
            type: Boolean,
            default: false
        },
        response: String,
        createdAt: {
            type: Date,
            default: Date.now
        }
    }],
    // Activity Log
    activityLog: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        action: String,
        details: String,
        timestamp: {
            type: Date,
            default: Date.now
        }
    }],
    // Progress Tracking (Worker Updates)
    progressUpdates: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        percentage: {
            type: Number,
            min: 0,
            max: 100,
            default: 0
        },
        note: String,
        status: {
            type: String,
            enum: ['on-track', 'blocked', 'delayed'],
            default: 'on-track'
        },
        attachments: [String],
        timestamp: {
            type: Date,
            default: Date.now
        }
    }],
    // Completion Approval
    awaitingApproval: {
        type: Boolean,
        default: false
    },
    rejectionReason: String,
    // Task Dependencies
    dependencies: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Task'
    }],
    startDate: {
        type: Date
    }
}, {
    timestamps: true
});

const Task = mongoose.model('Task', taskSchema);

module.exports = Task;
