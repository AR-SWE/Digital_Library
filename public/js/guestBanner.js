document.addEventListener('DOMContentLoaded', async () => {
    try {
        const res = await fetch('/auth/status');
        if (!res.ok) return;
        const data = await res.json();
        if (!data.isGuest) return;

        const banner = document.createElement('div');
        banner.className = 'guest-banner';
        banner.setAttribute('role', 'status');

        const text = document.createElement('p');
        text.textContent = `⏳ You're playing as a guest. Guest progress is deleted 24 hours after your first visit${timeLeftText(data.expireAt)}. Register to keep it.`;

        const registerBtn = document.createElement('a');
        registerBtn.className = 'guest-register-btn';
        registerBtn.textContent = 'Register';
        registerBtn.href = '/profile#register';
        if (typeof openSettings === 'function') {
            registerBtn.addEventListener('click', event => {
                event.preventDefault();
                openSettings('content-register');
            });
        }

        banner.append(text, registerBtn);
        document.querySelector('main').prepend(banner);
    } catch (err) {
        console.error('Guest banner failed:', err);
    }
});

function timeLeftText(expireAt) {
    if (!expireAt) return '';
    const hoursLeft = (new Date(expireAt) - Date.now()) / (60 * 60 * 1000);
    if (hoursLeft < 1) return ' (less than an hour left)';
    const hours = Math.round(hoursLeft);
    return ` (about ${hours} hour${hours === 1 ? '' : 's'} left)`;
}
