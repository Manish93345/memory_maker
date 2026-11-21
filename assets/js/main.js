/**
 * Memory Maker 4K Videography — Main JavaScript Engine
 * Handles interactive quotation calculations, WhatsApp message formatting,
 * and smooth scroll reveal animations.
 */

(function () {
  'use strict';

  // --- 1. WhatsApp Configuration ---
  const WHATSAPP_NUMBER = '917992382506';

  // --- 2. Interactive Calculator State ---
  const packages = {
    'wedding-essential': { name: 'Wedding Essential', price: 31000, desc: 'Traditional video + stills, 30-sheet album, 220 photos' },
    'wedding-signature': { name: 'Wedding Signature', price: 51000, desc: 'Traditional + Cinematic, Candid, Drone, Teaser, Highlight, 40-sheet album' },
    'wedding-heirloom': { name: 'Wedding Heirloom', price: 71000, desc: 'Complete cinematic record, Tilak & Wedding Drone, 2 Invites, 2 LED screens, 50-sheet album' },
    'engagement': { name: 'Engagement Ceremony', price: 15000, desc: 'Half-day, Traditional video + stills, 15-sheet album, 90-110 photos' },
    'prewedding': { name: 'Pre-Wedding Shoot', price: 18000, desc: 'Cinema + Candid + Drone, 2-3 Reels, Teaser, 25-sheet album, 150 photos' },
    'birthday': { name: 'Birthday & Milestone', price: 12000, desc: 'Party cinematography & candid portraits, 4K reel, 60-80 edited photos' }
  };

  let currentPackageKey = 'wedding-signature';

  const basePackageButtons = document.querySelectorAll('[data-package]');
  const addonCheckboxes = document.querySelectorAll('.addon-input');
  const summaryPackageName = document.getElementById('calc-pkg-name');
  const summaryPackageDesc = document.getElementById('calc-pkg-desc');
  const summaryBasePrice = document.getElementById('calc-base-price');
  const summaryAddonsList = document.getElementById('calc-addons-list');
  const summaryTotal = document.getElementById('calc-total-display');
  const calcWhatsappBtn = document.getElementById('calc-whatsapp-btn');

  function formatINR(num) {
    return '₹ ' + num.toLocaleString('en-IN');
  }

  function updateCalculator() {
    const pkg = packages[currentPackageKey];
    if (!pkg) return;

    if (summaryPackageName) summaryPackageName.textContent = pkg.name;
    if (summaryPackageDesc) summaryPackageDesc.textContent = pkg.desc;
    if (summaryBasePrice) summaryBasePrice.textContent = formatINR(pkg.price);

    let addonsTotal = 0;
    const selectedAddons = [];

    addonCheckboxes.forEach(function (chk) {
      if (chk.checked) {
        const price = parseInt(chk.dataset.price, 10) || 0;
        const name = chk.dataset.name || chk.value;
        addonsTotal += price;
        selectedAddons.push({ name: name, price: price });
      }
    });

    // Render Addons in Summary List
    if (summaryAddonsList) {
      if (selectedAddons.length === 0) {
        summaryAddonsList.innerHTML = '<li style="color:var(--muted); font-style:italic;">No extra add-ons selected</li>';
      } else {
        summaryAddonsList.innerHTML = selectedAddons.map(function (a) {
          return '<li><span>+ ' + a.name + '</span><span>' + formatINR(a.price) + '</span></li>';
        }).join('');
      }
    }

    const grandTotal = pkg.price + addonsTotal;
    if (summaryTotal) summaryTotal.textContent = formatINR(grandTotal);

    // Update WhatsApp link target
    if (calcWhatsappBtn) {
      calcWhatsappBtn.onclick = function (e) {
        e.preventDefault();
        const clientDate = document.getElementById('calc-event-date') ? document.getElementById('calc-event-date').value : '';
        const clientNotes = document.getElementById('calc-client-notes') ? document.getElementById('calc-client-notes').value.trim() : '';

        let msg = 'Hello Memory Maker 4K Videography,\n';
        msg += 'I built a custom package on your website quotation calculator:\n\n';
        msg += '• Base Package: ' + pkg.name + ' (' + formatINR(pkg.price) + ')\n';
        
        if (selectedAddons.length > 0) {
          msg += '• Selected Add-ons:\n';
          selectedAddons.forEach(function (item) {
            msg += '   - ' + item.name + ' (' + formatINR(item.price) + ')\n';
          });
        } else {
          msg += '• Selected Add-ons: None\n';
        }

        msg += '• Estimated Total: ' + formatINR(grandTotal) + '\n';
        msg += '• Event Date: ' + (clientDate || 'To be decided') + '\n';
        if (clientNotes) {
          msg += '• Additional Details: ' + clientNotes + '\n';
        }
        msg += '\nPlease let me know your availability for these dates!';

        const url = 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(msg);
        window.open(url, '_blank');
      };
    }
  }

  // Event Listeners for Package Switching
  basePackageButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      basePackageButtons.forEach(function (b) { b.classList.remove('active'); });
      this.classList.add('active');
      currentPackageKey = this.dataset.package;
      updateCalculator();
    });
  });

  // Event Listeners for Addons
  addonCheckboxes.forEach(function (chk) {
    chk.addEventListener('change', updateCalculator);
  });

  // Initial Calculation Run
  updateCalculator();

  // --- 3. Quick Booking Form Handler ---
  const bookingForm = document.getElementById('f');
  if (bookingForm) {
    bookingForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const getVal = function (id) {
        const el = document.getElementById(id);
        return el ? el.value.trim() : '';
      };

      const name = getVal('n');
      const selectedPkg = getVal('p');
      const eventType = getVal('t') || 'Event';
      const eventDate = getVal('d') || 'To be decided';
      const notes = getVal('m') || '-';

      const message = 'Hello Memory Maker 4K Videography,\n' +
        'I would like to check availability and book dates:\n\n' +
        '• Name: ' + name + '\n' +
        '• Event Type: ' + eventType + '\n' +
        '• Package: ' + selectedPkg + '\n' +
        '• Event Date: ' + eventDate + '\n' +
        '• Details / Functions: ' + notes + '\n\n' +
        'Please confirm your team\'s availability!';

      const waUrl = 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(message);
      window.open(waUrl, '_blank');
    });
  }

  // --- 4. Scroll Reveal Observer ---
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!prefersReducedMotion && 'IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('on');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });

    document.querySelectorAll('.rv').forEach(function (el) {
      revealObserver.observe(el);
    });
  } else {
    document.querySelectorAll('.rv').forEach(function (el) {
      el.classList.add('on');
    });
  }

  // --- 5. Mobile Navigation Menu Toggle ---
  const navToggle = document.getElementById('nav-toggle');
  const mobileMenu = document.getElementById('mobile-menu');

  if (navToggle && mobileMenu) {
    navToggle.addEventListener('click', function () {
      const isOpen = mobileMenu.classList.toggle('open');
      navToggle.classList.toggle('active', isOpen);
      document.body.style.overflow = isOpen ? 'hidden' : '';
    });

    // Close mobile menu when clicking any nav link
    const mobileLinks = mobileMenu.querySelectorAll('.mobile-link');
    mobileLinks.forEach(function (link) {
      link.addEventListener('click', function () {
        mobileMenu.classList.remove('open');
        navToggle.classList.remove('active');
        document.body.style.overflow = '';
      });
    });

    // Close when window resized to desktop
    window.addEventListener('resize', function () {
      if (window.innerWidth >= 900) {
        mobileMenu.classList.remove('open');
        navToggle.classList.remove('active');
        document.body.style.overflow = '';
      }
    });
  }

})();
