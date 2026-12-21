// Nav scroll shadow
window.addEventListener('scroll', () => {
  document.querySelector('nav')?.classList.toggle('scrolled', window.scrollY > 20);
});

// Mobile menu toggle
const hamburger = document.getElementById('hamburger');
const mobileMenu = document.getElementById('mobile-menu');
if (hamburger && mobileMenu) {
  hamburger.addEventListener('click', () => {
    mobileMenu.classList.toggle('open');
  });
  // Close on link click
  mobileMenu.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => mobileMenu.classList.remove('open'));
  });
}

// Set active nav link
const currentPath = window.location.pathname;
document.querySelectorAll('.nav-links a, .mobile-menu a').forEach(a => {
  const href = a.getAttribute('href');
  if (href === currentPath || (currentPath === '/' && href === 'index.html') ||
      (href !== 'index.html' && href !== '/' && currentPath.includes(href.replace('.html','')))) {
    a.classList.add('active');
  }
});

// Contact form (Formspree-ready)
const form = document.getElementById('contact-form');
if (form) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]');
    const success = document.getElementById('form-success');
    btn.textContent = 'Sending...';
    btn.disabled = true;

    const formspreeEndpoint = form.getAttribute('action');
    if (formspreeEndpoint && formspreeEndpoint.includes('formspree')) {
      try {
        const res = await fetch(formspreeEndpoint, {
          method: 'POST',
          body: new FormData(form),
          headers: { 'Accept': 'application/json' }
        });
        if (res.ok) {
          form.reset();
          if (success) { success.style.display = 'block'; }
          btn.textContent = 'Sent!';
        } else {
          btn.textContent = 'Error — try emailing directly';
          btn.disabled = false;
        }
      } catch {
        btn.textContent = 'Error — please email directly';
        btn.disabled = false;
      }
    } else {
      // Demo mode — just show success
      setTimeout(() => {
        form.reset();
        if (success) { success.style.display = 'block'; }
        btn.textContent = 'Sent!';
      }, 800);
    }
  });
}

// ─────────────────────────────────────────────
// Scroll reveal — sections fade up as you scroll
// ─────────────────────────────────────────────
(function () {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced || !('IntersectionObserver' in window)) return;

  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        io.unobserve(entry.target);
      }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.1 });

  const blocks = document.querySelectorAll('main section, main .intro-band, main .page-hero, .footer-profiles');
  blocks.forEach((block) => {
    // The video hero has its own entrance animation
    if (block.classList.contains('video-hero')) return;

    const container = block.querySelector('.container');
    const items = container ? Array.from(container.children) : [block];
    items.forEach((el, i) => {
      el.classList.add('reveal-item');
      // Stagger: each child arrives ~90ms after the previous (capped)
      el.style.setProperty('--rd', Math.min(i * 90, 450) + 'ms');
      io.observe(el);
    });
  });
})();

// ─────────────────────────────────────────────
// Counting stats — numbers count up when the
// dark stats band scrolls into view
// ─────────────────────────────────────────────
(function () {
  const numbers = document.querySelectorAll('.intro-stat .number');
  if (!numbers.length) return;
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced || !('IntersectionObserver' in window)) return;

  const animateCount = (el) => {
    const raw = el.textContent.trim();          // e.g. "4+", "2", "100%"
    const match = raw.match(/^([\d.]+)(.*)$/);
    if (!match) return;
    const target = parseFloat(match[1]);
    const suffix = match[2] || '';
    const duration = 1400;
    const start = performance.now();

    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // ease-out
      el.textContent = Math.round(target * eased) + suffix;
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        animateCount(entry.target);
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.6 });

  numbers.forEach((n) => io.observe(n));
})();

/* ───── Lead-action tracking → GA4 ─────
   Fires events for the three actions that mean a lead:
   tapping a phone number, clicking Calendly, submitting the form. */
(() => {
  const track = (name, params) => {
    if (typeof gtag === 'function') gtag('event', name, params);
  };

  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a');
    if (!a) return;
    const href = a.getAttribute('href') || '';
    if (href.startsWith('tel:')) {
      track('phone_call_click', {
        phone_number: href.replace('tel:', ''),
        page_path: location.pathname
      });
    } else if (href.startsWith('sms:')) {
      track('text_click', {
        phone_number: href.replace('sms:', ''),
        page_path: location.pathname
      });
    } else if (href.startsWith('mailto:')) {
      track('email_click', { page_path: location.pathname });
    } else if (href.includes('calendly.com')) {
      track('calendly_click', { page_path: location.pathname });
    }
  });

  const form = document.getElementById('contact-form');
  if (form) {
    form.addEventListener('submit', () => {
      track('generate_lead', { page_path: location.pathname });
    });
  }
})();

/* ───── Lead-capture forms (.lead-form) + sticky mobile call bar ───── */
(() => {
  const track = (name, params) => { if (typeof gtag === 'function') gtag('event', name, params); };

  document.querySelectorAll('form.lead-form').forEach((f) => {
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const hp = f.querySelector('input[name="_gotcha"]');
      if (hp && hp.value) return;
      const btn = f.querySelector('button[type="submit"]');
      const ok = f.parentElement.querySelector('.form-success');
      const label = btn.textContent;
      btn.textContent = 'Sending...'; btn.disabled = true;
      try {
        const res = await fetch(f.getAttribute('action'), { method: 'POST', body: new FormData(f), headers: { 'Accept': 'application/json' } });
        if (res.ok) {
          track('generate_lead', { page_path: location.pathname, lead_source: f.dataset.source || 'lead_form' });
          f.reset();
          if (ok) ok.style.display = 'block';
          btn.textContent = 'Sent!';
        } else { btn.textContent = 'Error — please call (678) 780-8238'; btn.disabled = false; }
      } catch {
        btn.textContent = 'Error — please call (678) 780-8238'; btn.disabled = false;
        setTimeout(() => { btn.textContent = label; }, 4000);
      }
    });
  });

  // Sticky Call / Text bar (mobile only via CSS). Skipped on the contact page.
  if (!/\/contact(-me)?(\.html)?\/?$/.test(location.pathname)) {
    const bar = document.createElement('div');
    bar.className = 'sticky-call';
    bar.innerHTML = '<a href="tel:+16787808238" aria-label="Call Britney Javens">&#128222; Call Britney</a>' +
                    '<a href="sms:+16787808238" aria-label="Text Britney Javens">&#128172; Text Me</a>';
    document.body.appendChild(bar);
    document.body.classList.add('has-sticky-call');
    // tel: taps are already counted as phone_call_click by the global handler above.
    bar.querySelector('a[href^="sms:"]').addEventListener('click', () => {
      track('text_click', { phone_number: '6787808238', page_path: location.pathname, placement: 'sticky_bar' });
    });
  }
})();

/* ───── Lead attribution: first-touch source stamped on every Formspree form ─────
   Records where a visitor first came from (referrer, landing page, utm_source,
   utm_medium) for the session and adds it as hidden fields so each lead email
   shows how the person found the site (e.g. GBP vs. organic search). */
(() => {
  try {
    const ss = window.sessionStorage;
    const qs = new URLSearchParams(location.search);
    if (!ss.getItem('lead_landing')) {
      ss.setItem('lead_landing', location.pathname + location.search);
      ss.setItem('lead_ref', document.referrer || 'direct');
      ss.setItem('lead_src', qs.get('utm_source') || '');
      ss.setItem('lead_med', qs.get('utm_medium') || '');
    }
    const fields = {
      lead_referrer: ss.getItem('lead_ref') || document.referrer || 'direct',
      lead_landing_page: ss.getItem('lead_landing') || location.pathname,
      lead_submitted_from: location.pathname,
      lead_utm_source: ss.getItem('lead_src') || qs.get('utm_source') || '',
      lead_utm_medium: ss.getItem('lead_med') || qs.get('utm_medium') || ''
    };
    document.querySelectorAll('form').forEach((f) => {
      const action = f.getAttribute('action') || '';
      if (!action.includes('formspree')) return;
      Object.keys(fields).forEach((k) => {
        let i = f.querySelector('input[name="' + k + '"]');
        if (!i) { i = document.createElement('input'); i.type = 'hidden'; i.name = k; f.appendChild(i); }
        i.value = fields[k];
      });
    });
  } catch (e) {}
})();
