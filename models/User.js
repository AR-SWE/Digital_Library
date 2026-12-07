const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const userSchema = new Schema({
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    email:    { type: String, required: true, unique: true },
    picture:  { type: String, default: '/img/Profile Pictures/user-pfp-7.webp' },

    level: { type: Number, default: 0 },
    xp: { type: Number, default: 0 },
    subjects: { type: Number, default: 0 },
    bonusXP: { type: Number, default: 0 },

    streak: { type: Number, default: 0 },
    lastStreakDate: { type: Date, default: null },

    subjectLevel: {
        programming:    { type: Number, default: 0 },
        math:   { type: Number, default: 0 },
        science:    { type: Number, default: 0 },
        business:   { type: Number, default: 0 }
    },

    achievements: { type: [String], default: [] },

    // AI quiz bonus XP earned on aiBonusDay (UTC date, "YYYY-MM-DD"), capped per day in aiController.
    aiBonusDay: { type: String, default: null },
    aiBonusToday: { type: Number, default: 0 },

    // Raised on every password change; sessions carrying an older number are logged out.
    sessionVersion: { type: Number, default: 0 },

    isGuest: { type: Boolean, default: false },
    expireAt: { type: Date, default: undefined } 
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

userSchema.methods.updateStreak = async function() {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()); 
    
    if (this.lastStreakDate) {
        const last = new Date(this.lastStreakDate);
        const lastDate = new Date(last.getFullYear(), last.getMonth(), last.getDate());
        const diffTime = Math.abs(today - lastDate);
        const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays === 0) return; 
        
        if (diffDays === 1) {
            this.streak += 1;
        } else {
            this.streak = 1;
        }
    } else {
        this.streak = 1;
    }

    this.lastStreakDate = now;
    await this.save();
};

userSchema.index({ expireAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('User', userSchema);