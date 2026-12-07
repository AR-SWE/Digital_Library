const bcrypt = require('bcrypt');
const crypto = require('crypto');
const logger = require('./logger');

// OWASP Password Storage: bcrypt with a work factor of at least 10. 12 costs roughly a quarter second per hash.
const BCRYPT_ROUNDS = 12;

// Compared against when the account doesn't exist, so "no such user" takes as long as "wrong password"
// and response times can't be used to find out which accounts exist.
const DUMMY_HASH = bcrypt.hashSync(crypto.randomBytes(16).toString('hex'), BCRYPT_ROUNDS);

const hashPassword = (plain) => bcrypt.hash(plain, BCRYPT_ROUNDS);

const hasUsablePassword = (user) =>
    Boolean(user) && !user.isGuest && typeof user.password === 'string' && user.password.startsWith('$2');

// Always runs exactly one bcrypt comparison, whatever the account state.
const verifyPassword = async (user, plain) => {
    const usable = hasUsablePassword(user);
    const match = await bcrypt.compare(plain, usable ? user.password : DUMMY_HASH);
    return usable && match;
};

// Checks the Have I Been Pwned list with k-anonymity: only the first 5 characters of the password's
// SHA-1 hash leave the server, never the password. If the service is unreachable the check is skipped.
const isBreachedPassword = async (plain) => {
    const sha1 = crypto.createHash('sha1').update(plain).digest('hex').toUpperCase();
    const prefix = sha1.slice(0, 5);
    const suffix = sha1.slice(5);

    try {
        const res = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, {
            headers: { 'Add-Padding': 'true', 'User-Agent': 'digital-library-app' },
            signal: AbortSignal.timeout(3000)
        });
        if (!res.ok) throw new Error(`status ${res.status}`);

        const body = await res.text();
        return body.split('\n').some(line => {
            const [hashSuffix, count] = line.trim().split(':');
            return hashSuffix === suffix && Number(count) > 0;
        });
    } catch (err) {
        logger.warn('breach_check_unavailable', { error: err.message });
        return false;
    }
};

const BREACHED_PASSWORD_MESSAGE = "This password has appeared in a known data breach. Please choose a different one.";

module.exports = { hashPassword, verifyPassword, isBreachedPassword, BREACHED_PASSWORD_MESSAGE };
