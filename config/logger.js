// Structured logging: one JSON object per line, so a log service can search and alert on events.
// JSON.stringify escapes newlines in user input, which stops fake log lines being injected.
// Never pass passwords, session IDs or tokens in `details`.

const write = (level, event, details = {}) => {
    const line = JSON.stringify({ time: new Date().toISOString(), level, event, ...details });
    if (level === 'error') console.error(line);
    else if (level === 'warn') console.warn(line);
    else console.log(line);
};

const errorDetails = (err) => err instanceof Error
    ? { error: err.message, stack: err.stack }
    : { error: String(err) };

module.exports = {
    info: (event, details) => write('info', event, details),
    warn: (event, details) => write('warn', event, details),
    error: (event, err, details = {}) => write('error', event, { ...details, ...errorDetails(err) })
};
