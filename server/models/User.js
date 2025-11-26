const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    email: {
        type: String,
        required: true,
        unique: true
    },
    password: {
        type: String,
        required: true
    },
    avatar: {
        type: String,
        default: ''
    },
    notificationPreferences: {
        email: {
            taskAssigned: { type: Boolean, default: true },
            deadlineReminder: { type: Boolean, default: true },
            mention: { type: Boolean, default: true },
            taskUpdated: { type: Boolean, default: false }
        },
        inApp: {
            taskAssigned: { type: Boolean, default: true },
            deadlineReminder: { type: Boolean, default: true },
            mention: { type: Boolean, default: true },
            taskUpdated: { type: Boolean, default: true }
        }
    }
}, {
    timestamps: true
});

userSchema.methods.matchPassword = async function (enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
};

userSchema.pre('save', async function (next) {
    if (!this.isModified('password')) {
        next();
    }
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
});

const User = mongoose.model('User', userSchema);

module.exports = User;
