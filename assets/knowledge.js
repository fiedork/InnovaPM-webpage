(function () {
  'use strict';

  var toggle = document.querySelector('.kn-menu-toggle');
  var nav = document.getElementById('kn-navigation');
  if (toggle && nav) {
    function setOpen(open) {
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      nav.classList.toggle('is-open', open);
    }

    toggle.addEventListener('click', function () {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });

    nav.addEventListener('click', function (event) {
      if (event.target.closest('a')) setOpen(false);
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        toggle.focus();
      }
    });
  }

  var checklist = document.querySelector('[data-kn-checklist]');
  var scoreEl = document.querySelector('[data-kn-score]');
  var statusEl = document.querySelector('[data-kn-status]');
  if (checklist && scoreEl && statusEl) {
    var boxes = checklist.querySelectorAll('input[type="checkbox"]');
    function updateChecklist() {
      var checked = 0;
      boxes.forEach(function (box) {
        if (box.checked) checked += 1;
      });
      var total = boxes.length;
      scoreEl.textContent = checked + ' / ' + total;
      if (checked === 0) {
        statusEl.textContent = 'Zaznacz punkty spełnione w firmie przed startem projektu lub wdrożenia.';
      } else if (checked < Math.ceil(total * 0.5)) {
        statusEl.textContent = 'Wysokie ryzyko rozproszenia prac — warto zacząć od 7-dniowej diagnozy fazy zero.';
      } else if (checked < total) {
        statusEl.textContent = 'Dobra baza — brakujące punkty warto domknąć przed uruchomieniem budżetu i harmonogramu.';
      } else {
        statusEl.textContent = 'Komplet podstaw fazy zero — można bezpiecznie przejść do planu na 90 dni lub pilota.';
      }
    }

    checklist.addEventListener('change', updateChecklist);
    updateChecklist();
  }

  var printButtons = document.querySelectorAll('[data-kn-print]');
  printButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (typeof window.innovaTrack === 'function') {
        window.innovaTrack('cta_click', {
          cta_target: 'print_checklist',
          cta_location: btn.getAttribute('data-cta-location') || 'wiedza'
        });
      }
      if (typeof window.print === 'function') window.print();
    });
  });
})();
