document.addEventListener("DOMContentLoaded", () => {
    fetchUserData();
    bindProfileEvents();
});

// Events are attached here instead of onclick="" attributes, so the Content-Security-Policy can block all inline script.
const FORM_HANDLERS = {
    'content-username': () => saveUsername(),
    'content-password': () => savePassword(),
    'content-email': () => saveEmail(),
    'content-reset': () => handleResetProgress(),
    'content-login': () => handleLogin(),
    'content-register': () => handleRegister(),
    'content-delete': () => deleteAccount()
};

function bindProfileEvents() {
    document.addEventListener('click', event => {
        const opener = event.target.closest('[data-open]');
        if (opener) return openSettings(opener.dataset.open);
        if (event.target.closest('[data-close]')) return closePopup();

        const avatar = event.target.closest('.pfp-option');
        if (avatar) selectAvatar(avatar);
    });

    Object.entries(FORM_HANDLERS).forEach(([formId, handler]) => {
        document.getElementById(formId).addEventListener('submit', event => {
            event.preventDefault();
            handler();
        });
    });

    document.getElementById('save-avatar-btn').addEventListener('click', saveAvatar);
    document.getElementById('confirm-logout-btn').addEventListener('click', handleLogout);
}

async function fetchUserData() {
    try {
        const response = await fetch('/profile/data');
        
        if (!response.ok) {
            throw new Error("Could not fetch user data");
        }

        const user = await response.json();

        document.getElementById('user-name').textContent = user.username;
        document.getElementById('user-level').textContent = user.level;
        document.getElementById('user-xp').textContent = user.xp;
        document.getElementById('user-subjects').textContent = user.subjects;

        if (user.picture) {
            document.querySelectorAll('.pfp-placeholder').forEach(img => {
                img.src = user.picture;
            });
        }

    } catch (error) {
        console.error(error);
    }
}

const MIN_PASSWORD_LENGTH = 15;  // same rule as the server (config/validation.js)
const MAX_PASSWORD_LENGTH = 64;

function passwordLengthError(password) {
    if (password.length < MIN_PASSWORD_LENGTH || password.length > MAX_PASSWORD_LENGTH) {
        return `Password must be ${MIN_PASSWORD_LENGTH} to ${MAX_PASSWORD_LENGTH} characters.`;
    }
    return null;
}

let popupOpener = null;

function isPopupOpen() {
    return document.getElementById('universal-popup').style.display === 'block';
}

function openSettings(sectionId) {
    if (!isPopupOpen()) popupOpener = document.activeElement;

    document.getElementById('popup-overlay').style.display = 'block';
    document.getElementById('universal-popup').style.display = 'block';

    const allSections = document.querySelectorAll('.popup-content');
    allSections.forEach(div => div.style.display = 'none');

    const section = document.getElementById(sectionId);
    section.style.display = 'flex';

    const heading = section.querySelector('h3');
    if (heading) {
        heading.id ||= `${sectionId}-title`;
        document.getElementById('universal-popup').setAttribute('aria-labelledby', heading.id);
    }

    const firstInput = section.querySelector('input');
    if (firstInput && window.matchMedia('(pointer: fine)').matches) firstInput.focus();
}

function popupFocusables() {
    const popup = document.getElementById('universal-popup');
    return [...popup.querySelectorAll('button, input, a[href]')]
        .filter(el => !el.disabled && el.offsetParent !== null);
}

document.addEventListener('keydown', event => {
    if (!isPopupOpen()) return;

    if (event.key === 'Escape') {
        closePopup();
        return;
    }

    if (event.key === 'Tab') {
        const focusables = popupFocusables();
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const inside = focusables.includes(document.activeElement);

        if (event.shiftKey && (document.activeElement === first || !inside)) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && (document.activeElement === last || !inside)) {
            event.preventDefault();
            first.focus();
        }
    }
});

function closePopup() {
    document.getElementById('popup-overlay').style.display = 'none';
    document.getElementById('universal-popup').style.display = 'none';

    if (document.getElementById('universal-popup').contains(document.activeElement)) document.activeElement.blur();
    if (popupOpener && document.contains(popupOpener)) popupOpener.focus();
    popupOpener = null;

    document.querySelectorAll('input').forEach(input => input.value = "");
    updatePasswordHints();

    const allMessages = document.querySelectorAll('.popup-msg');
    
    allMessages.forEach(msg => {
        msg.style.display = 'none'; 
        msg.textContent = '';
    });

    const avatarMsg = document.getElementById('avatar-msg');
    if (avatarMsg) {
        avatarMsg.style.visibility = 'hidden';
        avatarMsg.style.color = 'red';
    }
}

function showLengthHint(input, hint) {
    const length = input.value.length;
    const ok = length >= MIN_PASSWORD_LENGTH && length <= MAX_PASSWORD_LENGTH;
    const rule = `${MIN_PASSWORD_LENGTH} to ${MAX_PASSWORD_LENGTH} characters`;
    hint.textContent = ok ? `✓ ${rule}` : length > 0 ? `${rule} (${length} so far)` : rule;
    hint.classList.toggle('ok', ok);
}

function updatePasswordHints() {
    showLengthHint(document.getElementById('reg-pass'), document.getElementById('reg-pass-hint'));
    showLengthHint(document.getElementById('new-pass-input'), document.getElementById('new-pass-hint'));

    const newPass = document.getElementById('new-pass-input').value;
    const confirmPass = document.getElementById('confirm-pass-input').value;
    const confirmHint = document.getElementById('confirm-pass-hint');
    const match = newPass === confirmPass;
    confirmHint.textContent = !confirmPass ? '' : match ? '✓ Passwords match' : "Passwords don't match";
    confirmHint.classList.toggle('ok', Boolean(confirmPass) && match);
    confirmHint.classList.toggle('bad', Boolean(confirmPass) && !match);
}

['reg-pass', 'new-pass-input', 'confirm-pass-input'].forEach(id => {
    document.getElementById(id).addEventListener('input', updatePasswordHints);
});

async function sendUpdateToServer(type, value) {
    try {
        const response = await fetch('/profile/update', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ type, value })
        });

        return await response.json(); 

    } catch (error) {
        return { success: false, error: "Connection failed" };
    }
}

async function saveUsername() {
    const msg = document.getElementById("username-msg"); 
    const input = document.getElementById('new-username-input');
    const currentNameElement = document.getElementById('user-name');
    
    const newName = input.value.trim();
    const currentName = currentNameElement.textContent.trim();

    msg.style.display = 'none';
    msg.style.color = 'red';

    if (!newName) {
        msg.textContent = "Please enter a name";
        msg.style.display = 'block';
        return;
    }

    if (newName === currentName) {
        msg.textContent = "That is already your username!";
        msg.style.display = 'block';
        return;
    }

    const data = await sendUpdateToServer('username', newName);
    
    if (data.success) {
        currentNameElement.textContent = newName;
        
        msg.style.color = "green";
        msg.textContent = "Username updated!";
        msg.style.display = 'block';        

        setTimeout(closePopup, 1500);
    } else {
        msg.textContent = data.error;
        msg.style.display = 'block';
    }
}

async function savePassword() {
    const msg = document.getElementById('password-msg');
    const currentPass = document.getElementById('current-pass-input').value;
    const newPass = document.getElementById('new-pass-input').value;
    const confirmPass = document.getElementById('confirm-pass-input').value;

    msg.style.display = 'none';
    msg.style.color = 'red';

    if (!currentPass || !newPass) {
        msg.textContent = "Please fill in all fields";
        msg.style.display = 'block';
        return;
    }
    const lengthError = passwordLengthError(newPass);
    if (lengthError) {
        msg.textContent = lengthError;
        msg.style.display = 'block';
        return;
    }
    if (newPass !== confirmPass) {
        msg.textContent = "New passwords do not match";
        msg.style.display = 'block';
        return;
    }

    const data = await sendUpdateToServer('password', {
        currentPass: currentPass,
        newPass: newPass
    });
    
    if (data.success) {
        document.getElementById('current-pass-input').value = "";
        document.getElementById('new-pass-input').value = "";
        document.getElementById('confirm-pass-input').value = "";
        
        msg.style.color = "green";
        msg.textContent = "Password updated!";
        msg.style.display = 'block';

        setTimeout(closePopup, 1500);
    } else {
        msg.textContent = data.error;
        msg.style.display = 'block';
    }
}

async function saveEmail() {
    const msg = document.getElementById('email-msg');
    const currentEmail = document.getElementById('current-email-input').value.trim();
    const newEmail = document.getElementById('new-email-input').value.trim();

    msg.style.display = 'none';
    msg.style.color = 'red';

    if (!currentEmail || !newEmail) {
        msg.textContent = "Please fill in all fields";
        msg.style.display = 'block';
        return;
    }
    if (!newEmail.includes('@') || !newEmail.includes('.')) {
        msg.textContent = "Please enter a valid email";
        msg.style.display = 'block';
        return;
    }

    const data = await sendUpdateToServer('email', {
        currentEmail: currentEmail,
        newEmail: newEmail
    });
    
    if (data.success) {
        document.getElementById('current-email-input').value = "";
        document.getElementById('new-email-input').value = "";

        msg.style.color = "green";
        msg.textContent = "Email updated!";
        msg.style.display = 'block';

        setTimeout(closePopup, 1500);
    } else {
        msg.textContent = data.error;
        msg.style.display = 'block';
    }
}

function selectAvatar(option) {
    document.querySelectorAll('.pfp-option').forEach(btn => {
        btn.classList.remove('selected-image');
        btn.setAttribute('aria-pressed', 'false');
    });
    option.classList.add('selected-image');
    option.setAttribute('aria-pressed', 'true');

    const saveBtn = document.getElementById('save-avatar-btn');
    if (saveBtn) {
        saveBtn.dataset.src = option.querySelector('img').src;
    }
    
    const errorMsg = document.getElementById("avatar-msg");
    if(errorMsg) errorMsg.style.visibility = 'hidden';
}

async function saveAvatar() {
    const saveBtn = document.getElementById('save-avatar-btn');
    const selectedSrc = saveBtn ? saveBtn.dataset.src : null;
    const msg = document.getElementById("avatar-msg");
    
    if (!selectedSrc) {
        if (msg) {
            msg.textContent = "You must pick an avatar first";
            msg.style.visibility = 'visible';
            msg.style.color = "red";
        }
        return;
    }

    const relativePath = new URL(selectedSrc).pathname;
    const data = await sendUpdateToServer('picture', relativePath);

    if (data.success) {
        document.querySelectorAll('.pfp-placeholder').forEach(img => {
            img.src = relativePath;
        });
        
        msg.textContent = "Profile Picture updated!";
        msg.style.color = "green";
        msg.style.visibility = 'visible'; 
        
        setTimeout(closePopup, 1500);
    } else {
        if (msg) {
            msg.textContent = data.error;
            msg.style.visibility = 'visible';
        }
    }
}

async function handleResetProgress() {
    const passwordInput = document.getElementById('resetPassword');
    const msg = document.getElementById('reset-msg');
    const password = passwordInput.value;

    msg.style.display = 'none';
    msg.style.color = 'red';

    if (!password) {
        msg.textContent = "Please enter your password.";
        msg.style.display = "block";
        return;
    }

    try {
        const response = await fetch('/profile/reset-progress', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password })
        });

        const data = await response.json();

        if (response.ok) {
            msg.textContent = "Reset successful! Reloading...";
            msg.style.color = "green";
            msg.style.display = "block";
            
            setTimeout(() => {
                window.location.reload();
            }, 1000);
        } else {
            msg.textContent = data.message || "Incorrect password.";
            msg.style.display = "block";
        }

    } catch (err) {
        console.error(err);
        msg.textContent = "Server connection failed.";
        msg.style.display = "block";
    }
}

function setOptionEnabled(link, enabled) {
    if (!link) return;
    link.disabled = !enabled;

    let hint = link.querySelector('.option-hint');
    if (!enabled && !hint) {
        hint = document.createElement('span');
        hint.className = 'option-hint';
        hint.textContent = 'Register to use this';
        link.appendChild(hint);
    } else if (enabled && hint) {
        hint.remove();
    }
}

async function updateAuthUI() {
    try {
        const loginLink = document.getElementById('login-option');
        const logoutLink = document.getElementById('logout-option');
        const deleteAccount = document.getElementById('delete-account-option');

        const res = await fetch('/auth/status');
        const data = await res.json();

        const isFullUser = data.isLoggedIn && !data.isGuest;

        setOptionEnabled(document.getElementById('update-email-option'), isFullUser);
        setOptionEnabled(document.getElementById('change-password-option'), isFullUser);
        setOptionEnabled(document.getElementById('reset-option'), isFullUser);

        const registerLink = document.getElementById('register-option');
        if (registerLink) registerLink.style.display = isFullUser ? 'none' : 'block';
        if (loginLink) loginLink.style.display = isFullUser ? 'none' : 'block';

        if (!isFullUser && window.location.hash === '#register') openSettings('content-register');
        if (logoutLink) logoutLink.style.display = isFullUser ? 'block' : 'none';
        if (deleteAccount) deleteAccount.style.display = isFullUser ? 'block' : 'none';
    } catch (err) {
        console.error("Failed to check auth status", err);
    }
}

updateAuthUI();

async function handleLogin() {
    const input = document.getElementById('login-input').value;
    const password = document.getElementById('login-pass').value;
    const msg = document.getElementById('login-msg');

    msg.style.display = 'none';

    if (!input || !password) {
        msg.innerText = "Please fill in all fields.";
        msg.style.display = 'block';
        return;
    }

    try {
        const res = await fetch('/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ identifier: input, password }) 
        });
        
        const data = await res.json();
        
        if (res.ok) {
            window.location.reload(); 
        } else {
            msg.innerText = data.message || "Login failed";
            msg.style.display = 'block';
        }
    } catch (err) {
        console.error(err);
        msg.innerText = "Server connection failed.";
        msg.style.display = 'block';
    }
}

async function handleRegister() {
    const username = document.getElementById('reg-user').value;
    const email = document.getElementById('reg-email').value;
    const password = document.getElementById('reg-pass').value;
    const msg = document.getElementById('register-msg');

    msg.style.display = 'none';

    if (!username || !email || !password) {
        msg.textContent = "All fields are required.";
        msg.style.display = 'block';
        return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        msg.textContent = "Please enter a valid email address.";
        msg.style.display = 'block';
        return;
    }
    const lengthError = passwordLengthError(password);
    if (lengthError) {
        msg.textContent = lengthError;
        msg.style.display = 'block';
        return;
    }

    try {
        const res = await fetch('/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, email, password })
        });

        const data = await res.json();

        if (res.ok) {
            msg.style.color = 'green';
            msg.textContent = 'Account created! Logging you in...';
            msg.style.display = 'block';
            window.location.reload(); 
        } else {
            msg.textContent = data.message || "Registration failed";
            msg.style.display = 'block';
        }
    } catch (err) {
        console.error(err);
        msg.textContent = "Server connection failed.";
        msg.style.display = 'block';
    }
}

async function handleLogout() {
    const msg = document.getElementById("logout-msg");

    try {
        const res = await fetch('/auth/logout', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: '{}'
        });

        if (!res.ok) throw new Error(`status ${res.status}`);
        window.location.reload();
    } catch (err) {
        console.error("Logout failed", err);

        msg.textContent = "Logout failed. Please try again.";
        msg.style.display = 'block';
    }
}

async function deleteAccount() {
    const passwordInput = document.getElementById('delete-password');
    const msg = document.getElementById('delete-account-msg');
    const password = passwordInput.value;

    msg.style.display = 'none';
    msg.textContent = '';

    if (!password) {
        msg.textContent = "Please enter your password.";
        msg.style.display = 'block';
        return;
    }

    try {
        const res = await fetch('/auth/delete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password })
        });

        const data = await res.json();

        if (res.ok) {
            window.location.href = '/profile'; 
        } else {
            msg.textContent = data.message; 
            msg.style.display = 'block';
        }
    } catch (err) {
        console.error(err);
        msg.textContent = "An error occurred. Try again.";
        msg.style.display = 'block';
    }
}