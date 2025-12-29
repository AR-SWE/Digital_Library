async function loadNavbarPfp() {
    const pfpElement = document.getElementById('nav-pfp');
    if (!pfpElement) return;

    try {
        const res = await fetch('/auth/picture');
        if (res.ok) {
            const data = await res.json();
            if (data.picture) {
                pfpElement.src = data.picture;
            }
        }
    } catch (err) {
        console.error(err);
    }
}
loadNavbarPfp();