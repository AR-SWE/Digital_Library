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
}

let selectedAvatarSrc = ""; 

function selectAvatar(imgElement) {
    document.querySelectorAll('.pfp-option').forEach(img => {
        img.classList.remove('selected-image');
    });

    imgElement.classList.add('selected-image');
    selectedAvatarSrc = imgElement.src;
}

function saveAvatar() {
    if (selectedAvatarSrc) {
        document.querySelectorAll('.pfp-placeholder').forEach(img => img.src = selectedAvatarSrc);
        closePopup();
    } else {
        document.getElementById("avatar-error").style.visibility = 'visible';       
    }
}