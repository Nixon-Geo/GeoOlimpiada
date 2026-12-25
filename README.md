# GeoOlympiad

Polska aplikacja PWA do przygotowań do II etapu Olimpiady Geograficznej. Biblioteka zawiera oryginalne arkusze oraz zweryfikowane zadania z oficjalnego archiwum. Zobacz bieżące wydanie w [stanie projektu](PROJECT_STATUS.md).

## Uruchamianie

Gotowa kompilacja jest w `dist/` w archiwum wydania. Można ją uruchomić każdym lokalnym serwerem HTTP obsługującym pliki statyczne.

```sh
python3 -m http.server 3000 --bind 127.0.0.1 --directory dist
```

Otwórz http://localhost:3000. Wersja produkcyjna pobiera zasoby do pamięci podręcznej przeglądarki. Po przygotowaniu działa offline i można ją zainstalować w obsługiwanej przeglądarce. Na innym urządzeniu instalacja wymaga dostępu przez HTTPS. Postępy są przypisane do profilu przeglądarki i adresu aplikacji.

Do pracy ze źródłami potrzebujesz Node.js 22.12+ albo 24 i npm.

```sh
npm ci
npm run dev
npm run build
npm run preview -- --port 3000
```

Tryb deweloperski nie rejestruje service workera. Jeśli uruchamiasz oba tryby, korzystaj z osobnych portów. Kody ścieżek aplikacji używają fragmentów URL, więc serwer statyczny nie wymaga własnego routera.

## Dane i kopie

1. W **Ustawienia → Pakiety edukacyjne** wybierz **Importuj pakiet ZIP**. Aplikacja waliduje strukturę, identyfikatory, referencje oraz ilustracje. Kliknij nazwę pakietu, aby obejrzeć uwagi. Format nowych pakietów opisuje DATA_CONTRACT.md.
2. W **Ustawienia → Kopia postępów** wybierz **Eksportuj**. Plik obejmuje próby, szkice, symulacje i preferencje. Zachowaj też oddzielnie ZIP-y pakietów.
3. Na nowym urządzeniu zaimportuj te same pakiety i wybierz **Przywróć kopię**. Wpisy są dołączane według identyfikatorów, a preferencje są przywracane z kopii.

## Testy

```sh
npx playwright install chromium
npm run build
npm test
```

Opcjonalnie wskaż zainstalowane Chromium przez `CHROMIUM_PATH=/ścieżka/do/chromium npm test`. Testy uruchamiają produkcyjny podgląd na porcie 3000, jeżeli port jest wolny. Używają osobnych profili przeglądarki.

## Źródła

Arkusz i opracowania pochodzą z pakietu użytkownika. W aplikacji podano strony źródłowe. Obraz w centrum nauki to wygenerowany krajobraz dekoracyjny. Atlas wykorzystuje granice Natural Earth 1:110 mln z domeny publicznej, a punkty mają odsyłacze do odpowiednich haseł Wikipedii. Dane mapy są lokalne. Atlas nie pobiera komercyjnych kafelków.

## GitHub Pages

Projekt działa w katalogu repozytorium (np. `/geoolimpiada/`) oraz w katalogu głównym domeny. Przed włączeniem GitHub Pages sprawdź, czy możesz udostępnić publicznie wszystkie pliki w `public/materialy`, w tym arkusz i klucz odpowiedzi. Darmowy wariant GitHub Pages wymaga publicznego repozytorium.

Po dodaniu kodu do repozytorium wybierz **Settings → Pages → Source → GitHub Actions**. Następnie w **Actions → Deploy GeoOlimpiada to GitHub Pages** wybierz **Run workflow**. Uruchomienie procedury jest ręczne. Przeniesienie wcześniej zapisanych postępów na nowy adres odbywa się przez eksport i przywrócenie kopii w ustawieniach.

## Kolejne arkusze i wersje

Dodawanie pakietów ZIP w ustawieniach aktualizuje lokalną bibliotekę od razu. Pakiety, szkice, próby i wyniki są zapisane w osobnych kolekcjach IndexedDB. Zwykła aktualizacja kodu pod tym samym adresem i w tej samej przeglądarce zachowuje je. Identyfikatory podpunktów powinny pozostać stabilne między wydaniami kodu.

Do przeniesienia całej biblioteki zachowaj kopię JSON postępów i osobno zachowaj ZIP każdego importowanego arkusza. Kopia JSON nie zawiera plików pakietów. Kompletny pakiet z `exercise_review.json` pozwala rozwiązywać zadania. Sam PDF wymaga przygotowania pakietu według DATA_CONTRACT.md.

## Prywatny hosting niezależny od ChatGPT

Kod można trzymać w prywatnym repozytorium GitHub i połączyć je z Cloudflare Workers Builds. Wystarczy statyczny build. Ustaw komendę kompilacji `npm run build` i polecenie wdrożenia `npx wrangler deploy`. Używaj jednego projektu i adresu dla aktualizacji.

Plik `wrangler.jsonc` wyłącza adresy produkcyjny `workers.dev` i podglądu w pierwszym wdrożeniu. Przed włączeniem adresu ustaw w Cloudflare Access regułę obejmującą adres produkcyjny i wybrane adresy e-mail. Jeśli konfigurujesz pierwsze wdrożenie przez dashboard, sprawdź regułę także dla wszystkich dodatkowych tras i pozostaw podglądy wyłączone. Po uruchomieniu sprawdź, czy przeglądarka bez sesji dostaje ekran logowania. Po włączeniu chronionego adresu ustaw `workers_dev: true` w konfiguracji, aby kolejne wdrożenia go nie wyłączały.

Na nowy adres przenieś postępy z kopii JSON i ponownie dodaj swoje pakiety ZIP. Kolejne aktualizacje kodu na tym adresie zachowują lokalne dane z tej samej przeglądarki. Hosting i dostęp Codexa do repozytorium mają osobne uprawnienia.

Gotowe ZIP-y można importować partiami. Instrukcja wyodrębnienia tekstu z PDF-u, weryfikacji i przygotowania kolejnego interaktywnego arkusza znajduje się w [kontrakcie danych](DATA_CONTRACT.md#przygotowanie-i-import-partii).
