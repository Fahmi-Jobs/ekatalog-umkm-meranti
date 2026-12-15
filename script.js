const searchInput    = document.getElementById('searchInput');
const filterButtons  = [...document.querySelectorAll('.filter-button')];
const productGrid    = document.getElementById('productGrid');
const noResults      = document.getElementById('noResults');
const catalogStatus  = document.getElementById('catalogStatus');
const menuToggle     = document.getElementById('menuToggle');
const nav            = document.getElementById('mainNav');
const backTop        = document.getElementById('backTop');
const header         = document.querySelector('.site-header');

const vendors = {
  "rumah-oma": "Rumah OMA",
  "kim-nina": "KIM NINA",
  "mak-rita-tenun": "MAK RITA TENUN",
  "sagu-kite": "SAGU KITE OLEH OLEH"
};
const phone = {
  "rumah-oma": "6281270486434",
  "kim-nina": "628216197504",
  "mak-rita-tenun": "6282287740039",
  "sagu-kite": "6282268342848"
};

let activeFilter = 'all';

/* ===== ESCAPE HTML ===== */
function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* ===== CARD TEMPLATE ===== */
function cardTemplate(p) {
  const message = encodeURIComponent(
    `Halo ${vendors[p.vendor]}, saya ingin bertanya tentang ${p.name}.`
  );
  const safeName = esc(p.name);
  const safeDesc = esc(p.description);
  const safeTag  = esc(p.tag);
  const safeUnit = esc(p.unit || '');
  const safeWeight = p.weight ? esc(p.weight) : '';

  return `
    <article class="product-card" data-vendor="${esc(p.vendor)}">
      <div class="product-image">
        <img src="${esc(p.image)}" alt="${safeName}" loading="lazy" decoding="async"
             onerror="this.style.opacity=.25;this.alt='Gambar belum tersedia'">
        <span class="product-tag">${safeTag}</span>
      </div>
      <div class="product-info">
        <p class="product-vendor">${esc(vendors[p.vendor])}</p>
        <h3>${safeName}</h3>
        <p>${safeDesc}</p>
        ${safeWeight ? `<p class="product-weight">Isi bersih: ${safeWeight}</p>` : ''}
        <div class="product-footer">
          <strong>Rp${esc(p.price)}<small>${safeUnit}</small></strong>
          <a href="https://wa.me/${phone[p.vendor]}?text=${message}"
             target="_blank" rel="noopener"
             aria-label="Tanya ${safeName} via WhatsApp">Tanya produk ↗</a>
        </div>
      </div>
    </article>
  `;
}

/* ===== UPDATE CATALOG ===== */
function updateCatalog() {
  const query = searchInput.value.trim().toLocaleLowerCase('id');

  const filtered = window.PRODUCTS.filter(p => {
    const matchesFilter = activeFilter === 'all' || p.vendor === activeFilter;
    const text = `${p.name} ${p.description} ${p.tag} ${vendors[p.vendor]}`
      .toLocaleLowerCase('id');
    return matchesFilter && text.includes(query);
  });

  productGrid.innerHTML = filtered.map(cardTemplate).join('');
  noResults.hidden = filtered.length !== 0;
  catalogStatus.textContent =
    `Menampilkan ${filtered.length} dari ${window.PRODUCTS.length} produk.`;

  // Stagger animation ringan
  [...productGrid.children].forEach((el, i) => {
    el.style.animationDelay = `${Math.min(i * 35, 400)}ms`;
  });
}

/* ===== EVENTS ===== */
searchInput.addEventListener('input', updateCatalog);

filterButtons.forEach(button => {
  button.addEventListener('click', () => {
    activeFilter = button.dataset.filter;
    filterButtons.forEach(item =>
      item.classList.toggle('active', item === button)
    );
    updateCatalog();
  });
});

/* ===== MOBILE NAV ===== */
menuToggle.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.textContent = open ? '✕' : '☰';
});

nav.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => {
    nav.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.textContent = '☰';
  });
});

/* ===== BACK TO TOP + HEADER SHADOW ===== */
let ticking = false;
function onScroll() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    backTop.classList.toggle('show', window.scrollY > 450);
    header.classList.toggle('scrolled', window.scrollY > 10);
    ticking = false;
  });
}
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

backTop.addEventListener('click', () =>
  window.scrollTo({ top: 0, behavior: 'smooth' })
);

/* ===== YEAR ===== */
document.getElementById('year').textContent = new Date().getFullYear();

/* ===== SCROLL REVEAL ===== */
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
  );
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));
} else {
  document.querySelectorAll('.reveal').forEach(el =>
    el.classList.add('is-visible')
  );
}

/* ===== COUNTER ANIMATION ===== */
function animateCounter(el) {
  const target = parseInt(el.dataset.count, 10);
  if (!target || isNaN(target)) return;
  const duration = 1200;
  const start = performance.now();
  function step(now) {
    const t = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = Math.round(eased * target);
    if (t < 1) requestAnimationFrame(step);
    else el.textContent = target;
  }
  requestAnimationFrame(step);
}

const statsEl = document.querySelector('.hero-stats');
if (statsEl && 'IntersectionObserver' in window) {
  const statsIO = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          statsEl.querySelectorAll('[data-count]').forEach(animateCounter);
          obs.disconnect();
        }
      });
    },
    { threshold: 0.4 }
  );
  statsIO.observe(statsEl);
}

/* ===== INIT ===== */
updateCatalog();

/* ===== ANTI-FLICKER GAMBAR ===== */
document.addEventListener(
  'error',
  (e) => {
    if (e.target && e.target.tagName === 'IMG') {
      e.target.style.opacity = '.25';
    }
  },
  true
);
