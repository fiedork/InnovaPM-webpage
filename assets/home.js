(function () {
  'use strict';

  var EN = {
    'nav.for_whom': 'For Whom',
    'nav.services': 'Services',
    'nav.cooperation': 'Cooperation',
    'nav.process': 'How We Work',
    'nav.case_studies': 'Implementations',
    'nav.about_me': 'About Me',
    'nav.faq': 'FAQ',
    'nav.blog': 'Know-how',
    'nav.checklist': 'AI agent checklist',
    'nav.cta': 'Book a free 30-min consultation',
    'nav.cross_media': 'Cross-media',
    'nav.cross_media_mobile': 'Cross-media campaigns',
    'cta.label': 'Free initial consultation',
    'cta.uslugi.title': 'Not sure which service fits?',
    'cta.uslugi.copy': 'In a 30-minute initial consultation, we will identify the area worth starting with.',
    'cta.wdrozenia.title': 'Want to achieve a similar outcome?',
    'cta.wdrozenia.copy': 'Let us discuss your case and agree on a first step.',
    'cta.faq.title': 'Have another question?',
    'cta.faq.copy': 'I will answer it during a short, free 30-minute initial consultation.',
    'media.label': 'ANOTHER AREA OF INNOVAPM',
    'media.title': 'Advertising and media campaigns',
    'media.copy': 'Looking for ways to promote your business? Explore ZPR radio, digital, print and special projects.',
    'media.link': 'Explore cross-media campaigns →',
    'media.footer_label': 'InnovaPM business lines',
    'media.footer_advisory': 'Strategy and technology advisory',
    'nav.lang_btn': 'PL',
    'nav.lang_mobile': 'Switch to Polish',
    'nav.lang_aria': 'Switch to Polish',
    'skip': 'Skip to content',

    'hero.eyebrow_1': 'InnovaPM — Innovation in the Service of Strategy.',
    'hero.eyebrow_2': 'Delivered.',
    'hero.h1_1': 'Strategic advisory, technology and AI implementation for SMEs',
    'hero.h1_2': 'From diagnosis to a 90-day action roadmap.',
    'hero.lead': 'Project chaos, tech debt, or AI pressure without results? I help structure priorities and delivery — from a free 30-minute initial consultation and a 7-day diagnosis to a 90-day action roadmap with measurable KPIs.',
    'hero.cta_primary': 'Book a free 30-min consultation',
    'hero.cta_secondary': 'See implementation examples',
    'hero.trust1': '30-min initial consultation',
    'hero.trust2': 'Real implementation instead of big promises',
    'hero.trust3': 'Capability transfer to your team',
    'hero.plan_unit': 'Week',
    'hero.card1_title': 'Diagnosis (7 days)',
    'hero.card1_desc': 'priorities and blockers',
    'hero.card2_title': 'Plan (90 days)',
    'hero.card2_desc': 'action roadmap and KPIs',
    'hero.card3_title': 'Pilot (4–8 wk.)',
    'hero.card3_desc': 'implementation, not a report',

    'metrics.s1_val': '20+',
    'metrics.s1_lbl': 'years in strategic projects',
    'metrics.s2_val': 'PLN 3M',
    'metrics.s2_lbl': 'funding secured in a RES R&D portfolio (anonymized case)',
    'metrics.s3_val': '4–8 wk.',
    'metrics.s3_lbl': 'to first pilot outcomes (depending on scope and data)',
    'metrics.s4_val': '-25%',
    'metrics.s4_lbl': 'fewer failures in an anonymized predictive rollout',

    'for_whom.eyebrow': 'For whom',
    'for_whom.title': "For companies that know they must change—but don't want another slide deck.",
    'for_whom.text': 'I work with SME owners and leadership when you need practical help structuring decisions, technology, projects, and capabilities.',
    'for_whom.pain1': 'Strategic projects scatter across operations, IT, and sales',
    'for_whom.pain2': 'The team hears about AI but lacks safe use cases with ROI',
    'for_whom.pain3': 'Products and services stall between idea and market',
    'for_whom.pain4': 'Data, processes, and tools grow faster than control over them',
    'sectors.eyebrow': 'Selected industries',
    'sectors.i1': 'Industry & manufacturing',
    'sectors.i2': 'Energy & renewables',
    'sectors.i3': 'Finance',
    'sectors.i4': 'B2B services',

    'services.eyebrow': 'Services',
    'services.title': 'Services',
    'services.intro': 'Scope is set after diagnosis. I usually combine strategy, technology, and capabilities—real change rarely sits in a single silo.',
    'services.s1_title': 'InnovaPM Strategy+',
    'services.s1_sub': 'Strategy consulting and PMO',
    'services.s1_text': 'Growth strategy, initiative portfolio, PMO/P3O, product management, and effectiveness metrics.',
    'services.s1_b1': 'strategy and data-potential audit',
    'services.s1_b2': 'project prioritization',
    'services.s1_b3': '90-day implementation roadmap',
    'services.s2_title': 'InnovaPM Digital Leap',
    'services.s2_sub': 'Process automation and AI implementation',
    'services.s2_text': 'Process review, IT architecture, automation, and secure AI rollouts.',
    'services.s2_b1': 'process map and technical debt view',
    'services.s2_b2': 'AI tool PoC/MVP',
    'services.s2_b3': 'data-handling standards',
    'services.s2_link': 'Check if your process is ready for an AI agent (in Polish)',
    'services.s3_title': 'InnovaPM Financial Boost',
    'services.s3_sub': 'Innovation grants and R&D tax relief',
    'services.s3_text': 'Grants, FENG, SMART Path, DigIT, and R&D tax relief.',
    'services.s3_b1': 'project eligibility screening',
    'services.s3_b2': 'application documentation',
    'services.s3_b3': 'R&D effect settlement',
    'services.s4_title': 'InnovaPM Competence360',
    'services.s4_sub': 'AI and PM training, interim management',
    'services.s4_text': 'Training programs and interim management for teams driving change.',
    'services.s4_b1': 'AI and PM workshops',
    'services.s4_b2': 'competency gap diagnosis',
    'services.s4_b3': 'knowledge transfer to your team',

    'process.eyebrow': 'How we work',
    'process.title': 'From the first conversation to handing over capabilities.',
    'process.text': 'The model is simple: understand the problem quickly, choose the strongest leverage point, implement, measure, and leave the team able to keep going.',
    'process.h1': 'short decision cycles',
    'process.h2': 'outcome metrics defined upfront',
    'process.h3': 'documentation and knowledge transfer',
    'process.st1_title': 'Diagnosis (up to 7 days)',
    'process.st1_text': 'After the consultation, we agree on a start date and scope. I review available documents and interview the team to assess the current state, then we set priorities together. We plan seven days for this step from the agreed start date.',
    'process.st2_title': '90-day action roadmap',
    'process.st2_text': 'You get a 90-day action map: scope, owners, schedule, target metrics, and a recommended cooperation model (timeline depends on organization size and team availability).',
    'process.st3_title': 'Pilot or rollout (typically 4–8 weeks to first effects)',
    'process.st3_text': 'I work iteratively with your team—launching a PoC/MVP or leading end-to-end transformation. Time to first pilot outcomes depends on agreed scope and data readiness.',
    'process.st4_title': 'Handover',
    'process.st4_text': 'We close outcomes, document the process, and transfer skills so the organization can run independently.',

    'coop.eyebrow': 'Cooperation',
    'coop.title': 'Forms of Cooperation',
    'coop.subtitle': 'Flexible models aligned with your goals—from projects to interim leadership support.',
    'coop.b2b_title': 'B2B Agreement',
    'coop.b2b_desc': 'Scope alignment, proposal, contract, and delivery. Billing by hourly rate or fixed fee, with focus on fast priorities and full transparency.',
    'coop.interim_title': 'Interim Management',
    'coop.interim_desc': 'Temporary coverage of a capability gap in a diagnose–execute–handover model. Success-fee billing possible on selected projects.',
    'coop.principles_title': 'How I work',
    'coop.p1': 'Clear scope, schedule, and accountability',
    'coop.p2': 'Iterative work with your team',
    'coop.p3': 'Measured outcomes and transparency',
    'coop.p4': 'Capability transfer into the organization',
    'coop.p5': 'One-off investment instead of long-term fixed overhead',
    'coop.p6': 'Practical knowledge—no corporate buzzwords',

    'cases.eyebrow': 'Implementations',
    'cases.title': 'Implementations and References',
    'cases.intro': 'Examples below illustrate anonymized advisory and implementation engagements: faster response, quicker commercialization, and an organized innovation portfolio.',
    'cases.disclaimer': 'The examples describe the scope and results of individual projects. The summaries omit client identities, project dates and full measurement methods.',
    'cases.before': 'Before',
    'cases.after': 'After',
    'cases.c1_title': 'First-line technical support automation',
    'cases.c1_before': 'Technical inquiry response took up to 24h. Complex tickets went straight to engineers, with no shared knowledge base or triage workflow.',
    'cases.c1_after': 'Mapped recurring requests, structured the knowledge base, and rolled out first-line automation. Response time dropped to minutes, customer satisfaction rose by 40%, and failure rate fell by 25%.',
    'cases.c1_quote': '“Automation and a proactive approach changed the rules in our industry.”',
    'cases.c1_author': 'Owner, trade and service company',
    'cases.c1_link': 'Assess a similar process in your company (in Polish)',
    'cases.c1_limit': 'The work covered ticket mapping, the knowledge base and first-line support automation. The summary gives changes in satisfaction and failure rates without an observation period or measurement method.',
    'cases.c1_stat_val': '+40%',
    'cases.c1_stat_lbl': 'customer satisfaction',
    'cases.c2_title': 'Faster commercialization of a SaaS product',
    'cases.c2_before': 'R&D had a strong concept, but lacked a defined target customer, priorities, go-to-market path, and product owner.',
    'cases.c2_after': 'Defined initial MVP scope, sequencing, and validation metrics. The team adopted a product management workflow, launched the MVP in 3 months, and started acquiring first customers.',
    'cases.c2_quote': '“We are scaling more confidently and faster than ever.”',
    'cases.c2_author': 'CEO, SaaS start-up',
    'cases.c2_limit': 'The work covered the target segment, MVP development and the product management process. The reported three months refer to preparing the MVP. The summary omits project dates and customer counts.',
    'cases.c2_stat_val': '3 months',
    'cases.c2_stat_lbl': 'to a ready MVP',
    'cases.c3_title': 'PMO and R&D portfolio funding in renewables',
    'cases.c3_before': 'Innovation projects started ad hoc without a shared portfolio, owners, or decision cadence. Grant applications stalled in documentation.',
    'cases.c3_after': 'Built a central PMO, prioritized the portfolio, and structured application and settlement workflows—securing PLN 3 million in R&D financing.',
    'cases.c3_quote': '“We launched key projects that had been stuck.”',
    'cases.c3_author': 'COO, renewable energy company',
    'cases.c3_limit': 'The work covered PMO setup, R&D portfolio prioritisation and the grant application and settlement process. The summary reports PLN 3 million in funding secured. It omits the funding scheme and the status of disbursement.',
    'cases.c3_stat_val': 'PLN 3M',
    'cases.c3_stat_lbl': 'funding for key R&D projects',

    'about.eyebrow': 'About Me',
    'about.title': 'Krzysztof Fiedorowicz',
    'about.p1': 'I am the founder of InnovaPM, an innovation manager and digital transformation practitioner with over 20 years of experience in strategic projects, PMO, technology rollouts, AI, and automation.',
    'about.p2': 'I have helped private and public organizations build growth strategies, structure innovation portfolios, commercialize products, and streamline project delivery across industry, energy, finance, and IT.',
    'about.p3': 'I combine business and technology perspectives: I do not just advise, I actively participate in implementation—focusing on measurable outcomes, data security, and capability transfer to your team.',
    'about.linkedin': 'View profile on LinkedIn',

    'faq.eyebrow': 'FAQ',
    'faq.title': 'Frequently Asked Questions',
    'faq.intro': 'The initial consultation helps quickly assess whether it makes sense to go further and which cooperation format fits best.',
    'faq.q1': 'What is the scope of InnovaPM services?',
    'faq.a1': 'Strategic and technology advisory, PMO, product management, digital transformation, AI implementations, innovation funding, and team capability building — integrated into a coherent implementation plan.',
    'faq.q2': 'Which industries do you have experience in?',
    'faq.a2': 'Particularly industry, energy, finance, and B2B services. The methodologies are practical and apply across SME sectors.',
    'faq.q3': 'How does billing work? Is payment for results possible?',
    'faq.a3': 'Standard B2B contract: hourly rate or fixed fee. On projects with clearly defined KPIs, a success-fee component can be agreed.',
    'faq.q4': 'What is interim management?',
    'faq.a4': 'Temporarily stepping into a key leadership role for transformation, a critical project, or a capability gap — in a diagnose–execute–handover model.',
    'faq.q5': 'Do you run pilot projects (PoC/MVP)?',
    'faq.a5': 'Yes. I recommend starting with an audit and pilot to validate outcomes at limited risk before broader rollout; first pilot effects typically take 4–8 weeks depending on scope and data readiness.',
    'faq.q6': 'How do you handle data security?',
    'faq.a6': 'NDA, GDPR compliance, vetted tools, clear access rules, and minimizing exposure of sensitive data. Security audits on request.',
    'faq.q7': 'How do we start working together?',
    'faq.a7': 'With a free 30-minute initial consultation via the form, LinkedIn, or phone. We review priorities and decide whether to proceed to a 7-day diagnosis and a 90-day action roadmap.',
    'faq.q8': 'How long does a typical project take?',
    'faq.a8': 'We plan seven days for diagnosis from the agreed start. First pilot outcomes can typically be assessed after 4–8 weeks, depending on scope and data. A full transformation can take several months. We agree on the schedule individually.',
    'faq.q9': 'Do you run training for leadership and teams?',
    'faq.a9': 'Yes — workshops and programs in PM, product management, AI, and digital transformation, online or on-site, tailored to your team.',

    'blog.eyebrow': 'Know-how',
    'blog.title': 'Know-how',
    'blog.intro': 'Practical materials on strategy, technology, AI, and project management — InnovaPM publications on LinkedIn.',
    'blog.type': 'Presentation',
    'blog.p1': 'Phase Zero Diagnostics — A Guide to Implementing Organizational Change',
    'blog.p2': 'A Practical Guide to Implementing AI Tools in SMEs',
    'blog.open': 'Open material on LinkedIn',
    'blog.more': 'See more on LinkedIn',
    'ckl.teaser_eyebrow': 'Interactive tool',
    'ckl.teaser_title': 'AI agent checklist: is your process ready? (PL)',
    'ckl.teaser_btn': 'Check in 10 minutes →',

    'contact.eyebrow': 'Contact',
    'contact.title': "Let's discuss priorities for the next 90 days",
    'contact.subtitle': 'Complete the short form. Within 24 hours, you will receive a proposed time and scope for a free 30-minute initial consultation.',
    'contact.name_lbl': 'Full name',
    'contact.name_ph': 'John Smith',
    'contact.email_lbl': 'E-mail',
    'contact.email_ph': 'john@company.com',
    'contact.challenge_lbl': 'Conversation priority',
    'contact.ch_default': 'Select area',
    'contact.ch1': 'Strategy and PMO',
    'contact.ch2': 'Digital transformation and AI',
    'contact.ch3': 'Grants and funding',
    'contact.ch4': 'Training and competencies',
    'contact.ch5': 'Other',
    'contact.ch6': 'Interim management',
    'contact.company_lbl': 'Company',
    'contact.phone_lbl': 'Phone',
    'contact.phone_ph': '+48 608 103 902',
    'contact.optional': 'optional',
    'contact.rodo': 'I consent to contact regarding this inquiry. Data will be used solely to respond.',
    'contact.privacy_link': 'Privacy Policy',
    'contact.submit': 'Request a consultation slot',
    'contact.submitting': 'Sending...',
    'contact.reassurance': 'No obligation. Reply within 24 hours, or email directly:',
    'contact.consent_err': 'Consent required — please confirm contact consent to send your inquiry.',
    'contact.success': 'Message sent. Thank you — I will reply within 24 hours with proposed consultation times.',
    'contact.error': 'Could not send the form. Your entries were kept — please try again or write to krzysztof@innova.pm.',

    'footer.copy': '2026 InnovaPM. All rights reserved.',
    'footer.tagline': 'Strategy. Technology. Delivery.',
    'footer.privacy': 'InnovaPM (Krzysztof Fiedorowicz) processes personal data from the contact form solely to respond to inquiries and schedule consultations, in accordance with GDPR. You may request access, correction, or deletion of your data by writing to krzysztof@innova.pm.',
    'footer.cookies': 'Cookie settings',

    'cookie.title': 'Privacy and cookies',
    'cookie.body': 'We use cookies and analytics tools (Google Analytics 4) to measure traffic and improve the site. More in the',
    'cookie.privacy_link': 'Privacy Policy',
    'cookie.reject': 'Essential only',
    'cookie.accept': 'Accept'
  };

  var PL = {};
  var initialized = false;

  function capturePolishDefaults() {
    if (initialized) return;
    initialized = true;
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      PL[el.getAttribute('data-i18n')] = el.textContent;
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) {
      PL['ph:' + el.getAttribute('data-i18n-placeholder')] = el.getAttribute('placeholder') || '';
    });
    document.querySelectorAll('[data-i18n-aria]').forEach(function (el) {
      PL['aria:' + el.getAttribute('data-i18n-aria')] = el.getAttribute('aria-label') || '';
    });
  }

  function currentLang() {
    return document.documentElement.lang === 'en' ? 'en' : 'pl';
  }

  function applyLanguage(lang) {
    capturePolishDefaults();
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem('innovapm-lang', lang);
    } catch (e) {
      // Ignore blocked storage.
    }

    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      var value = lang === 'en' ? EN[key] : PL[key];
      if (typeof value === 'string') el.textContent = value;
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) {
      var key = el.getAttribute('data-i18n-placeholder');
      var value = lang === 'en' ? EN[key] : PL['ph:' + key];
      if (typeof value === 'string') el.setAttribute('placeholder', value);
    });

    document.querySelectorAll('[data-i18n-aria]').forEach(function (el) {
      var key = el.getAttribute('data-i18n-aria');
      var value = lang === 'en' ? EN[key] : PL['aria:' + key];
      if (typeof value === 'string') el.setAttribute('aria-label', value);
    });

    var challenge = document.getElementById('challenge');
    if (challenge) {
      challenge.querySelectorAll('option[data-i18n]').forEach(function (opt) {
        if (opt.value !== '') opt.value = opt.textContent;
      });
    }

    syncMenuLabel();
  }

  var menuToggle = document.getElementById('mobile-menu-toggle');
  var mobileMenu = document.getElementById('mobile-menu');
  var iconOpen = document.getElementById('menu-icon-open');
  var iconClose = document.getElementById('menu-icon-close');

  function syncMenuLabel() {
    if (!menuToggle || !mobileMenu) return;
    var isOpen = !mobileMenu.hidden;
    var en = currentLang() === 'en';
    menuToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    menuToggle.setAttribute('aria-label', en
      ? (isOpen ? 'Close menu' : 'Open menu')
      : (isOpen ? 'Zamknij menu' : 'Otwórz menu'));
  }

  function setMenuOpen(open) {
    if (!menuToggle || !mobileMenu) return;
    mobileMenu.hidden = !open;
    if (iconOpen) iconOpen.classList.toggle('hidden', open);
    if (iconClose) iconClose.classList.toggle('hidden', !open);
    syncMenuLabel();
  }

  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener('click', function () {
      setMenuOpen(mobileMenu.hidden);
    });

    mobileMenu.addEventListener('click', function (event) {
      if (event.target.closest('a')) setMenuOpen(false);
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !mobileMenu.hidden) {
        setMenuOpen(false);
        menuToggle.focus();
      }
    });
  }

  function toggleLanguage() {
    applyLanguage(currentLang() === 'pl' ? 'en' : 'pl');
  }

  var langBtnDesktop = document.getElementById('lang-toggle');
  var langBtnMobile = document.getElementById('lang-toggle-mobile');
  if (langBtnDesktop) langBtnDesktop.addEventListener('click', toggleLanguage);
  if (langBtnMobile) langBtnMobile.addEventListener('click', function () {
    toggleLanguage();
    setMenuOpen(false);
  });

  // Restore stored language preference only if user previously chose EN
  try {
    if (window.localStorage.getItem('innovapm-lang') === 'en') {
      applyLanguage('en');
    }
  } catch (e) {
    // Default PL stays active.
  }

  // Contact form handling (Formspree + honeypot + RODO + GA4 generate_lead)
  var form = document.getElementById('contact-form');
  var statusEl = document.getElementById('form-status');
  var rodoInput = document.getElementById('rodo');

  function setStatus(state, message) {
    if (!statusEl) return;
    if (!message) {
      statusEl.textContent = '';
      statusEl.removeAttribute('data-state');
      statusEl.setAttribute('role', 'status');
      return;
    }
    statusEl.dataset.state = state;
    statusEl.setAttribute('role', state === 'error' ? 'alert' : 'status');
    statusEl.textContent = message;
  }

  if (rodoInput) {
    rodoInput.addEventListener('change', function () {
      if (rodoInput.checked) {
        rodoInput.removeAttribute('aria-invalid');
        if (statusEl && statusEl.dataset.state === 'error') setStatus('', '');
      }
    });
  }

  if (form) {
    try {
      if (new URLSearchParams(window.location.search).get('priorytet') === 'ai') {
        var challenge = document.getElementById('challenge');
        if (challenge && !challenge.value) {
          var aiOption = challenge.querySelector('option[data-i18n="contact.ch2"]');
          if (aiOption) aiOption.selected = true;
        }
      }
    } catch (e) {
      // Ignore malformed query strings or unsupported URLSearchParams.
    }

    form.addEventListener('submit', async function (event) {
      event.preventDefault();
      var en = currentLang() === 'en';

      if (typeof form.reportValidity === 'function' && !form.reportValidity()) {
        return;
      }

      if (rodoInput && !rodoInput.checked) {
        rodoInput.setAttribute('aria-invalid', 'true');
        setStatus('error', en ? EN['contact.consent_err'] : 'Zgoda jest wymagana — zaznacz zgodę na kontakt w sprawie zapytania.');
        rodoInput.focus();
        return;
      }

      var submitBtn = form.querySelector('button[type="submit"]');
      if (!submitBtn || submitBtn.disabled) return;

      var originalText = submitBtn.querySelector('[data-i18n="contact.submit"]');
      var savedLabel = originalText ? originalText.textContent : submitBtn.textContent;
      submitBtn.disabled = true;
      if (originalText) originalText.textContent = en ? EN['contact.submitting'] : 'Wysyłanie...';
      setStatus('', '');

      var data = new FormData(form);
      var challengeValue = String(data.get('challenge') || '');

      try {
        var response = await fetch('https://formspree.io/f/mnngrewp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            _gotcha: String(data.get('_gotcha') || ''),
            Imię_i_nazwisko: String(data.get('name') || ''),
            Email: String(data.get('email') || ''),
            Firma: String(data.get('company') || ''),
            Telefon: String(data.get('phone') || ''),
            Wyzwanie: challengeValue,
            Zgoda_RODO: true,
            Zgoda_RODO_data: new Date().toISOString()
          })
        });

        if (!response.ok) throw new Error('Formspree rejected');

        if (typeof window.innovaTrack === 'function') {
          window.innovaTrack('generate_lead', {
            form_id: 'contact',
            lead_type: challengeValue || 'not_set'
          });
        }

        setStatus('success', en ? EN['contact.success'] : 'Wiadomość wysłana. Dziękujemy — odpowiemy w ciągu 24 godzin i zaproponujemy termin konsultacji.');
        form.reset();
        if (rodoInput) rodoInput.removeAttribute('aria-invalid');
      } catch (err) {
        setStatus('error', en ? EN['contact.error'] : 'Nie udało się wysłać formularza. Twoje dane pozostały w polach — spróbuj ponownie albo napisz na krzysztof@innova.pm.');
      } finally {
        submitBtn.disabled = false;
        if (originalText) originalText.textContent = savedLabel;
      }
    });
  }

  // Sync body class when #cookie-banner is shown/hidden (fallback for browsers without :has())
  var banner = document.getElementById('cookie-banner');
  function syncBannerClass() {
    if (!banner) return;
    var visible = !banner.hidden && banner.style.display !== 'none';
    document.body.classList.toggle('has-cookie-banner', visible);
  }
  if (banner) {
    new MutationObserver(syncBannerClass).observe(banner, {
      attributes: true,
      attributeFilter: ['hidden', 'style']
    });
    syncBannerClass();
  }
})();
