// A round button in the bottom-right corner: ↓ jumps to the bottom of the page, and once you're at the bottom it turns into ↑ to jump back to the top.
document.addEventListener('DOMContentLoaded', () => {
    const btn = document.createElement('button');
    btn.className = 'scroll-btn';
    document.body.appendChild(btn);

    const AT_BOTTOM_MARGIN = 40;   // px; counts as "at the bottom" a little before the very end
    let atBottom = false;

    function update() {
        const pageHeight = document.documentElement.scrollHeight;
        const scrollable = pageHeight > window.innerHeight + AT_BOTTOM_MARGIN;

        // Pages that fit on one screen don't need the button.
        btn.hidden = !scrollable;
        if (!scrollable) return;

        atBottom = window.scrollY + window.innerHeight >= pageHeight - AT_BOTTOM_MARGIN;
        btn.textContent = atBottom ? '↑' : '↓';
        btn.setAttribute('aria-label', atBottom ? 'Scroll to top' : 'Scroll to bottom');
        btn.title = btn.getAttribute('aria-label');
    }

    btn.addEventListener('click', () => {
        window.scrollTo({ top: atBottom ? 0 : document.documentElement.scrollHeight, behavior: 'smooth' });
    });

    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    // Some pages fill in content after loading (books, levels), which changes the page height.
    new ResizeObserver(update).observe(document.body);
    update();
});
