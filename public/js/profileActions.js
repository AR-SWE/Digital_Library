document.addEventListener("DOMContentLoaded", () => {
    fetchUserData();
});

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

function openSettings(sectionId) {
    document.getElementById('popup-overlay').style.display = 'block';
    document.getElementById('universal-popup').style.display = 'block';

    const allSections = document.querySelectorAll('.popup-content');
    allSections.forEach(div => div.style.display = 'none');

    document.getElementById(sectionId).style.display = 'flex';
}

function closePopup() {
    document.getElementById('popup-overlay').style.display = 'none';
    document.getElementById('universal-popup').style.display = 'none';

    document.querySelectorAll('input').forEach(input => input.value = "");

    ['reset-msg', 'username-msg', 'email-msg', 'password-msg'].forEach(id => {
        const msgElement = document.getElementById(id);
        if (msgElement) {
            msgElement.style.display = 'none';
            msgElement.style.color = 'red';
        }
    });

    const avatarMsg = document.getElementById('avatar-msg');
    if (avatarMsg) {
        avatarMsg.style.visibility = 'hidden';
        avatarMsg.style.color = 'red';
    }
}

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

function selectAvatar(imgElement) {
    document.querySelectorAll('.pfp-option').forEach(img => {
        img.classList.remove('selected-image');
    });
    imgElement.classList.add('selected-image');

    const saveBtn = document.getElementById('save-avatar-btn');
    if (saveBtn) {
        saveBtn.dataset.src = imgElement.src;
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