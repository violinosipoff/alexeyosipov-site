/* ==========================================================================
   ALEXEY OSIPOV — INTERACTIVE ENGINE
   4-Language Switcher · Scroll Progress · Reveals · Lightbox · Video Modal
   ========================================================================== */

(function () {
  const SUPPORTED_LANGS = ['en', 'de', 'fr', 'ru'];
  const DEFAULT_LANG = 'en';

  const ICONS = {
    arrow: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>`,
    play: `<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="6,4 20,12 6,20"/></svg>`,
    youtube: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="5.5" width="19" height="13" rx="3.5"/><polygon points="10,9.2 15.5,12 10,14.8" fill="currentColor" stroke="none"/></svg>`,
    apple: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/></svg>`,
    spotify: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5"/><path d="M7.5 10.2c3.2-1 6.8-.7 9.4.8"/><path d="M8.3 13.4c2.5-.7 5.3-.5 7.4.7"/><path d="M9.2 16.4c1.9-.5 4-.3 5.6.6"/></svg>`,
    instagram: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="0.8" fill="currentColor"/></svg>`,
    external: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7"/><path d="M9 7h8v8"/></svg>`,
  };

  let currentLang = resolveInitialLang();
  let activeVideoFilter = 'all';
  let currentLightboxIdx = 0;

  function resolveInitialLang() {
    const params = new URLSearchParams(window.location.search);
    const paramLang = params.get('lang');
    if (paramLang && SUPPORTED_LANGS.includes(paramLang)) {
      localStorage.setItem('ao_lang', paramLang);
      return paramLang;
    }
    const saved = localStorage.getItem('ao_lang');
    if (saved && SUPPORTED_LANGS.includes(saved)) return saved;
    const browserLang = (navigator.language || 'en').slice(0, 2).toLowerCase();
    return SUPPORTED_LANGS.includes(browserLang) ? browserLang : DEFAULT_LANG;
  }

  function getT(lang = currentLang) {
    return window.SITE_DATA.i18n[lang] || window.SITE_DATA.i18n.en;
  }

  function getByPath(obj, path) {
    return path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : ''), obj);
  }

  function showToast(msg) {
    let toast = document.getElementById('ao-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'ao-toast';
      toast.className = 'toast';
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.classList.add('is-visible');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => toast.classList.remove('is-visible'), 2400);
  }

  /* ------------------------------------------------------------------------
     RENDER HEADER & FOOTER SHELL (Consistent across all 6 HTML pages)
     ------------------------------------------------------------------------ */
  function renderChrome() {
    const page = document.body.dataset.page || 'home';
    const t = getT();
    const socials = window.SITE_DATA.contact.socials;

    const navItems = [
      { key: 'home', href: 'index.html', label: t.nav.home },
      { key: 'biography', href: 'biography.html', label: t.nav.biography },
      { key: 'media', href: 'media.html', label: t.nav.media },
      { key: 'concerts', href: 'concerts.html', label: t.nav.concerts },
      { key: 'contact', href: 'contact.html', label: t.nav.contact },
    ];

    const langButtons = SUPPORTED_LANGS.map(
      (code) =>
        `<button type="button" class="lang-btn ${code === currentLang ? 'is-active' : ''}" data-lang-btn="${code}" aria-label="Switch language to ${code.toUpperCase()}">${code.toUpperCase()}</button>`
    ).join('');

    const headerMount = document.getElementById('site-header');
    if (headerMount) {
      headerMount.innerHTML = `
        <div class="container header-inner">
          <a href="index.html" class="brand" aria-label="${t.brand_name}">
            <span class="brand__name">${t.brand_name}</span>
            <span class="brand__sub">${t.brand_sub}</span>
          </a>
          <nav class="main-nav" aria-label="Primary Navigation">
            ${navItems
              .map(
                (item) =>
                  `<a href="${item.href}" class="nav-link ${page === item.key ? 'is-active' : ''}">${item.label}</a>`
              )
              .join('')}
          </nav>
          <div class="header-controls">
            <div class="lang-switcher" role="group" aria-label="Language selector">
              ${langButtons}
            </div>
            <button type="button" class="menu-toggle" id="menu-toggle" aria-label="Toggle Menu" aria-expanded="false">
              <span></span>
              <span></span>
            </button>
          </div>
        </div>
      `;
    }

    let drawer = document.getElementById('mobile-drawer');
    if (!drawer) {
      drawer = document.createElement('div');
      drawer.id = 'mobile-drawer';
      drawer.className = 'mobile-drawer';
      document.body.appendChild(drawer);
    }
    drawer.innerHTML = `
      <nav class="mobile-nav" aria-label="Mobile Navigation">
        ${navItems
          .map(
            (item) =>
              `<a href="${item.href}" class="nav-link ${page === item.key ? 'is-active' : ''}">${item.label}</a>`
          )
          .join('')}
      </nav>
      <div class="mobile-drawer__footer">
        <a href="mailto:${window.SITE_DATA.contact.email}" style="color: var(--sapphire); font-family: var(--font-display); font-size: 1.3rem;">${window.SITE_DATA.contact.email}</a>
        <div class="footer-links">
          ${socials.map((s) => `<a href="${s.url}" target="_blank" rel="noopener">${s.label}</a>`).join('')}
        </div>
      </div>
    `;

    const footerMount = document.getElementById('site-footer');
    if (footerMount) {
      footerMount.innerHTML = `
        <div class="container">
          <div class="footer-top">
            <div class="footer-brand">
              <a href="index.html" class="brand">
                <span class="brand__name">${t.brand_name}</span>
                <span class="brand__sub">${t.brand_sub}</span>
              </a>
              <p>${t.footer.tagline}</p>
            </div>
            <div class="footer-links">
              ${socials
                .map((s) => `<a href="${s.url}" target="_blank" rel="noopener noreferrer">${s.label}</a>`)
                .join('')}
              <a href="mailto:${window.SITE_DATA.contact.email}">Email</a>
            </div>
          </div>
          <div class="footer-bottom">
            <span>© ${new Date().getFullYear()} ${t.brand_name}. ${t.footer.rights}</span>
            <div class="footer-legal">
              <a href="impressum.html">${t.footer.impressum}</a>
            </div>
          </div>
        </div>
      `;
    }

    bindChromeEvents();
  }

  function bindChromeEvents() {
    document.querySelectorAll('[data-lang-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextLang = btn.getAttribute('data-lang-btn');
        if (nextLang && nextLang !== currentLang) {
          switchLanguage(nextLang);
        }
      });
    });

    const toggle = document.getElementById('menu-toggle');
    const drawer = document.getElementById('mobile-drawer');
    if (toggle && drawer) {
      toggle.onclick = () => {
        const isOpen = drawer.classList.toggle('is-open');
        toggle.classList.toggle('is-open', isOpen);
        toggle.setAttribute('aria-expanded', String(isOpen));
        document.body.style.overflow = isOpen ? 'hidden' : '';
      };
      drawer.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => {
          drawer.classList.remove('is-open');
          toggle.classList.remove('is-open');
          document.body.style.overflow = '';
        });
      });
    }
  }

  function switchLanguage(lang) {
    document.body.classList.add('is-switching-lang');
    setTimeout(() => {
      currentLang = lang;
      localStorage.setItem('ao_lang', lang);
      document.documentElement.lang = lang;
      renderChrome();
      applyTranslations();
      renderDynamicSections();
      initReveals();
      document.body.classList.remove('is-switching-lang');
    }, 150);
  }

  function applyTranslations() {
    const t = getT();
    document.documentElement.lang = currentLang;

    const page = document.body.dataset.page || 'home';
    const pageTitleMap = {
      home: t.meta_title_suffix,
      biography: `${t.nav.biography} — ${t.brand_name}`,
      media: `${t.nav.media} — ${t.brand_name}`,
      concerts: `${t.nav.concerts} — ${t.brand_name}`,
      contact: `${t.nav.contact} — ${t.brand_name}`,
      impressum: `${t.nav.impressum} — ${t.brand_name}`,
    };
    document.title = pageTitleMap[page] || t.meta_title_suffix;

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      const val = getByPath(t, key);
      if (typeof val === 'string' && val.length > 0) {
        el.textContent = val;
      }
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      const val = getByPath(t, key);
      if (typeof val === 'string' && val.length > 0) {
        el.setAttribute('placeholder', val);
      }
    });
  }

  /* ------------------------------------------------------------------------
     DYNAMIC PAGE SECTIONS
     ------------------------------------------------------------------------ */
  function renderDynamicSections() {
    const t = getT();
    const data = window.SITE_DATA;

    // 1. Home: Credentials Strip
    const credsEl = document.getElementById('credentials-grid');
    if (credsEl) {
      credsEl.innerHTML = t.creds
        .map(
          (c, i) => `
          <div class="credential-item reveal reveal-delay-${i % 3}">
            <div class="credential-item__label">${c.label}</div>
            <div class="credential-item__value">${c.value}</div>
            <div class="credential-item__detail">${c.detail}</div>
          </div>
        `
        )
        .join('');
    }

    // 2. Album Tracklist (Home & Media)
    const tracksEl = document.getElementById('album-tracks');
    if (tracksEl) {
      tracksEl.innerHTML = data.album.tracks
        .map(
          (tr) => `
          <div class="track-row">
            <span class="track-row__num">${tr.num}</span>
            <span class="track-row__title">${tr.title}</span>
            <span class="track-row__sub">à ${tr.sub}</span>
          </div>
        `
        )
        .join('');
    }

    // 3. Home: Featured Videos (2 cards)
    const featuredVideosEl = document.getElementById('featured-videos');
    if (featuredVideosEl) {
      const featured = data.videos.filter((v) => v.featured);
      featuredVideosEl.innerHTML = featured.map((v) => buildVideoCard(v)).join('');
      bindVideoCards(featuredVideosEl);
    }

    // 4. Home: Upcoming Concerts Teaser
    const homeConcertsEl = document.getElementById('home-concerts-mount');
    if (homeConcertsEl) {
      if (data.concerts.upcoming.length > 0) {
        homeConcertsEl.innerHTML = `
          <div class="section-header reveal">
            <div class="section-header__left">
              <span class="eyebrow">${t.home.concerts_eyebrow}</span>
              <h2 class="section-title">${t.home.concerts_title}</h2>
            </div>
            <a href="concerts.html" class="editorial-link">${t.home.concerts_archive_link} ${ICONS.arrow}</a>
          </div>
          <div class="concert-list">${data.concerts.upcoming
            .slice(0, 4)
            .map((c) => buildConcertRow(c))
            .join('')}</div>
        `;
      } else {
        homeConcertsEl.innerHTML = `
          <div class="season-banner reveal">
            <div class="season-banner__copy">
              <span class="eyebrow">${t.home.concerts_eyebrow}</span>
              <h3 class="season-banner__title">${t.home.concerts_empty_title}</h3>
              <p class="lead-text">${t.home.concerts_empty_desc}</p>
            </div>
            <div style="display:flex; flex-wrap:wrap; gap:14px; align-items:center;">
              <a href="contact.html" class="btn btn--sapphire">${t.home.concerts_cta}</a>
              <a href="concerts.html" class="editorial-link">${t.home.concerts_archive_link} ${ICONS.arrow}</a>
            </div>
          </div>
        `;
      }
    }

    // 5. Biography Page: Prose & Ledgers
    const bioProseEl = document.getElementById('bio-prose');
    if (bioProseEl) {
      bioProseEl.innerHTML = t.bio.paragraphs.map((p) => `<p class="reveal">${p}</p>`).join('');
    }

    const ledgerMap = [
      ['ledger-education', t.bio.education],
      ['ledger-orchestras', t.bio.orchestras],
      ['ledger-prizes', t.bio.prizes],
      ['ledger-festivals', t.bio.festivals],
    ];
    ledgerMap.forEach(([id, items]) => {
      const el = document.getElementById(id);
      if (el && items) {
        el.innerHTML = items
          .map(
            (item) => `
            <li>
              <span class="ledger-year">${item.year}</span>
              <div class="ledger-desc">
                <strong>${item.title}</strong>
                <span>${item.desc}</span>
              </div>
            </li>
          `
          )
          .join('');
      }
    });

    const copyBioBtn = document.getElementById('copy-bio-btn');
    if (copyBioBtn) {
      copyBioBtn.onclick = () => {
        const text = `${t.brand_name} (${t.brand_sub})\n\n${t.bio.paragraphs.join('\n\n')}`;
        navigator.clipboard.writeText(text).then(() => showToast(t.bio.copied_toast));
      };
    }

    // 6. Media Page: Filterable Video Grid & Press Photo Gallery
    const mediaVideosEl = document.getElementById('media-videos-grid');
    if (mediaVideosEl) {
      renderMediaVideos();
    }

    const galleryEl = document.getElementById('press-gallery-grid');
    if (galleryEl) {
      galleryEl.innerHTML = data.gallery
        .map(
          (item, idx) => `
          <figure class="gallery-item reveal" data-lightbox-idx="${idx}" tabindex="0" role="button" aria-label="${item.caption[currentLang]}">
            <img src="${item.src}" alt="${item.caption[currentLang]}" style="object-position: ${item.pos || 'center 20%'};" loading="lazy" />
            <figcaption class="gallery-item__caption">
              <span>${item.caption[currentLang]}</span>
              <span>${t.media.view_full} ↗</span>
            </figcaption>
          </figure>
        `
        )
        .join('');
      galleryEl.querySelectorAll('[data-lightbox-idx]').forEach((card) => {
        const open = () => openLightbox(Number(card.getAttribute('data-lightbox-idx')));
        card.addEventListener('click', open);
        card.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            open();
          }
        });
      });
    }

    // 7. Concerts Page: Upcoming & Archive
    const concertsUpcomingEl = document.getElementById('concerts-upcoming-mount');
    if (concertsUpcomingEl) {
      if (data.concerts.upcoming.length > 0) {
        concertsUpcomingEl.innerHTML = `
          <div class="section-header reveal">
            <div class="section-header__left">
              <span class="eyebrow">${t.concerts.upcoming_eyebrow}</span>
              <h2 class="section-title">${t.home.concerts_eyebrow}</h2>
            </div>
            <a href="contact.html" class="btn btn--outline">${t.concerts.upcoming_btn}</a>
          </div>
          <div class="concert-list">${data.concerts.upcoming
            .map((c) => buildConcertRow(c))
            .join('')}</div>
          <p class="lead-text reveal" style="margin-top: 28px; font-size: 0.92rem;">${t.concerts.upcoming_desc}</p>
        `;
        concertsUpcomingEl.querySelectorAll('.reveal').forEach((el) => el.classList.add('is-visible'));
      } else {
        concertsUpcomingEl.innerHTML = `
          <div class="season-banner reveal">
            <div class="season-banner__copy">
              <span class="eyebrow">${t.concerts.upcoming_eyebrow}</span>
              <h2 class="season-banner__title">${t.concerts.upcoming_title}</h2>
              <p class="lead-text">${t.concerts.upcoming_desc}</p>
            </div>
            <a href="contact.html" class="btn btn--sapphire">${t.concerts.upcoming_btn}</a>
          </div>
        `;
      }
    }

    const concertsArchiveEl = document.getElementById('concerts-archive-list');
    if (concertsArchiveEl) {
      concertsArchiveEl.innerHTML = data.concerts.archive.map((c) => buildConcertRow(c)).join('');
    }

    // 8. Contact Page: Social Grid, Topic Options, Email Copy
    const socialGridEl = document.getElementById('contact-social-grid');
    if (socialGridEl) {
      socialGridEl.innerHTML = data.contact.socials
        .map(
          (s) => `
          <a href="${s.url}" target="_blank" rel="noopener noreferrer" class="social-pill">
            <span class="social-pill__left">${ICONS[s.id] || ''}<span>${s.label}</span></span>
            ${ICONS.external}
          </a>
        `
        )
        .join('');
    }

    const topicSelect = document.getElementById('inquiry-topic');
    if (topicSelect) {
      topicSelect.innerHTML = t.contact.topics
        .map((topic) => `<option value="${topic}">${topic}</option>`)
        .join('');
    }

    const copyEmailBtn = document.getElementById('copy-email-btn');
    if (copyEmailBtn) {
      copyEmailBtn.onclick = () => {
        navigator.clipboard.writeText(data.contact.email).then(() => showToast(t.contact.email_copied));
      };
    }

    const inquiryForm = document.getElementById('inquiry-form');
    if (inquiryForm) {
      inquiryForm.onsubmit = (e) => {
        e.preventDefault();
        const name = document.getElementById('inquiry-name').value.trim();
        const topic = document.getElementById('inquiry-topic').value;
        const msg = document.getElementById('inquiry-message').value.trim();
        const subject = encodeURIComponent(`${topic}${name ? ' — ' + name : ''}`);
        const body = encodeURIComponent(`${msg}\n\n— ${name}`);
        window.location.href = `mailto:${data.contact.email}?subject=${subject}&body=${body}`;
      };
    }
  }

  function buildConcertRow(c) {
    const infoLabel = { en: 'Info & Tickets', de: 'Info & Tickets', fr: 'Infos & Billets', ru: 'Инфо и билеты' }[currentLang] || 'Info';
    const action = c.ticketUrl
      ? `<a href="${c.ticketUrl}" target="_blank" rel="noopener noreferrer" class="btn btn--outline" style="padding: 8px 14px; font-size: 0.68rem;">${infoLabel} ↗</a>`
      : `<span class="concert-tag">${c.type[currentLang]}</span>`;
    return `
      <article class="concert-row reveal">
        <div class="concert-date">${c.date[currentLang]}</div>
        <div class="concert-venue">
          <strong>${c.venue[currentLang]}</strong>
          <span>${c.city[currentLang]}</span>
        </div>
        <div class="concert-program">${c.program[currentLang]}</div>
        ${action}
      </article>
    `;
  }

  function buildVideoCard(v) {
    const thumb = `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`;
    return `
      <article class="video-card reveal" data-video-id="${v.id}" data-video-title="${v.composer} — ${v.title}">
        <div class="video-thumb" role="button" tabindex="0" aria-label="Play ${v.composer} — ${v.title}">
          <img src="${thumb}" alt="${v.composer} — ${v.title}" loading="lazy" />
          <div class="video-thumb__overlay">
            <span class="play-circle">${ICONS.play}</span>
          </div>
        </div>
        <div class="video-card__body">
          <span class="video-card__tag">${v.composer}</span>
          <h3 class="video-card__title">${v.title}</h3>
          <p class="video-card__meta">${v.meta[currentLang]}</p>
        </div>
      </article>
    `;
  }

  function renderMediaVideos() {
    const grid = document.getElementById('media-videos-grid');
    if (!grid) return;
    const list =
      activeVideoFilter === 'all'
        ? window.SITE_DATA.videos
        : window.SITE_DATA.videos.filter((v) => v.category === activeVideoFilter);
    grid.innerHTML = list.map((v) => buildVideoCard(v)).join('');
    grid.querySelectorAll('.reveal').forEach((el) => el.classList.add('is-visible'));
    bindVideoCards(grid);

    document.querySelectorAll('[data-video-filter]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-video-filter') === activeVideoFilter);
      btn.onclick = () => {
        activeVideoFilter = btn.getAttribute('data-video-filter');
        renderMediaVideos();
      };
    });
  }

  function bindVideoCards(container) {
    container.querySelectorAll('[data-video-id]').forEach((card) => {
      const thumb = card.querySelector('.video-thumb');
      const id = card.getAttribute('data-video-id');
      const open = () => openVideoModal(id);
      if (thumb) {
        thumb.addEventListener('click', open);
        thumb.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            open();
          }
        });
      }
    });
  }

  /* ------------------------------------------------------------------------
     MODALS: VIDEO CINEMA & PHOTO LIGHTBOX
     ------------------------------------------------------------------------ */
  function ensureModals() {
    if (!document.getElementById('video-modal')) {
      const vm = document.createElement('div');
      vm.id = 'video-modal';
      vm.className = 'modal';
      vm.setAttribute('aria-hidden', 'true');
      vm.innerHTML = `
        <button type="button" class="modal__close" id="video-modal-close" aria-label="Close video">×</button>
        <div class="modal__video-wrap" id="video-modal-frame"></div>
      `;
      document.body.appendChild(vm);
      vm.addEventListener('click', (e) => {
        if (e.target === vm || e.target.id === 'video-modal-close') closeVideoModal();
      });
    }

    if (!document.getElementById('photo-lightbox')) {
      const lb = document.createElement('div');
      lb.id = 'photo-lightbox';
      lb.className = 'modal';
      lb.setAttribute('aria-hidden', 'true');
      lb.innerHTML = `
        <button type="button" class="modal__close" id="lightbox-close" aria-label="Close photo">×</button>
        <div class="lightbox__stage">
          <img id="lightbox-img" src="" alt="" />
          <div class="lightbox__bar">
            <span id="lightbox-caption"></span>
            <div class="lightbox__nav">
              <a id="lightbox-download" class="lightbox__btn" href="" download>Download HD</a>
              <button type="button" class="lightbox__btn" id="lightbox-prev">←</button>
              <button type="button" class="lightbox__btn" id="lightbox-next">→</button>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(lb);
      lb.addEventListener('click', (e) => {
        if (e.target === lb || e.target.id === 'lightbox-close') closeLightbox();
      });
      document.getElementById('lightbox-prev').onclick = () => stepLightbox(-1);
      document.getElementById('lightbox-next').onclick = () => stepLightbox(1);
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeVideoModal();
        closeLightbox();
      }
      const lb = document.getElementById('photo-lightbox');
      if (lb && lb.classList.contains('is-open')) {
        if (e.key === 'ArrowLeft') stepLightbox(-1);
        if (e.key === 'ArrowRight') stepLightbox(1);
      }
    });
  }

  function openVideoModal(videoId) {
    const vm = document.getElementById('video-modal');
    const wrap = document.getElementById('video-modal-frame');
    if (!vm || !wrap) return;
    wrap.innerHTML = `<iframe src="https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen title="Concert recording"></iframe>`;
    vm.classList.add('is-open');
    vm.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeVideoModal() {
    const vm = document.getElementById('video-modal');
    const wrap = document.getElementById('video-modal-frame');
    if (!vm) return;
    vm.classList.remove('is-open');
    vm.setAttribute('aria-hidden', 'true');
    if (wrap) wrap.innerHTML = '';
    document.body.style.overflow = '';
  }

  function openLightbox(idx) {
    currentLightboxIdx = idx;
    updateLightboxContent();
    const lb = document.getElementById('photo-lightbox');
    if (!lb) return;
    lb.classList.add('is-open');
    lb.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function stepLightbox(delta) {
    const len = window.SITE_DATA.gallery.length;
    currentLightboxIdx = (currentLightboxIdx + delta + len) % len;
    updateLightboxContent();
  }

  function updateLightboxContent() {
    const item = window.SITE_DATA.gallery[currentLightboxIdx];
    const t = getT();
    if (!item) return;
    const img = document.getElementById('lightbox-img');
    const cap = document.getElementById('lightbox-caption');
    const dl = document.getElementById('lightbox-download');
    if (img) {
      img.src = item.src;
      img.alt = item.caption[currentLang];
    }
    if (cap) cap.textContent = `${currentLightboxIdx + 1} / ${window.SITE_DATA.gallery.length} — ${item.caption[currentLang]}`;
    if (dl) {
      dl.href = item.src;
      dl.textContent = t.media.download_hi;
    }
  }

  function closeLightbox() {
    const lb = document.getElementById('photo-lightbox');
    if (!lb) return;
    lb.classList.remove('is-open');
    lb.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  /* ------------------------------------------------------------------------
     SCROLL PROGRESS & EDITORIAL REVEALS
     ------------------------------------------------------------------------ */
  function initScrollEffects() {
    const bar = document.querySelector('.scroll-progress__bar');
    const header = document.getElementById('site-header');
    const onScroll = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      if (bar) {
        const progress = docH > 0 ? Math.min(1, Math.max(0, scrollTop / docH)) : 0;
        bar.style.transform = `scaleX(${progress})`;
      }
      if (header) {
        header.classList.toggle('is-scrolled', scrollTop > 24);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  function initReveals() {
    const els = document.querySelectorAll('.reveal:not(.is-visible)');
    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -36px 0px' }
    );
    els.forEach((el) => observer.observe(el));
  }

  /* ------------------------------------------------------------------------
     BOOTSTRAP
     ------------------------------------------------------------------------ */
  document.addEventListener('DOMContentLoaded', () => {
    ensureModals();
    renderChrome();
    applyTranslations();
    renderDynamicSections();
    initScrollEffects();
    initReveals();
  });
})();
