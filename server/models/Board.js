const mongoose = require('mongoose');

const boardSchema = mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    description: {
        type: String,
    },
    startDate: {
        type: Date
    },
    endDate: {
        type: Date
    },
    creator: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    members: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        role: {
            type: String,
            enum: ['admin', 'worker', 'viewer'],
            default: 'worker'
        }
    }],
    columns: [{
        id: String,
        title: String,
        order: Number
    }]
}, {
    timestamps: true
});

const Board = mongoose.model('Board', boardSchema);

module.exports = Board;
