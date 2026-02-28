/* === home.js — Landing Page Logic === */

// ---- Hero stats counter ----
document.querySelectorAll('.hero-stat-value[data-count]').forEach(el => {
    const target = +el.dataset.count;
    const suffix = el.dataset.suffix || '';
    let val = 0;
    const step = target / 100;
    const timer = setInterval(() => {
        val = Math.min(val + step, target);
        el.textContent = Math.floor(val).toLocaleString('en-IN') + suffix;
        if (val >= target) clearInterval(timer);
    }, 18);
});

// ---- Mock progress bar animation ----
const mockprogress = document.getElementById('mockprogress');
if (mockprogress) {
    let p = 68;
    setInterval(() => {
        p = p < 95 ? p + 0.3 : 68;
        mockprogress.style.width = p + '%';
    }, 200);
}

// ---- Smooth scroll for nav links ----
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            e.preventDefault();
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    });
});

// ---- Observe elements for scroll fade-in ----
const obs = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            entry.target.style.transform = 'translateY(0)';
            obs.unobserve(entry.target);
        }
    });
}, { threshold: 0.1 });

document.querySelectorAll('.observe-me').forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(24px)';
    el.style.transition = 'opacity .6s ease, transform .6s ease';
    obs.observe(el);
});
