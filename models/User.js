const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const userSchema = new Schema({
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    email:    { type: String, required: true, unique: true },
    picture:  { type: String, default: '/img/Profile Pictures/user-pfp-7.png' },

    level: { type: Number, default: 0 },
    xp:    { type: Number, default: 0 },
    subjects: { type: Number, default: 0 },

    bonusXP: { type: Number, default: 0 },

    subjectLevel: {
        programming: { type: Number, default: 0 },
        math:        { type: Number, default: 0 },
        science:     { type: Number, default: 0 },
        business:    { type: Number, default: 0 }
    },

    achievements: { type: [String], default: [] }
});

userSchema.pre('save', async function() {

    const levels = Object.values(this.subjectLevel).filter(val => typeof val === 'number');

    this.level = levels.reduce((sum, val) => sum + val, 0);

    this.subjects = levels.filter(val => val > 0).length;

    this.xp = ((this.level * 5) || 0) + (this.bonusXP || 0);

    const rules = [
        { name: "Novice Learner",     condition: this.level >= 1 },
        { name: "Apprentice",         condition: this.level >= 5 },
        { name: "High Scholar",       condition: this.level >= 10 },
        { name: "Grandmaster",        condition: this.level >= 20 },
        { name: "First Steps",        condition: this.xp >= 25 },
        { name: "Determined",         condition: this.xp >= 100 },
        { name: "Quiz Hunter",        condition: this.xp >= 500 },
        { name: "Legendary",          condition: this.xp >= 1000 }
    ];

    rules.forEach(rule => {
        
        if (rule.condition && !this.achievements.includes(rule.name)) {
            this.achievements.push(rule.name);
        }
    });
});

module.exports = mongoose.model('User', userSchema);