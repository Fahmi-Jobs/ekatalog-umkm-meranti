/* ============================================================
   E-KATALOG UMKM MERANTI — Behavior Script
   ============================================================ */

(function () {
  'use strict';

  /* ===== UTIL ===== */
  const $  = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  const esc = (s) =>
    String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  const debounce = (fn, wait = 180) => {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn.apply(null, args), wait);
    };
  };

  /* ===== KONSTANTA ===== */
  const VENDORS = {
    'rumah-oma':      'Rumah OMA',
    'kim-nina':       'KIM NINA',
    'mak-rita-tenun': 'MAK RITA TENUN',
    'sagu-kite':      'SAGU KITE OLEH OLEH'
  };
  const PHONE = {
    'rumah-oma':      '6281270486434',
    'kim-nina':       '628216197504',
    'mak-rita-tenun': '6282287740039',
    'sagu-kite':      '6282268342848'
  };
  const VALID_FILTERS = ['all', ...Object.keys(VENDORS)];

  /* ===== ELEMEN ===== */
  const searchInput   = $('#searchInput');
  const searchClear   = $('#searchClear');
  const filterButtons = $$('.filter-button');
  const productGrid   = $('#productGrid');
  const noResults     = $('#noResults');
  const noResultsMsg  = $('#noResultsMsg');
  const catalogStatus = $('#catalogStatus');
  const resetFilters  = $('#resetFilters');
  const menuToggle    = $('#menuToggle');
  const nav           = $('#mainNav');
  const backTop       = $('#backTop');
  const header        = $('#siteHeader');
  const progressBar   = $('#scrollProgress');
  const lightbox      = $('#lightbox');
  const lightboxImg   = $('#lightboxImage');
  const lightboxCap   = $('#lightboxCaption');
  const lightboxClose = $('#lightboxClose');

  /* ===== STATE ===== */
  let activeFilter = 'all';
  let searchQuery  = '';
  let products     = [];
  let isReady      = false;

  /* ===== INIT DATA ===== */
  function initData() {
    if (!Array.isArray(window.PRODUCTS)) {
      console.error('[E-Katalog] window.PRODUCTS tidak tersedia. Periksa <script> data produk di index.html.');
      if (catalogStatus) catalogStatus.textContent = 'Gagal memuat data produk.';
      if (noResults) noResults.hidden = false;
      if (noResultsMsg) noResultsMsg.textContent = 'Data produk tidak dapat dimuat. Coba refresh halaman.';
      productGrid?.setAttribute('aria-busy', 'false');
      return false;
    }
    if (window.PRODUCTS.length === 0) {
      if (catalogStatus) catalogStatus.textContent = 'Belum ada produk.';
      if (noResults) noResults.hidden = false;
      if (noResultsMsg) noResultsMsg.textContent = 'Katalog masih kosong.';
      productGrid?.setAttribute('aria-busy', 'false');
      return false;
    }
    products = window.PRODUCTS.filter(p => p && p.vendor && p.name);
    if (products.length === 0) {
      if (catalogStatus) catalogStatus.textContent = 'Data produk tidak valid.';
      if (noResults) noResults.hidden = false;
      if (noResultsMsg) noResultsMsg.textContent = 'Semua data produk tidak valid.';
      productGrid?.setAttribute('aria-busy', 'false');
      return false;
    }
    isReady = true;
    return true;
  }

  /* ===== FILTER COUNT BADGES ===== */
  function populateFilterCounts() {
    const counts = { all: products.length };
    products.forEach(p => {
      counts[p.vendor] = (counts[p.vendor] || 0) + 1;
    });
    $$('.filter-count').forEach(el => {
      const key = el.dataset.countFor;
      el.textContent = counts[key] ?? 0;
    });
  }

  /* ===== HIGHLIGHT ===== */
  function highlight(text, query) {
    const safeText = esc(text);
    if (!query) return safeText;
    try {
      const re = new RegExp(`(${escapeRegex(query)})`, 'gi');
      return safeText.replace(re, '<span class="highlight">$1</span>');
    } catch {
      return safeText;
    }
  }

  /* ===== CARD TEMPLATE ===== */
  function cardTemplate(p, query) {
    const message = encodeURIComponent(
      `Halo ${VENDORS[p.vendor]}, saya ingin bertanya tentang ${p.name}.`
    );
    const safeVendor = esc(VENDORS[p.vendor] || p.vendor);
    const nameHtml   = highlight(p.name, query);
    const descHtml   = esc(p.description || '');
    const safeTag    = esc(p.tag || '');
    const safeUnit   = esc(p.unit || '');
    const safeWeight = p.weight ? esc(p.weight) : '';
    const safeImage  = esc(p.image || '');
    const safePrice  = esc(p.price || '');

    return `
      <article class="product-card" data-vendor="${esc(p.vendor)}">
        <div class="product-image"
             data-image="${safeImage}"
             data-caption="${esc(p.name)}"
             role="button"
             tabindex="0"
             aria-label="Perbesar gambar ${esc(p.name)}">
          <img src="${safeImage}"
               alt="${esc(p.name)}"
               loading="lazy"
               decoding="async"
               onerror="this.style.opacity=.25;this.alt='Gambar belum tersedia'">
          <span class="product-tag">${safeTag}</span>
        </div>
        <div class="product-info">
          <p class="product-vendor">${safeVendor}</p>
          <h3>${nameHtml}</h3>
          <p>${descHtml}</p>
          ${safeWeight ? `<p class="product-weight">Isi bersih: ${safeWeight}</p>` : ''}
          <div class="product-footer">
            <strong>Rp${safePrice}<small>${safeUnit}</small></strong>
            <a href="https://wa.me/${PHONE[p.vendor] || ''}?text=${message}"
               target="_blank"
               rel="noopener"
               aria-label="Tanya ${esc(p.name)} via WhatsApp">Tanya produk ↗</a>
          </div>
        </div>
      </article>
    `;
  }

  /* ===== FILTER LOGIC ===== */
  function filterProducts() {
    if (!isReady) return [];
    const query = searchQuery.trim().toLocaleLowerCase('id');

    return products.filter(p => {
      const matchesFilter =
        activeFilter === 'all' || p.vendor === activeFilter;
      if (!matchesFilter) return false;
      if (!query) return true;

      const vendorName = VENDORS[p.vendor] || '';
      const text = `${p.name} ${p.description || ''} ${p.tag || ''} ${vendorName}`
        .toLocaleLowerCase('id');
      return text.includes(query);
    });
  }

  /* ===== RENDER CATALOG ===== */
  function renderCatalog() {
    if (!isReady || !productGrid) return;

    let filtered = [];
    try {
      filtered = filterProducts();
    } catch (err) {
      console.error('[E-Katalog] Filter error:', err);
      filtered = [];
    }

    try {
      if (filtered.length === 0) {
        productGrid.innerHTML = '';
        if (noResults) noResults.hidden = false;
        if (noResultsMsg) {
          noResultsMsg.textContent = searchQuery
            ? `Tidak ada produk yang cocok dengan "${searchQuery}".`
            : 'Coba kata kunci atau filter lainnya.';
        }
      } else {
        if (noResults) noResults.hidden = true;
        productGrid.innerHTML = filtered
          .map(p => cardTemplate(p, searchQuery))
          .join('');
      }
    } catch (err) {
      console.error('[E-Katalog] Render error:', err);
      productGrid.innerHTML = '';
      if (noResults) noResults.hidden = false;
      if (noResultsMsg) noResultsMsg.textContent = 'Terjadi kesalahan saat menampilkan produk.';
    }

    if (catalogStatus) {
      catalogStatus.textContent = `Menampilkan ${filtered.length} dari ${products.length} produk.`;
    }

    [...productGrid.children].forEach((el, i) => {
      el.style.animationDelay = `${Math.min(i * 35, 400)}ms`;
    });

    productGrid.setAttribute('aria-busy', 'false');
    productGrid.setAttribute('data-count', String(filtered.length));
  }

  /* ===== SYNC FILTER BUTTONS ===== */
  function syncFilterButtons() {
    filterButtons.forEach(btn => {
      const isActive = btn.dataset.filter === activeFilter;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', String(isActive));
    });
  }

  /* ===== SYNC SEARCH CLEAR ===== */
  function syncSearchClear() {
    if (!searchClear || !searchInput) return;
    searchClear.hidden = searchInput.value.length === 0;
  }

  /* ===== RESET SEMUA ===== */
  function resetAll() {
    activeFilter = 'all';
    searchQuery = '';
    if (searchInput) searchInput.value = '';
    syncFilterButtons();
    syncSearchClear();
    renderCatalog();
  }

  /* ===== DEEP LINK ===== */
  function applyDeepLink() {
    try {
      const hash = window.location.hash || '';
      const match = hash.match(/filter=([\w-]+)/);
      if (match && VALID_FILTERS.includes(match[1])) {
        activeFilter = match[1];
        syncFilterButtons();
      }
    } catch { /* ignore */ }
  }

  /* ===== EVENT: SEARCH ===== */
  const handleSearch = debounce(() => {
    searchQuery = searchInput ? searchInput.value : '';
    syncSearchClear();
    renderCatalog();
  }, 180);

  if (searchInput) {
    searchInput.addEventListener('input', handleSearch);
    searchInput.addEventListener('search', handleSearch);
  }

  if (searchClear) {
    searchClear.addEventListener('click', () => {
      if (searchInput) searchInput.value = '';
      searchQuery = '';
      syncSearchClear();
      renderCatalog();
      searchInput?.focus();
    });
  }

  /* ===== EVENT: FILTER ===== */
  filterButtons.forEach(button => {
    button.addEventListener('click', () => {
      const next = button.dataset.filter;
      if (!VALID_FILTERS.includes(next)) return;
      activeFilter = next;
      syncFilterButtons();
      renderCatalog();
    });
  });

  /* ===== EVENT: RESET ===== */
  if (resetFilters) {
    resetFilters.addEventListener('click', resetAll);
  }

  /* ===== EVENT: SUGGESTION CHIPS ===== */
  $$('.suggestion-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const term = chip.dataset.suggest || '';
      if (searchInput) searchInput.value = term;
      searchQuery = term;
      activeFilter = 'all';
      syncFilterButtons();
      syncSearchClear();
      renderCatalog();
      searchInput?.focus();
    });
  });

  /* ===== MOBILE NAV ===== */
  if (menuToggle && nav) {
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
  }

  /* ===== SCROLL ===== */
  const ringFill = document.querySelector('.progress-ring-fill');
  const ringLen = ringFill ? (ringFill.getTotalLength?.() || 119.38) : 0;

  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY || document.documentElement.scrollTop;
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docH > 0 ? Math.min(y / docH, 1) : 0;

      header?.classList.toggle('scrolled', y > 10);
      backTop?.classList.toggle('show', y > 450);

      if (progressBar) progressBar.style.width = `${pct * 100}%`;
      if (ringFill) ringFill.style.strokeDashoffset = String(ringLen * (1 - pct));

      updateActiveNav();
      ticking = false;
    });
  }

  /* ===== ACTIVE NAV ===== */
  const navLinks = $$('#mainNav a[data-nav]');
  const sections = navLinks
    .map(a => document.getElementById(a.dataset.nav))
    .filter(Boolean);

  function updateActiveNav() {
    if (!sections.length) return;
    const scrollPos = window.scrollY + 120;
    let currentId = '';

    sections.forEach(sec => {
      if (sec.offsetTop <= scrollPos) currentId = sec.id;
    });

    navLinks.forEach(link => {
      link.classList.toggle('active', link.dataset.nav === currentId);
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ===== BACK TO TOP ===== */
  backTop?.addEventListener('click', () =>
    window.scrollTo({ top: 0, behavior: 'smooth' })
  );

  /* ===== YEAR ===== */
  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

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
    $$('.reveal').forEach(el => io.observe(el));
  } else {
    $$('.reveal').forEach(el => el.classList.add('is-visible'));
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

  /* ===== LIGHTBOX ===== */
  function openLightbox(src, caption) {
    if (!lightbox || !lightboxImg) return;
    lightboxImg.src = src;
    lightboxImg.alt = caption || '';
    if (lightboxCap) lightboxCap.textContent = caption || '';
    lightbox.hidden = false;
    requestAnimationFrame(() => lightbox.classList.add('open'));
    document.body.style.overflow = 'hidden';
  }
  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove('open');
    setTimeout(() => {
      lightbox.hidden = true;
      if (lightboxImg) lightboxImg.src = '';
      document.body.style.overflow = '';
    }, 200);
  }

  lightboxClose?.addEventListener('click', closeLightbox);
  lightbox?.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && lightbox && !lightbox.hidden) closeLightbox();
  });

  /* Delegate: klik gambar produk → buka lightbox */
  productGrid?.addEventListener('click', (e) => {
    const wrap = e.target.closest('.product-image');
    if (!wrap) return;
    const src = wrap.dataset.image || '';
    const cap = wrap.dataset.caption || '';
    if (src) openLightbox(src, cap);
  });

  productGrid?.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const wrap = e.target.closest('.product-image');
    if (!wrap) return;
    e.preventDefault();
    const src = wrap.dataset.image || '';
    const cap = wrap.dataset.caption || '';
    if (src) openLightbox(src, cap);
  });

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

  /* ===== BOOT ===== */
  function boot() {
    const ok = initData();
    if (!ok) return;

    applyDeepLink();
    syncFilterButtons();
    syncSearchClear();
    populateFilterCounts();
    renderCatalog();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
