/* === MAIN JS — Shared Across All Pages === */

// --- Navbar Scroll Effect ---
const navbar = document.querySelector('.navbar');
if (navbar) {
  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 20);
  });
}

// --- Mobile Hamburger Menu ---
const hamburger = document.querySelector('.hamburger');
const navLinks = document.querySelector('.navbar-nav');
const navCta = document.querySelector('.navbar-cta');
if (hamburger) {
  hamburger.addEventListener('click', () => {
    navLinks?.classList.toggle('open');
    navCta?.classList.toggle('open');
  });
}

// --- Active Nav Link ---
const currentPage = window.location.pathname.split('/').pop() || 'index.html';
document.querySelectorAll('.nav-link[data-page]').forEach(link => {
  if (link.dataset.page === currentPage) link.classList.add('active');
});

// --- Role Buttons Navigation ---
document.querySelector('.btn-nav-role.resident')?.addEventListener('click', () => {
  window.location.href = 'resident.html';
});
document.querySelector('.btn-nav-role.vendor')?.addEventListener('click', () => {
  window.location.href = 'vendor.html';
});
document.querySelector('.btn-nav-role.admin')?.addEventListener('click', () => {
  window.location.href = 'admin.html';
});

// --- Counter Animation ---
function animateCounter(el, target, duration = 1800, suffix = '') {
  let start = 0;
  const step = target / (duration / 16);
  const update = () => {
    start = Math.min(start + step, target);
    el.textContent = Math.floor(start).toLocaleString() + suffix;
    if (start < target) requestAnimationFrame(update);
  };
  requestAnimationFrame(update);
}

function initCounters() {
  document.querySelectorAll('[data-count]').forEach(el => {
    const target = parseFloat(el.dataset.count);
    const suffix = el.dataset.suffix || '';
    animateCounter(el, target, 2000, suffix);
  });
}

// --- Intersection Observer for scroll animations ---
const observerOpts = { threshold: 0.15 };
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('animate-fade-up');
      entry.target.style.opacity = '1';
      // Trigger counters in this section
      if (entry.target.dataset.count) animateCounter(entry.target, +entry.target.dataset.count, 2000, entry.target.dataset.suffix || '');
      observer.unobserve(entry.target);
    }
  });
}, observerOpts);

document.querySelectorAll('.observe-me, [data-count]').forEach(el => {
  if (!el.dataset.count) el.style.opacity = '0';
  observer.observe(el);
});

// --- Toast Notification System ---
window.showToast = function(message, type = 'info', duration = 3500) {
  const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
  const container = document.getElementById('toast-container') || (() => {
    const c = document.createElement('div');
    c.id = 'toast-container';
    c.className = 'toast-container';
    document.body.appendChild(c);
    return c;
  })();

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `<span class="toast-icon">${icons[type]}</span><span class="toast-message">${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.animation = 'slideInRight 0.3s ease reverse';
    setTimeout(() => toast.remove(), 300);
  }, duration);
};

// --- Sidebar Active State ---
document.querySelectorAll('.sidebar-link[data-section]').forEach(link => {
  link.addEventListener('click', () => {
    document.querySelectorAll('.sidebar-link').forEach(l => l.classList.remove('active'));
    link.classList.add('active');

    document.querySelectorAll('.dashboard-section').forEach(sec => {
      sec.style.display = sec.id === link.dataset.section ? 'block' : 'none';
    });
  });
});
