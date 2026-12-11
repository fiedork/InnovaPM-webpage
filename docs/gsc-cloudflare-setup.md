# Instrukcja wdrożeniowa dla właściciela: Google Search Console, Cloudflare Web Analytics i porządki GA4

Krótka checklista konfiguracji po stronie paneli zewnętrznych dla domeny `innova.pm`.

---

## 1. Google Search Console (GSC)

W audytach (`2026-09-24` i `2026-11-25`) zweryfikowana była wyłącznie usługa `https://www.innova.pm/`, która przekierowuje 301 na adres główny. Aby widzieć pełne dane indeksacji, pokrycia i mapy strony, trzeba dokończyć weryfikację kanonicznej domeny i adresu głównego.

### A. Weryfikacja usługi domeny (`sc-domain:innova.pm`) przez rekord `TXT` w Hostinger

1. Zaloguj się do **Google Search Console** i wybierz usługę **`sc-domain:innova.pm`** (lub dodaj nową usługę typu **Domena** i wpisz `innova.pm`).
2. Skopiuj wartość rekordu `TXT` zaczynającą się od `google-site-verification=...`.
3. Zaloguj się do panelu **Hostinger** (strefa DNS dla `innova.pm` obsługiwana przez `ns1.dns-parking.com` / `ns2.dns-parking.com`) → **Domeny → Zarządzaj → DNS / Serwery nazw → Rekordy DNS**.
4. Dodaj nowy rekord:
   - **Typ:** `TXT`
   - **Nazwa / Host:** `@` (domena główna `innova.pm`)
   - **Wartość TXT:** dokładny ciąg `google-site-verification=...` skopiowany z GSC
   - **TTL:** domyślny (np. `300` lub `3600`)
   - **Nie modyfikuj** istniejących rekordów `A` / `CNAME` wskazujących na GitHub Pages.
5. Po zapisaniu odczekaj kilka minut (propagację można sprawdzić poleceniem `dig +short TXT innova.pm @ns1.dns-parking.com`) i kliknij **Weryfikuj** w GSC.

### B. Weryfikacja usługi z prefiksem URL (`https://innova.pm/`)

Plik weryfikacyjny [`google78eab240175cfa7c.html`](../google78eab240175cfa7c.html) jest już w repozytorium i opublikowany pod adresem:

`https://innova.pm/google78eab240175cfa7c.html`

1. W **Google Search Console** wybierz (lub dodaj jako **Prefiks URL**) usługę **`https://innova.pm/`**.
2. Wybierz metodę weryfikacji **Plik HTML** (powinien wskazywać nazwę `google78eab240175cfa7c.html`) i kliknij **Weryfikuj**.
   *(Jeśli wcześniej zweryfikujesz `sc-domain:innova.pm` na tym samym koncie Google, GSC może również automatycznie potwierdzić własność `https://innova.pm/`).*

### C. Zgłoszenie `https://innova.pm/sitemap.xml`

1. Po przejściu do zweryfikowanej usługi **`https://innova.pm/`** (lub `sc-domain:innova.pm`) otwórz w lewym menu **Mapy witryn (Sitemaps)**.
2. Wpisz `https://innova.pm/sitemap.xml` (w usłudze prefiksowej wystarczy `sitemap.xml`) i kliknij **Prześlij**.
3. Sprawdź, czy status zmienił się na **Sukces** i czy wykryto **4** adresy URL z [`sitemap.xml`](../sitemap.xml):
   - `https://innova.pm/`
   - `https://innova.pm/polityka-prywatnosci/`
   - `https://innova.pm/cross-media/`
   - `https://innova.pm/cross-media/en/`
4. Opcjonalnie otwórz **Sprawdzenie adresu URL** dla `https://innova.pm/cross-media/` oraz `https://innova.pm/cross-media/en/`, aby potwierdzić aktualny stan w indeksie Google.

---

## 2. Cloudflare Web Analytics (bez zmiany DNS ani proxy)

Cloudflare Web Analytics działa równolegle z GA4 w trybie całkowicie bezciasteczkowym (niezależnie od zgody cookies) i jest już przygotowane w kodzie strony oraz nagłówkach CSP.

> [!IMPORTANT]
> **Nie zmieniaj serwerów nazw (`ns1.dns-parking.com` / `ns2.dns-parking.com`) ani nie przenoś DNS / proxy do Cloudflare.** Hosting pozostaje na GitHub Pages, a DNS w Hostinger. Korzystamy wyłącznie z lekkiego skryptu JS (JS Snippet).

1. Zaloguj się do panelu **Cloudflare Dashboard** (wystarczy darmowe konto; nie dodawaj domeny przez sekcję zmiany DNS/planów).
2. Przejdź do **Analytics & Logs → Web Analytics** i kliknij **Add a site** (lub **Configure Web Analytics**).
3. Wybierz opcję konfiguracji **bez przenoszenia DNS / proxy** (**Set up manually** / **JS Snippet**), wpisz hostname `innova.pm` i utwórz wpis.
4. Z wygenerowanego snippetu `<script ... data-cf-beacon='{"token": "..."}'>` skopiuj **wyłącznie sam ciąg tokena** (wartość pola `"token"`).
   - **Nie wklejaj** dodatkowego tagu `<script>` do plików HTML — ładowanie beacona i polityka CSP są już skonfigurowane centralnie.
5. Otwórz [`assets/analytics.js`](../assets/analytics.js) i wklej token na górze pliku (tuż pod `var measurementId = 'G-MVWSMYMWL1';`) do zmiennej:
   ```js
   var cloudflareBeaconToken = 'WKLEJ_TUTAJ_TOKEN';
   ```
6. Uruchom lokalnie `npm run check`, zacommituj zmianę i opublikuj ją na produkcji.
7. Po wdrożeniu otwórz `https://innova.pm/` w przeglądarce (na `localhost` / `127.0.0.1` beacon celowo się nie ładuje), sprawdź w DevTools → Network żądanie do `cloudflareinsights.com` (status `200`/`204`) oraz obecność pierwszych odsłon w panelu Cloudflare Web Analytics.

---

## 3. Porządki w panelu GA4 (Usługa `509107239` / strumień `G-MVWSMYMWL1`)

1. Zaloguj się do **Google Analytics 4** i wybierz usługę **InnovaPM (`509107239`)**.
2. Przejdź do **Administracja (Admin) → Wyświetlanie danych (Data display) → Zdarzenia (Events)** (oraz sekcji **Kluczowe zdarzenia / Key events**).
3. **Odznacz `purchase`** jako kluczowe zdarzenie (*Mark as key event* → wyłącz) — witryna nie prowadzi sprzedaży e-commerce, a według bieżącego odczytu API `purchase` nadal widnieje jako jedyne kluczowe zdarzenie.
4. **Włącz/zostaw `generate_lead`** jako jedyne kluczowe zdarzenie (*key event*) dla zapytań z formularzy kontaktowych (`/` i `/cross-media/`).
5. Stan pozostałych punktów z wcześniejszych audytów (stan na `2026-12-11`):
   - URL strumienia `G-MVWSMYMWL1` w GA4 jest już ustawiony poprawnie na `https://innova.pm` (zaktualizowano `2026-09-25`).
   - Domena `innovapm.pl` nie rozwiązuje się obecnie w DNS (brak ruchu od `2026-09-25`); jeśli kiedykolwiek zostanie przywrócona, należy ją przekierować `301` na `https://innova.pm/`, a nie serwować starej kopii bez Consent Mode.
