(function (root) {
  'use strict';

  var STORAGE_KEY = 'innovapm_agent_ai_checklist_v1';

  var PILLARS = [
    {
      id: 'p1',
      title: '1. Kwalifikacja procesu — czy wdrożenie ma sens biznesowy?',
      items: [
        {
          id: 1,
          title: 'Potwierdzone wąskie gardło zasobów',
          desc: 'Wiemy, że dołożenie ludzi lub szybszej obsługi realnie poprawiłoby wynik procesu (np. skróciłoby kolejki, przyspieszyło reakcję na zgłoszenia, odciążyło specjalistów).',
          blocker: false
        },
        {
          id: 2,
          title: 'Spojrzenie na cały proces (end-to-end)',
          desc: 'Zmapowaliśmy przebieg pracy od wpływu sprawy do jej zamknięcia i oceniamy wpływ automatyzacji na cały proces, a nie na jeden wygodny fragment.',
          blocker: false
        },
        {
          id: 3,
          title: 'Zidentyfikowane wyjątki i powtarzalność',
          desc: 'Wiemy, jaki procent spraw da się ująć w powtarzalne reguły, a jakie przypadki niestandardowe wymagają decyzji eksperta lub obsługi ręcznej.',
          blocker: false
        },
        {
          id: 4,
          title: 'Świadoma decyzja: narzędzie gotowe czy budowa od zera',
          desc: 'Zweryfikowaliśmy, czy na rynku istnieją sprawdzone rozwiązania spełniające nasze wymagania, aby nie zamrażać budżetu na budowę autorskiego systemu tam, gdzie nie tworzy on przewagi.',
          blocker: false
        }
      ]
    },
    {
      id: 'p2',
      title: '2. Właścicielstwo i nadzór — kto jest „szefem” agenta?',
      items: [
        {
          id: 5,
          title: 'Umocowanie na poziomie zarządu',
          desc: 'Projekt ma jasnego sponsora decyzyjnego, określony priorytet w portfelu inicjatyw oraz zarezerwowany budżet na fazę pilotażu.',
          blocker: false
        },
        {
          id: 6,
          title: 'Właściciel biznesowy odpowiedzialny za wynik',
          desc: 'Za efekt wdrożenia odpowiada konkretny lider obszaru (operacje, obsługa, sprzedaż, finanse) rozliczany z wyniku biznesowego — nie wyłącznie IT ani zewnętrzny wykonawca.',
          blocker: true
        },
        {
          id: 7,
          title: 'Wyznaczony opiekun operacyjny agenta',
          desc: 'Wiadomo, która osoba na co dzień przegląda odchylenia, aktualizuje wytyczne i ma formalne prawo wstrzymać działanie narzędzia przy spadku jakości.',
          blocker: false
        },
        {
          id: 8,
          title: 'Plan zmiany ról i transferu kompetencji',
          desc: 'Zespół wie, jak zmieni się jego praca (przejście od powtarzalnych zadań do weryfikacji i spraw trudniejszych), a projekt od początku zakłada dokumentację i przekazanie wiedzy do firmy.',
          blocker: false
        }
      ]
    },
    {
      id: 'p3',
      title: '3. Dane, kontrola i bezpieczeństwo',
      items: [
        {
          id: 9,
          title: 'Jedno źródło prawdy dla danych i wiedzy',
          desc: 'Rozwiązaliśmy konflikty między systemami (np. CRM, ERP, dyski współdzielone) — wiadomo, które procedury, cenniki i rekordy są obowiązujące.',
          blocker: true
        },
        {
          id: 10,
          title: 'Warstwa kontrolna i rejestr decyzji',
          desc: 'Rozwiązanie zapisuje, na jakiej podstawie podjęło działanie lub przygotowało odpowiedź, pozwala audytować błędy i chroni przed nieautoryzowanymi poleceniami.',
          blocker: false
        },
        {
          id: 11,
          title: 'Nadzór człowieka i ścieżka szybkiego wycofania',
          desc: 'Zdefiniowano granice działania agenta oraz prostą procedurę przejęcia sprawy przez pracownika lub cofnięcia uprawnień bez zatrzymywania pracy firmy.',
          blocker: false
        },
        {
          id: 12,
          title: 'Higiena NDA, RODO i brak uzależnienia od jednego dostawcy',
          desc: 'Zasady ochrony danych wrażliwych są spisane przed testami, a architektura pozwala w przyszłości zmienić model lub dostawcę bez budowania procesu od nowa.',
          blocker: true
        }
      ]
    },
    {
      id: 'p4',
      title: '4. KPI, stopniowanie autonomii i ekonomia',
      items: [
        {
          id: 13,
          title: 'Model „praktykanta” (stopniowa autonomia)',
          desc: 'Zaczynamy od trybu wsparcia człowieka (szkice, klasyfikacja, ograniczone dostępy), a samodzielne decyzje uruchamiamy dopiero po potwierdzeniu jakości na wybranej klasie spraw.',
          blocker: false
        },
        {
          id: 14,
          title: 'Twarde KPI biznesowe i zmierzony stan wyjściowy',
          desc: 'Mamy punkt odniesienia sprzed startu (czas realizacji, koszt obsługi, liczba błędów, satysfakcja klienta) oraz mierzalny cel na koniec 4–8 tygodniowego pilotażu.',
          blocker: false
        },
        {
          id: 15,
          title: 'Kontrola zatoru decyzyjnego po stronie człowieka',
          desc: 'Mierzymy nie tylko skuteczność agenta, ale też odsetek eskalacji i czas, przez który sprawa czeka na akceptację pracownika — żeby nadzór nie zablokował całego zysku czasowego.',
          blocker: false
        },
        {
          id: 16,
          title: 'Realna ekonomia procesu i kryterium decyzji po pilocie',
          desc: 'Liczymy całkowity koszt zamkniętej sprawy (wdrożenie, licencje, użycie modeli, czas nadzoru) i z góry wiemy, jaki wynik oznacza decyzję: „skalujemy / korygujemy / zamykamy”.',
          blocker: false
        }
      ]
    }
  ];

  var ALL_ITEMS = PILLARS.reduce(function (acc, pillar) {
    return acc.concat(pillar.items);
  }, []);

  var TOTAL = ALL_ITEMS.length;

  var ITEM_BY_ID = ALL_ITEMS.reduce(function (acc, item) {
    acc[item.id] = item;
    return acc;
  }, Object.create(null));

  function normalizeCheckedIds(rawIds) {
    if (!Array.isArray(rawIds)) return [];
    var seen = Object.create(null);
    var out = [];
    for (var i = 0; i < rawIds.length; i += 1) {
      var id = rawIds[i];
      if (typeof id === 'number' && ITEM_BY_ID[id] && !seen[id]) {
        seen[id] = true;
        out.push(id);
      }
    }
    return out;
  }

  function parseState(raw) {
    var empty = { processName: '', checkedIds: [] };
    if (typeof raw !== 'string' || !raw) return empty;
    var parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (e) {
      return empty;
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return empty;
    }
    return {
      processName: typeof parsed.processName === 'string' ? parsed.processName : '',
      checkedIds: normalizeCheckedIds(parsed.checkedIds)
    };
  }

  function evaluate(checkedIds) {
    var validIds = normalizeCheckedIds(checkedIds);
    var score = validIds.length;
    var missingBlockers = ALL_ITEMS.filter(function (item) {
      return item.blocker && !validIds.includes(item.id);
    });

    if (score === 0) {
      return {
        score: score,
        missingBlockers: missingBlockers,
        tone: 'idle',
        pill: 'Oczekuje na ocenę',
        heading: 'Zaznacz spełnione kryteria powyżej',
        text: 'Przejście wszystkich 16 punktów zajmuje ok. 5–10 minut. Zwróć szczególną uwagę na 3 punkty oznaczone jako „Warunek STOP” — ich brak blokuje bezpieczne przejście do pilotażu niezależnie od ogólnej sumy punktów.'
      };
    }

    if (score <= 7) {
      return {
        score: score,
        missingBlockers: missingBlockers,
        tone: 'stop',
        pill: 'STOP — za wcześnie na pilotaż',
        heading: 'STOP — najpierw porządki w 7-dniowej diagnozie fazy zero',
        text: 'Uruchomienie budżetu wdrożeniowego w tym stanie niemal zawsze kończy się poprawkami zakresu, sporami o odpowiedzialność i przestojami. Zanim wybierzesz narzędzie, uporządkuj proces, źródło danych i role w krótkiej diagnozie fazy zero.'
      };
    }

    if (missingBlockers.length > 0) {
      return {
        score: score,
        missingBlockers: missingBlockers,
        tone: 'stop',
        pill: 'STOP — brak warunku krytycznego',
        heading: 'STOP (warunek blokujący) — wstrzymaj start mimo liczby punktów',
        text: 'Masz już solidny fundament w części obszarów, ale brak co najmniej jednego warunku krytycznego (właściciel biznesowy, jedno źródło prawdy lub NDA/RODO) oznacza wysokie ryzyko, że projekt nie przejdzie z testów do codziennej pracy. Domknij wskazane punkty przed uruchomieniem pilota.'
      };
    }

    if (score <= 13) {
      return {
        score: score,
        missingBlockers: missingBlockers,
        tone: 'warn',
        pill: 'WARUNKOWO — domknij luki',
        heading: 'WARUNKOWO — kluczowe fundamenty są, ale warto domknąć brakujące punkty',
        text: 'Wszystkie 3 warunki krytyczne są spełnione. Zanim jednak podpiszesz umowę wdrożeniową, uzupełnij brakujące kryteria (szczególnie stan wyjściowy KPI, opiekuna operacyjnego lub reguły eskalacji), aby uniknąć ukrytych kosztów w trakcie pilotażu.'
      };
    }

    return {
      score: score,
      missingBlockers: missingBlockers,
      tone: 'go',
      pill: 'GO — gotowość do pilotażu',
      heading: 'GO — proces jest gotowy na kontrolowany pilotaż (4–8 tyg.)',
      text: 'Spełniasz kryteria nadzoru, bezpieczeństwa i mierzalności. Możesz bezpiecznie uruchomić pilotaż PoC/MVP w modelu „praktykanta” (stopniowa autonomia) z jasno określonym progiem decyzji o skalowaniu po 4–8 tygodniach.'
    };
  }

  function formatDate(date) {
    var target = date instanceof Date ? date : new Date();
    return new Intl.DateTimeFormat('pl-PL', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    }).format(target);
  }

  function buildSummary(params) {
    var opts = params && typeof params === 'object' ? params : {};
    var validIds = normalizeCheckedIds(opts.checkedIds);
    var evalResult = evaluate(validIds);
    var rawName = typeof opts.processName === 'string' ? opts.processName.trim() : '';
    var processLabel = rawName || '(nie podano)';
    var dateLabel = typeof opts.dateLabel === 'string' && opts.dateLabel
      ? opts.dateLabel
      : formatDate(new Date());
    var unchecked = ALL_ITEMS.filter(function (item) {
      return !validIds.includes(item.id);
    });

    var lines = [
      'CHECKLISTA GOTOWOŚCI PROCESU POD AGENTA AI — InnovaPM',
      'Data oceny: ' + dateLabel,
      'Oceniany proces: ' + processLabel,
      'Wynik: ' + evalResult.score + ' / ' + TOTAL,
      'Status gotowości: ' + evalResult.pill,
      ''
    ];

    if (evalResult.missingBlockers.length > 0) {
      lines.push('Niespełnione warunki blokujące (STOP):');
      evalResult.missingBlockers.forEach(function (blocker) {
        lines.push('- [STOP] Punkt ' + blocker.id + ': ' + blocker.title);
      });
    }

    var nonBlockerUnchecked = unchecked.filter(function (item) {
      return !item.blocker;
    });

    if (nonBlockerUnchecked.length > 0) {
      if (evalResult.missingBlockers.length > 0) {
        lines.push('');
      }
      lines.push('Pozostałe punkty do domknięcia przed pilotażem:');
      nonBlockerUnchecked.forEach(function (item) {
        lines.push('- Punkt ' + item.id + ': ' + item.title);
      });
    } else if (unchecked.length === 0) {
      lines.push('Wszystkie 16 kryteriów zostało spełnionych.');
    }

    lines.push('', 'Źródło: innova.pm/know-how/checklista-agent-ai/');
    return lines.join('\n');
  }

  root.InnovaChecklistCore = {
    PILLARS: PILLARS,
    STORAGE_KEY: STORAGE_KEY,
    TOTAL: TOTAL,
    parseState: parseState,
    evaluate: evaluate,
    buildSummary: buildSummary,
    formatDate: formatDate
  };

  if (typeof document === 'undefined') return;

  function initChecklist() {
    var section = document.getElementById('checklista-agent-ai');
    if (!section) return;

    var core = root.InnovaChecklistCore;
    var pillarsContainer = document.getElementById('ipm-ckl-pillars');
    var processInput = document.getElementById('ipm-ckl-process');
    var dateEl = document.getElementById('ipm-ckl-date');
    var scoreTop = document.getElementById('ipm-ckl-score-top');
    var scoreBottom = document.getElementById('ipm-ckl-score-bottom');
    var pillTop = document.getElementById('ipm-ckl-pill-top');
    var pillBottom = document.getElementById('ipm-ckl-pill-bottom');
    var progressFill = document.getElementById('ipm-ckl-progress');
    var verdictBox = document.getElementById('ipm-ckl-verdict');
    var verdictHeading = document.getElementById('ipm-ckl-verdict-heading');
    var verdictText = document.getElementById('ipm-ckl-verdict-text');
    var blockersBox = document.getElementById('ipm-ckl-blockers');
    var blockersList = document.getElementById('ipm-ckl-blockers-list');
    var printBtn = document.getElementById('ipm-ckl-print');
    var copyBtn = document.getElementById('ipm-ckl-copy');
    var resetBtn = document.getElementById('ipm-ckl-reset');

    if (!pillarsContainer) return;

    var hasStarted = false;

    var allItems = core.PILLARS.reduce(function (acc, pillar) {
      return acc.concat(pillar.items);
    }, []);

    function trackChecklistEvent(eventName) {
      if (typeof window.innovaTrack !== 'function') return;
      var evalResult = core.evaluate(state.checkedIds);
      window.innovaTrack(eventName, {
        score: evalResult.score,
        stop_missing: evalResult.missingBlockers.length
      });
    }

    function fallbackCopy(text) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '0';
      ta.style.left = '0';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      var copied = false;
      try {
        ta.focus({ preventScroll: true });
        ta.select();
        copied = document.execCommand('copy');
      } catch (e) {
        copied = false;
      }
      document.body.removeChild(ta);
      return copied;
    }

    function loadState() {
      try {
        return core.parseState(window.localStorage.getItem(core.STORAGE_KEY));
      } catch (e) {
        return { processName: '', checkedIds: [] };
      }
    }

    function saveState() {
      try {
        window.localStorage.setItem(core.STORAGE_KEY, JSON.stringify(state));
      } catch (e) {
        // Ignore storage errors (e.g. private mode or blocked cookies)
      }
    }

    function updateItemClasses(li, isChecked, isBlocker) {
      li.classList.toggle('is-checked', isChecked);
      if (isBlocker) {
        li.classList.toggle('is-blocker-checked', isChecked);
        li.classList.toggle('is-blocker-unchecked', !isChecked);
      }
    }

    function toggleItem(id, checked) {
      if (checked) {
        if (!state.checkedIds.includes(id)) state.checkedIds.push(id);
      } else {
        state.checkedIds = state.checkedIds.filter(function (x) {
          return x !== id;
        });
      }

      if (checked && !hasStarted) {
        hasStarted = true;
        trackChecklistEvent('checklist_start');
      }

      var item = allItems.find(function (entry) {
        return entry.id === id;
      });
      var li = pillarsContainer.querySelector('.ipm-ckl-item[data-item-id="' + id + '"]');
      if (li && item) {
        updateItemClasses(li, checked, item.blocker);
      }

      saveState();
      updateSummary();
    }

    function renderPillars() {
      pillarsContainer.textContent = '';

      core.PILLARS.forEach(function (pillar) {
        var pillarEl = document.createElement('div');
        pillarEl.className = 'ipm-ckl-pillar';
        pillarEl.setAttribute('data-pillar-id', pillar.id);

        var header = document.createElement('div');
        header.className = 'ipm-ckl-pillar__header';

        var title = document.createElement('h2');
        title.className = 'ipm-ckl-pillar__title';
        title.textContent = pillar.title;

        var count = document.createElement('span');
        count.className = 'ipm-ckl-pillar__count';
        count.id = 'ipm-ckl-count-' + pillar.id;
        count.textContent = '0 / ' + pillar.items.length;

        header.appendChild(title);
        header.appendChild(count);

        var list = document.createElement('ul');
        list.className = 'ipm-ckl-items';

        pillar.items.forEach(function (item) {
          var isChecked = state.checkedIds.includes(item.id);
          var li = document.createElement('li');
          li.className = 'ipm-ckl-item';
          li.setAttribute('data-item-id', String(item.id));
          updateItemClasses(li, isChecked, item.blocker);

          var label = document.createElement('label');
          label.className = 'ipm-ckl-item__label';
          label.setAttribute('for', 'ipm-ckl-cb-' + item.id);

          var checkbox = document.createElement('input');
          checkbox.type = 'checkbox';
          checkbox.className = 'ipm-ckl-checkbox';
          checkbox.id = 'ipm-ckl-cb-' + item.id;
          checkbox.setAttribute('data-id', String(item.id));
          checkbox.checked = isChecked;
          checkbox.addEventListener('change', function () {
            toggleItem(item.id, checkbox.checked);
          });

          var body = document.createElement('span');
          body.className = 'ipm-ckl-item__body';

          var head = document.createElement('span');
          head.className = 'ipm-ckl-item__head';

          var itemTitle = document.createElement('span');
          itemTitle.className = 'ipm-ckl-item__title';
          itemTitle.textContent = item.id + '. ' + item.title;
          head.appendChild(itemTitle);

          if (item.blocker) {
            var tag = document.createElement('span');
            tag.className = 'ipm-ckl-blocker-tag';
            tag.textContent = 'Warunek STOP';
            head.appendChild(tag);
          }

          var desc = document.createElement('span');
          desc.className = 'ipm-ckl-item__desc';
          desc.textContent = item.desc;

          body.appendChild(head);
          body.appendChild(desc);

          label.appendChild(checkbox);
          label.appendChild(body);
          li.appendChild(label);
          list.appendChild(li);
        });

        pillarEl.appendChild(header);
        pillarEl.appendChild(list);
        pillarsContainer.appendChild(pillarEl);
      });
    }

    function updateSummary() {
      var evalResult = core.evaluate(state.checkedIds);
      var pct = Math.round((evalResult.score / core.TOTAL) * 100);

      core.PILLARS.forEach(function (pillar) {
        var count = pillar.items.filter(function (item) {
          return state.checkedIds.includes(item.id);
        }).length;
        var badge = document.getElementById('ipm-ckl-count-' + pillar.id);
        if (badge) badge.textContent = count + ' / ' + pillar.items.length;
      });

      if (scoreTop) scoreTop.textContent = String(evalResult.score);
      if (scoreBottom) scoreBottom.textContent = String(evalResult.score);

      if (progressFill) {
        progressFill.style.width = pct + '%';
        progressFill.className = 'ipm-ckl-progress-fill' + (evalResult.tone !== 'idle' ? ' is-' + evalResult.tone : '');
      }

      [pillTop, pillBottom].forEach(function (el) {
        if (!el) return;
        el.textContent = evalResult.pill;
        el.className = 'ipm-ckl-pill is-' + evalResult.tone;
      });

      if (verdictBox) {
        verdictBox.className = 'ipm-ckl-verdict' + (evalResult.tone !== 'idle' ? ' is-' + evalResult.tone : '');
      }
      if (verdictHeading) verdictHeading.textContent = evalResult.heading;
      if (verdictText) verdictText.textContent = evalResult.text;

      if (blockersBox && blockersList) {
        blockersList.textContent = '';
        if (evalResult.score > 0 && evalResult.missingBlockers.length > 0) {
          evalResult.missingBlockers.forEach(function (blocker) {
            var li = document.createElement('li');
            var strong = document.createElement('strong');
            strong.textContent = 'Punkt ' + blocker.id + ': ';
            li.appendChild(strong);
            li.appendChild(document.createTextNode(blocker.title));
            blockersList.appendChild(li);
          });
          blockersBox.classList.add('is-visible');
        } else {
          blockersBox.classList.remove('is-visible');
        }
      }
    }

    var state = loadState();

    if (dateEl) {
      dateEl.textContent = 'Data oceny: ' + core.formatDate(new Date());
    }

    if (processInput) {
      processInput.value = state.processName;
      processInput.addEventListener('input', function () {
        state.processName = processInput.value;
        saveState();
      });
    }

    renderPillars();
    updateSummary();

    window.addEventListener('afterprint', function () {
      document.body.classList.remove('ipm-ckl-printing');
    });

    if (printBtn) {
      printBtn.addEventListener('click', function () {
        trackChecklistEvent('checklist_print');
        document.body.classList.add('ipm-ckl-printing');
        window.print();
      });
    }

    if (copyBtn) {
      var originalCopyText = copyBtn.textContent;
      var copyTimer = null;

      var showCopiedFeedback = function () {
        copyBtn.textContent = 'Skopiowano podsumowanie ✓';
        if (copyTimer) clearTimeout(copyTimer);
        copyTimer = setTimeout(function () {
          copyBtn.textContent = originalCopyText;
          copyTimer = null;
        }, 2200);
      };

      copyBtn.addEventListener('click', function () {
        var summary = core.buildSummary({
          processName: state.processName,
          checkedIds: state.checkedIds,
          dateLabel: core.formatDate(new Date())
        });
        trackChecklistEvent('checklist_copy');

        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard.writeText(summary).then(showCopiedFeedback, function () {
            if (fallbackCopy(summary)) showCopiedFeedback();
          });
        } else if (fallbackCopy(summary)) {
          showCopiedFeedback();
        }
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        trackChecklistEvent('checklist_reset');
        state.checkedIds = [];
        state.processName = '';
        if (processInput) processInput.value = '';
        saveState();
        renderPillars();
        updateSummary();
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initChecklist);
  } else {
    initChecklist();
  }
})(typeof window !== 'undefined' ? window : globalThis);
