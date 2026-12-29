'use strict';

/**
 * Shared navigation drawer toggle and bilingual switcher binding.
 */
(function () {
  function initNav() {
    const navToggle = document.getElementById('nav-toggle');
    const siteNav = document.getElementById('site-nav');

    if (navToggle && siteNav) {
      navToggle.addEventListener('click', () => {
        const isOpen = siteNav.classList.toggle('is-open');
        navToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      });
    }

    document.querySelectorAll('[data-lang-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextLang = btn.getAttribute('data-lang-btn');
        if (window.ArogyavaniI18n) {
          window.ArogyavaniI18n.setLanguage(nextLang);
        }
      });
    });

    if (window.ArogyavaniI18n) {
      window.ArogyavaniI18n.applyTranslations(window.ArogyavaniI18n.getLanguage());
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initNav);
  } else {
    initNav();
  }
})();
