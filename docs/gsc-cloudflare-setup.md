# Instrukcja wdrożeniowa dla właściciela: Google Search Console, Cloudflare Web Analytics i porządki GA4

Krótka checklista konfiguracji po stronie paneli zewnętrznych dla domeny `innova.pm`.

---

## 1. Google Search Console (GSC)

W audytach (`2026-09-24` i `2026-11-25`) zweryfikowana była wyłącznie usługa `https://www.innova.pm/`, która przekierowuje 301 na adres główny. Stan na `2026-12-11`:

- **`https://innova.pm/`** — **zweryfikowano** (`siteOwner` na koncie właściciela Google Search Console, metoda: Plik HTML [`google78eab240175cfa7c.html`](../google78eab240175cfa7c.html)).
- **`https://innova.pm/sitemap.xml`** — **zgłoszono i pobrano pomyślnie** (`4` adresy URL, `0` błędów, `0` ostrzeżeń).
- **`sc-domain:innova.pm`** — **zweryfikowano** (`siteOwner` na koncie właściciela Google Search Console, rekord DNS `TXT` w Hostinger).

### A. Weryfikacja usługi domeny (`sc-domain:innova.pm`) przez rekord `TXT` w Hostinger — wykonane (`2026-12-11`)

W strefie DNS domeny `innova.pm` w panelu **Hostinger** (`ns1.dns-parking.com` / `ns2.dns-parking.com`) dodano rekord weryfikacyjny (bez modyfikacji rekordów `A` / `CNAME` wskazujących na GitHub Pages oraz rekordów pocztowych):

- **Typ:** `TXT`
- **Nazwa / Host:** `@`
- **Wartość TXT:** `google-site-verification=Jjq36EmQMYc8Psev57IQGbaB99ST3sKcEu4jbO-YHbI`
- **TTL:** `14400`

Nie usuwaj tego rekordu TXT ze strefy DNS (wymagany do utrzymania weryfikacji `sc-domain:innova.pm`).

### B. Weryfikacja usługi z prefiksem URL (`https://innova.pm/`) — wykonane (`2026-12-11`)

Plik weryfikacyjny [`google78eab240175cfa7c.html`](../google78eab240175cfa7c.html) pod adresem `https://innova.pm/google78eab240175cfa7c.html` potwierdził własność `https://innova.pm/` dla konta właściciela Google Search Console. Nie usuwaj tego pliku z repozytorium.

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
