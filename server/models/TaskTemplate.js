const mongoose = require('mongoose');

const taskTemplateSchema = mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    description: {
        type: String
    },
    priority: {
        type: String,
        enum: ['High', 'Balanced', 'Low'],
        default: 'Balanced'
    },
    estimatedTime: {
        type: Number, // in minutes
        default: 0
    },
    materials: [{
        type: {
            type: String,
            enum: ['link', 'document', 'requirement', 'note'],
            default: 'link'
        },
        title: String,
        url: String,
        description: String
    }],
    labels: [{
        name: String,
        color: String
    }],
    subtasks: [{
        title: String
    }],
    board: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Board',
        required: true
    },
    creator: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    }
}, {
    timestamps: true
});

const TaskTemplate = mongoose.model('TaskTemplate', taskTemplateSchema);

module.exports = TaskTemplate;
