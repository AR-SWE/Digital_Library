document.addEventListener('DOMContentLoaded', () => {
    const btn = document.createElement('button');
    btn.className = 'scroll-btn';
    document.body.appendChild(btn);

    const AT_BOTTOM_MARGIN = 40;
    const GAP_ABOVE_FOOTER = 12;
    let atBottom = false;

    function update() {
        const pageHeight = document.documentElement.scrollHeight;
        const scrollable = pageHeight > window.innerHeight + AT_BOTTOM_MARGIN;

        btn.hidden = !scrollable;
        if (!scrollable) return;

        const footer = document.querySelector('footer');
        const footerVisible = footer ? Math.max(0, window.innerHeight - footer.getBoundingClientRect().top) : 0;
        btn.style.bottom = footerVisible > 0 ? `${footerVisible + GAP_ABOVE_FOOTER}px` : '';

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
    new ResizeObserver(update).observe(document.body);
    update();
});
