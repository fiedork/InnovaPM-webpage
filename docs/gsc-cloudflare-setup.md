# Instrukcja wdrożeniowa dla właściciela: Google Search Console, Cloudflare Web Analytics i porządki GA4

Krótka checklista konfiguracji po stronie paneli zewnętrznych dla domeny `innova.pm`.

---

## 1. Google Search Console (GSC)

W audytach (`2026-09-24` i `2026-11-25`) zweryfikowana była wyłącznie usługa `https://www.innova.pm/`, która przekierowuje 301 na adres główny. Stan na `2026-12-11`:

- **`https://innova.pm/`** — **zweryfikowano** (`siteOwner` na koncie `real.fiedork@gmail.com`, metoda: Plik HTML [`google78eab240175cfa7c.html`](../google78eab240175cfa7c.html)).
- **`https://innova.pm/sitemap.xml`** — **zgłoszono i pobrano pomyślnie** (`4` adresy URL, `0` błędów, `0` ostrzeżeń).
- **`sc-domain:innova.pm`** — wymaga jedynie dodania poniższego rekordu `TXT` w strefie DNS domeny w Hostinger (panel Hostinger wymaga jeszcze logowania).

### A. Weryfikacja usługi domeny (`sc-domain:innova.pm`) przez rekord `TXT` w Hostinger

1. Zaloguj się do panelu **Hostinger** (strefa DNS dla `innova.pm` obsługiwana przez `ns1.dns-parking.com` / `ns2.dns-parking.com`) → **Domeny → Zarządzaj → DNS / Serwery nazw → Rekordy DNS**.
2. Dodaj nowy rekord:
   - **Typ:** `TXT`
   - **Nazwa / Host:** `@` (domena główna `innova.pm`)
   - **Wartość TXT:** `google-site-verification=Jjq36EmQMYc8Psev57IQGbaB99ST3sKcEu4jbO-YHbI`
   - **TTL:** domyślny (np. `300` lub `3600`)
   - **Nie modyfikuj** istniejących rekordów `A` / `CNAME` wskazujących na GitHub Pages.
3. Po zapisaniu odczekaj kilka minut (propagację można sprawdzić poleceniem `dig +short TXT innova.pm @ns1.dns-parking.com`) i kliknij **Weryfikuj** przy `sc-domain:innova.pm` w GSC.

### B. Weryfikacja usługi z prefiksem URL (`https://innova.pm/`) — wykonane (`2026-12-11`)

Plik weryfikacyjny [`google78eab240175cfa7c.html`](../google78eab240175cfa7c.html) pod adresem `https://innova.pm/google78eab240175cfa7c.html` potwierdził własność `https://innova.pm/` dla konta `real.fiedork@gmail.com`. Nie usuwaj tego pliku z repozytorium.

### C. Zgłoszenie `https://innova.pm/sitemap.xml` — wykonane (`2026-12-11`)

Mapa witryny `https://innova.pm/sitemap.xml` została ponownie zgłoszona i pobrana w usłudze `https://innova.pm/` ze statusem **Sukces** (`4` adresy URL z [`sitemap.xml`](../sitemap.xml): `/`, `/polityka-prywatnosci/`, `/cross-media/`, `/cross-media/en/`).

---

## 2. Cloudflare Web Analytics (bez zmiany DNS ani proxy) — wykonane (`2026-12-11`)

Cloudflare Web Analytics działa równolegle z GA4 w trybie całkowicie bezciasteczkowym (niezależnie od zgody cookies):

> [!IMPORTANT]
> **DNS (`ns1.dns-parking.com` / `ns2.dns-parking.com`) i hosting GitHub Pages pozostają bez zmian.** Skonfigurowano wyłącznie tryb **JS Snippet** dla hosta `innova.pm` (`siteTag: 36e1c8eb8f814f7da2132efa31adbca1`).

- Aktywny token beacona jest wpisany w [`assets/analytics.js`](../assets/analytics.js) w zmiennej `cloudflareBeaconToken`.
- Nagłówki CSP w `_headers` i szablonach HTML zezwalają na `https://static.cloudflareinsights.com` (`script-src`) i `https://cloudflareinsights.com` (`connect-src`).

---

## 3. Porządki w panelu GA4 (Usługa `509107239` / strumień `G-MVWSMYMWL1`) — wykonane (`2026-12-11`)

1. **`generate_lead`** — dodano i oznaczono jako **kluczowe zdarzenie** (`ONCE_PER_EVENT`, id `properties/509107239/keyEvents/16529631285`) dla zapytań z formularzy kontaktowych (`/` i `/cross-media/`).
2. **`purchase`** — jest wbudowanym, nieusuwalnym zdarzeniem e-commerce GA4 (*„Nie można odznaczyć kluczowego zdarzenia”*, 0 wystąpień na stronie); w raportach konwersji B2B filtruj po metryce dla `generate_lead`.
3. Stan pozostałych punktów z wcześniejszych audytów (stan na `2026-12-11`):
   - URL strumienia `G-MVWSMYMWL1` w GA4 jest już ustawiony poprawnie na `https://innova.pm` (zaktualizowano `2026-09-25`).
   - Domena `innovapm.pl` nie rozwiązuje się obecnie w DNS (brak ruchu od `2026-09-25`); jeśli kiedykolwiek zostanie przywrócona, należy ją przekierować `301` na `https://innova.pm/`, a nie serwować starej kopii bez Consent Mode.
