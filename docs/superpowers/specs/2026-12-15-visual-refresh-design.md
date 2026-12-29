# Odświeżenie wizualne innova.pm — projekt

Data: 2026-12-15 · Branch: `design/visual-refresh` · Makieta referencyjna: [`2026-12-15-visual-refresh-mockup.html`](./2026-12-15-visual-refresh-mockup.html)

## Intencja i powód

Strona innova.pm wygląda jak typowy szablon Tailwind/SaaS: wszędzie Inter, w każdej sekcji ten sam schemat (eyebrow → wyśrodkowany H2 → siatka kart), mocno zaokrąglone karty z cieniem i gradientowym paskiem, małe miniatury zdjęć stockowych zamiast ikon, „szklane”, świecące karty w ciemnej sekcji, przyciski-pigułki powiększające się na hover. Właściciel (Krzysztof Fiedorowicz, jednoosobowa firma doradcza dla MŚP: strategia, PMO, wdrożenia AI, finansowanie innowacji) chce, by strona była atrakcyjna wizualnie i przypominała strony topowych firm doradczych, a nie kolejny szablon. Odbiorca: właściciele i zarządy MŚP — mają od pierwszego ekranu odczuć poziom dużej firmy doradczej i zaufać konkretnej osobie.

## Kierunek (decyzja właściciela)

**A — styl dużego doradztwa (w duchu McKinsey/BCG) + element C — marka osobista (duży portret w „O mnie”).**

- Hero pełnej szerokości: duże zdjęcie z granatową nakładką (gradient od lewej), ogromny biały nagłówek, druga linia H1 w błękicie, lead, dwa prostokątne przyciski, pasek 4 metryk na dole hero oddzielony cienkimi liniami.
- Sekcje naprzemiennie jasne (biel / `#f1f5f9`) i granatowe, dużo powietrza, cienkie linie zamiast cieni.
- Nagłówki sekcji wyrównane do lewej w układzie dwukolumnowym: eyebrow + H2 po lewej, opis po prawej.
- Usługi jako duże kafle ze zdjęciem (wysokie zdjęcie u góry, numer 01–04 na zdjęciu, tytuł, opis).
- Wdrożenia: wyróżnione wdrożenie jako duży kafel — zdjęcie z kluczową liczbą (np. „3 mln zł”) na zdjęciu + tekst i cytat obok.
- „O mnie”: split — duży portret (istniejący `assets/krzysztof-fiedorowicz.*`, jasnoniebieskie tło zdjęcia pasuje do palety) obok granatowego panelu z tekstem.
- Font: **Manrope** (400–800), Google Fonts. Nagłówki 800, ciasny tracking (ok. −0.02…−0.03em).
- Spokojny ruch: wjazd treści przy przewijaniu, delikatny zoom zdjęć na hover. Zawsze z `prefers-reduced-motion`.

Makieta referencyjna pokazuje hero, Usługi, Wdrożenia i O mnie w tym języku. Właściciel ocenił ją: „jest lepiej”. Pozostałe sekcje mają być zaprojektowane w tym samym języku.

Odrzucony wcześniej szkic C (typografia szeryfowa Fraunces + motywy wykresu Gantta, siatka „blueprint”) — za surowy, mało atrakcyjny, nie przypomina topowych stron. Leży w `git stash` („spike: kierunek C (odrzucony)”); nie używać.

## Cele

1. Strona główna, `/cross-media/` (PL i EN), `404.html` i `/polityka-prywatnosci/` w jednym, spójnym języku wizualnym kierunku A.
2. Wrażenie „premium firmy doradczej” na desktopie i mobile.
3. Spójny zestaw zdjęć (patrz Zdjęcia).
4. Wszystkie dzisiejsze funkcje działają jak przed zmianą.

## Nie-cele

- Zmiana treści: teksty, kolejność informacji, klucze i18n zostają identyczne. Wyjątki: nowe teksty alternatywne (`alt`) zdjęć oraz krótkie podpisy liczb na zdjęciach wdrożeń (zgoda właściciela, patrz Wdrożenia).
- Zmiana logo i palety kolorów.
- Nowe sekcje, nowe podstrony, zmiany SEO poza tym, co wymusza markup (meta, JSON-LD, canonicale bez zmian).
- Przywracanie cofniętych `/wiedza/`, `llms.txt`, IndexNow (commit 507a112 je cofnął).
- Framework lub krok budowania.

## Anty-cele (porażka, nawet jeśli „działa”)

- Wciąż wygląda jak szablon SaaS: szkło/blur, poświaty, gradientowe plamy, pigułki, `hover:scale`, małe miniatury stockowe jako ikony, karty z dużym radiusem i rozmytym cieniem.
- Zdjęcia wyglądające na wygenerowane przez AI albo stockowe klisze (uścisk dłoni, puzzle, żarówka w dłoni, ludzie wskazujący na ekran z hologramem). Obecne `innova-hero.*` jest właśnie takie — do wymiany.
- Pogorszenie wydajności (LCP, CLS) lub dostępności względem stanu obecnego.
- Zepsuty przełącznik PL/EN, formularz, zdarzenia analityczne albo baner zgody.

## Ograniczenia

- **Paleta** (bez nowych odcieni; dozwolone przezroczystości tych kolorów):
  - granat `#020617` (slate-950), `#0c2340` (theme-color), tekst `#0f172a`, `#475569`, `#64748b`, linie `#e2e8f0`, tło jasne `#f1f5f9` i `#f7f5ef`;
  - niebieski `#0369a1` (CTA, kontrast ≥ 4.5:1 z białym — patrz `assets/conversion-ui.css`), hover `#075985`, akcent na ciemnym `#38bdf8`, `#e0f2fe`;
  - szarość z logo `#94a3b8`.
- **Logo** bez zmian (`assets/innova-logo-cropped.*`), na białym nagłówku.
- **Treść i i18n**: każdy element z `data-i18n` / `data-i18n-aria` / `data-i18n-placeholder` zostaje z tym samym kluczem i tym samym tekstem PL. `assets/home.js` podmienia `textContent`, więc w elemencie z `data-i18n` nie może być dzieci, które mają przetrwać zmianę języka. Weryfikacja: porównanie par klucz→tekst przed i po (diff z `git show main:index.html`).
- **Kontrakty z JS i analityką** (nie zmieniać nazw ani usuwać): `id` sekcji (`dla-kogo`, `uslugi`, `proces`, `wspolpraca`, `wdrozenia`, `o-mnie`, `faq`, `wiedza`, `kontakt`, `main`, `top`), `data-cta-location`, `data-cta`, `data-conversion-cta`, `cta-primary`, `#lang-toggle`, `#lang-toggle-mobile`, `#mobile-menu`, `#mobile-menu-toggle`, `#menu-icon-open/close`, pola i `id` formularza kontaktowego, `#cookie-banner` (logika w `assets/analytics.js`), skrypt `assets/conversion-ui.js` (wstrzykuje bloki CTA po sekcjach). Przed zmianą sprawdzić selektory w `assets/home.js`, `assets/analytics.js`, `assets/conversion-ui.js`, `cross-media/*.js`.
- **SEO/head bez zmian**: title, description, canonical, OG/Twitter, JSON-LD, inline Google tag, CSP w `<meta>` i `_headers` (font-src `fonts.gstatic.com`, style-src `fonts.googleapis.com` już dopuszczone). Dokładnie jeden `<h1>` na stronie.
- **Statyczny hosting**, bez buildu; ścieżki względne jak dziś.
- **Walidacja**: `npm run check` musi przechodzić (CI: `.github/workflows/validate-site.yml`). Skrypty sprawdzają m.in. obecność `card-system.css`, listę plików `assets/card-images/*` i ich odwołania w `card-system.css`, wzorce w `card-system.css` (`#dla-kogo`, `:focus-visible`, `prefers-reduced-motion` itd.). Te sprawdzenia należy przepisać na odpowiedniki dla nowego arkusza i nowych zdjęć, zachowując ich intencję (wymagane pliki istnieją i są użyte, focus-visible i reduced-motion obecne). Pozostałe sprawdzenia (analityka, CSP, cross-media: teksty o prawach do marek ZPR Media, linki, kotwice) zostają bez zmian.
- **Dostępność**: WCAG 2.1 AA — kontrast tekstu ≥ 4.5:1 (także tekst na zdjęciach dzięki nakładce), widoczny `:focus-visible`, obsługa klawiaturą menu mobilnego, `prefers-reduced-motion`, treść widoczna bez JS (animacje wejścia jako progressive enhancement).

## Podejścia (rozważone)

1. **Nakładka na obecny kod** — nowy arkusz nadpisujący skompilowany Tailwind (`assets/index-445a0a2a.css`) i `card-system.css` + punktowe zmiany markupu. Najmniejsze ryzyko regresji, ale ciągła walka ze specyficznością i resztkami klas; trudno uzyskać czyste, „topowe” wykonanie. Tak powstał odrzucony szkic C.
2. **Przepisanie markupu na czysto + jeden nowy arkusz, bez frameworka** — **wybrane**. Pełna kontrola nad układem, mniejszy CSS, brak martwych klas; zachowuje statyczny hosting. Koszt: przepisanie markupu wszystkich sekcji z zachowaniem kontraktów i aktualizacja `scripts/check-site.mjs`.
3. **Framework (Astro + Tailwind)** — wygodne komponenty, ale krok budowania, zmiana procesu wdrożenia i CI; za dużo dla kilku statycznych stron.

Właściciel zostawił decyzję techniczną; wybór 2 zaakceptował („2, wszystko”).

## Decyzje dotyczące wykonania

- **Arkusz**: jeden wspólny `assets/site.css` (tokeny, typografia, komponenty: nagłówek, stopka, przyciski, eyebrow, nagłówek sekcji, kafle, panel granatowy, FAQ, formularz, baner cookies, bloki CTA z `conversion-ui.js`). Strona główna ładuje tylko `site.css` (plus ewentualnie mały arkusz strony). Stare arkusze (`index-445a0a2a.css`, `card-system.css`, `header-typography.css`, `logo-lg.css`, `responsive-layout.css`, `conversion-ui.css`, `business-lines.css`, `cross-media/cross-media.css`) przestają być ładowane tam, gdzie zastąpi je `site.css`; usunąć je z repo dopiero, gdy żadna strona ich nie używa. Parametr wersji w URL (`?v=RRRRMMDD`) dla cache.
- **Font**: Manrope z Google Fonts (`display=swap`, preconnect jak dziś), z fallbackiem systemowym; Inter usunięty ze wszystkich stron.
- **Zdjęcia** — darmowe banki (Unsplash/Pexels, licencje pozwalające na użycie komercyjne bez atrybucji):
  - ok. 11 zdjęć o spójnym stylu (miejsca: hero 1, Usługi 4, Współpraca 2, Wdrożenia 3, Know-how 1; „Dla kogo” bez zdjęć — *decyzja projektanta*); bez powtarzania tego samego zdjęcia w dwóch sekcjach strony głównej: prawdziwi ludzie przy realnej pracy (warsztat, spotkanie zarządu, hala/produkcja, energia/OZE, praca z danymi), naturalne światło, chłodna tonacja; bez klisz z listy anty-celów.
  - Ujednolicenie: jeden „grading” (lekkie odbarwienie + chłodny/granatowy ton) — najlepiej wypalony w plikach, ewentualnie wspólny filtr CSS.
  - Hostowane lokalnie jako WebP, z `srcset` (np. 640/1280/1920 dla hero, 480/960 dla kafli), `width`/`height` dla CLS, `loading="lazy"` poniżej pierwszego ekranu, hero z `fetchpriority="high"` i preload. Docelowo hero ≲ 250 KB (1920 px).
  - Źródła i licencje dopisać w `docs/card-image-sources.md` (zastępując nieużywane wpisy).
  - Kandydatów pokazać właścicielowi do akceptacji przed wdrożeniem całości (galeria/kontakt arkusz).
  - Portret w „O mnie”: istniejący `assets/krzysztof-fiedorowicz.*` (w przyszłości zdjęcia z własnej sesji podmienią stocki bez zmiany układu).
- **Ruch**: mały skrypt (IntersectionObserver) dodaje klasę wejścia przy przewijaniu; bez JS lub przy `prefers-reduced-motion: reduce` treść jest od razu widoczna. Zoom zdjęć na hover tylko na urządzeniach z `hover: hover`.
- **Kolejność prac**: (1) tokeny + `site.css` bazowy + nagłówek/stopka; (2) strona główna sekcja po sekcji; (3) zdjęcia (akceptacja, potem wdrożenie); (4) `/cross-media/` PL i EN; (5) `404.html`, `/polityka-prywatnosci/`; (6) aktualizacja `scripts/check-site.mjs`, `npm run check`, testy wizualne (desktop 1440, tablet 768, mobile 390) i porównanie i18n.
- **Gałąź i dostarczenie**: praca na `design/visual-refresh`, zmiany w commitach etapami, PR do `main` z zrzutami ekranu przed/po. Bez merge'a bez akceptacji właściciela.

## Strona główna — sekcje (brief dla wykonawcy)

Kolejność i treść jak dziś. Język wizualny wg makiety.

- **Nagłówek**: biały, logo po lewej, nawigacja, EN, LinkedIn, CTA prostokątny `#0369a1`. Menu mobilne pełnoekranowe/rozwijane, prostokątne.
- **Hero**: jak w makiecie (granatowa nakładka na zdjęciu, H1 ok. 76 px desktop / ok. 40 px mobile, metryki w dolnej części). Zdjęcie: nowe, ze zestawu. Makieta pomija część dzisiejszej treści hero — **wszystko zostaje** (zasada „treść bez zmian”). *Decyzja projektanta:* `hero.trust1–3` jako jedna linia drobnego tekstu pod przyciskami (separator „·” albo krótka kreska); pasek 3 kroków `hero.card1–3_*` (Diagnoza 7 dni / Plan 90 dni / Pilot 4–8 tyg.) jako wąski biały pas bezpośrednio pod hero, przed „Dla kogo” (trzy kolumny z liniami, numer kroku, tytuł + opis), na mobile w pionie.
- **Dla kogo**: 4 problemy jako duży układ redakcyjny — *decyzja projektanta:* numerowane wiersze **bez zdjęć** (duży numer 01–04, problem dużą czcionką, cienkie linie między wierszami), żeby odróżnić sekcję od Usług i ograniczyć liczbę zdjęć; pasek „Wybrane branże” jako linia tekstowa z separatorami.
- **Usługi**: 4 duże kafle ze zdjęciem (makieta) + listy punktów pod opisem; blok CTA z `conversion-ui.js` przestylowany jako pełnoszerokościowy pas.
- **Jak działamy**: sekcja granatowa; 4 kroki w poziomej (desktop) / pionowej (mobile) osi z dużymi numerami 01–04 i cienkimi liniami; 3 wyróżniki jako lista.
- **Współpraca**: 2 formy (B2B, Interim) jako dwa duże panele ze zdjęciami; panel „Jak pracujemy” jako lista/siatka z liniami.
- **Wdrożenia**: wdrożenie OZE (3 mln zł) jako wyróżniony duży kafel (makieta); dwa pozostałe jako mniejsze kafle tego samego typu z kluczową liczbą. Właściciel zgodził się na **nowe krótkie podpisy liczb na zdjęciach** (PL + EN), powtarzające wyłącznie fakty z istniejących opisów. Nowe klucze i18n (EN dopisać w `assets/home.js`, spójnie z istniejącym słownictwem EN, np. „PLN 3M”, „3 months”):
  - `cases.c1_stat_val` „+40%” / `cases.c1_stat_lbl` „satysfakcji klienta” (EN: „customer satisfaction”);
  - `cases.c2_stat_val` „3 mies.” / `cases.c2_stat_lbl` „do gotowego MVP” (EN: „3 months” / „to a ready MVP”);
  - `cases.c3_stat_val` „3 mln zł” / `cases.c3_stat_lbl` „finansowania na kluczowe projekty B+R” (EN: „PLN 3M” / „funding for key R&D projects”). Sekcje „Przed/Po”, zastrzeżenia (`cases.*_limit`, `cases.disclaimer`) i cytaty zostają.
- **O mnie**: split z portretem (makieta). Wszystkie akapity (`about.p1–p3`) i link LinkedIn zostają; blok „20+” z makiety nie jest nową treścią do dodania — jeśli ma być, to wyłącznie przez ponowne użycie istniejących kluczy `metrics.s1_val`/`metrics.s1_lbl` (*decyzja projektanta: pominąć*).
- **FAQ**: akordeon z cienkimi liniami, duże pytania, ikona +/−.
- **Know-how**: karty materiałów jako kafle z dużym obrazem (spójne z Usługami). *Decyzja projektanta:* `diagnostyka-fazy-zero.webp` (oficjalna okładka materiału InnovaPM, 496×261 px) zostaje — to prawdziwy materiał, nie stock; pokazać go w całości jako okładkę dokumentu na granatowym/jasnym panelu (bez kadrowania i bez skalowania powyżej natywnej rozdzielczości). Drugi kafel — zdjęcie ze zestawu.
- **Kontakt**: sekcja granatowa, formularz na jasnym panelu, dane kontaktowe duże.
- **Stopka**: granatowa lub biała z liniami; linki linii biznesowych (`business-footer-links`) zachowane.

## Podstrony

- **`/cross-media/` (PL i EN)**: ten sam nagłówek/stopka, tokeny, Manrope, przyciski i komponenty; układ sekcji (hero, marki, kanały, scenariusze, proces, FAQ, kontakt z formularzem `#brief`) zostaje, tylko w nowym języku. Logotypy marek ZPR Media i teksty o prawach do marek bez zmian. `cross-media/translations.js` i `language.js` działają bez zmian.
- **`404.html`**, **`/polityka-prywatnosci/`**: nowe fonty/tokeny/nagłówek/stopka; treść bez zmian. `/polityka-prywatności/` (katalog z polskim znakiem) — zostawić jak jest (sprawdzić, czy to tylko przekierowanie).

## Kryteria akceptacji

1. Właściciel akceptuje zestaw zdjęć oraz zrzuty strony głównej (desktop + mobile) przed wdrożeniem podstron.
2. `npm run check` przechodzi (ze zaktualizowanym `check-site.mjs`).
3. Diff kluczy i tekstów i18n: identyczne z `main` na wszystkich stronach, z wyjątkiem sześciu nowych kluczy `cases.c1–c3_stat_val/lbl` (obecnych w PL i EN).
4. PL/EN, menu mobilne, formularze (strona główna i cross-media), baner cookies, zdarzenia `cta_click` / `generate_lead` działają (ręczny test w przeglądarce).
5. Brak poziomego przewijania przy 320–1440 px; brak przesunięć układu przy ładowaniu zdjęć.
6. Kontrast AA i widoczny focus na wszystkich interaktywnych elementach.

## Pozostawione wykonawcy

- Dokładna skala odstępów i typografii (w duchu makiety), breakpointy.
- Szczegółowy układ sekcji nieobecnych w makiecie (Dla kogo, Jak działamy, Współpraca, FAQ, Know-how, Kontakt, stopka) — w języku kierunku A, zgodnie z briefem powyżej.
- Wybór konkretnych zdjęć w ramach kryteriów (z akceptacją właściciela).
- Struktura plików CSS/JS w ramach decyzji „jeden wspólny arkusz”.

## Aktualizacja 2026-12-29: elementy wariantu A „Portfel”

Decyzja właściciela: do obecnego wyglądu przeniesiono dwa elementy makiety „Portfel”.

- **Hero**: trzy kroki (`hero.card1–3_*`) są harmonogramem na 13 tygodni w hero i zastępują biały pas pod hero. Pasek pilota: 4 tygodnie pełnym kolorem, do 8 jaśniejszym. Jedyny nowy tekst: `hero.plan_unit` („Tydzień” / „Week”).
- **Wdrożenia**: każde wdrożenie to wiersz raportu ze zdjęciem i wynikiem oraz kolumnami „Przed” i „Po”; zastępuje układ 1 duży + 2 mniejsze kafle.
