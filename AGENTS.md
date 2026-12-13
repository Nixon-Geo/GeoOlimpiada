# GeoOlympiad — zasady pracy nad aplikacją

GeoOlympiad to polska aplikacja PWA do przygotowania do II etapu Olimpiady Geograficznej. Użytkownicy rozwiązują arkusze, uczą się z lekcji, powtarzają materiał i korzystają z symulacji zawodów.

- [Repozytorium GitHub](https://github.com/Nixon-Geo/GeoOlimpiada)
- [Aplikacja na GitHub Pages](https://nixon-geo.github.io/GeoOlimpiada/)

## Początek każdej sesji

1. Przeczytaj `AGENTS.md`, `PROJECT_STATUS.md` i `README.md`. Sprawdź bieżącą gałąź i lokalne zmiany. Przy pracy nad arkuszami zajrzyj też do `DATA_CONTRACT.md`.
2. Rozwijaj istniejącą aplikację. Zachowuj jej wygląd, funkcje, polski język interfejsu i opracowań oraz działanie offline.
3. Pracuj możliwie samodzielnie. Oszczędzaj kredyty, analizując tylko potrzebne pliki. Przetwarzaj wyłącznie materiały wymagające zmian.

## Polecenia i odpowiedzi w arkuszach

**Zawsze przepisuj całe polecenia z PDF-u, słowo w słowo.** Dotyczy to wstępu, wszystkich podpunktów, uwag, odsyłaczy, jednostek, zasad wyboru i dokładności obliczeń. Zachowaj też komplet wariantów odpowiedzi, w tym niewykorzystane możliwości. Nie skracaj polecenia nawet wtedy, gdy sposób odpowiedzi wydaje się oczywisty z interfejsu.

- Jeśli źródło zawiera rozwiązania, przywróć puste miejsca i usuń oznaczenia poprawnych odpowiedzi. Zachowaj resztę tekstu. Oryginał z kluczem i niesprawdzone ilustracje trzymaj poza ekranem rozwiązywania. Wskazówki dotyczące obsługi aplikacji umieszczaj osobno.
- Umieszczaj odpowiedź tam, gdzie uczestnik zaznaczyłby ją na papierowym arkuszu. Wstaw pole w lukę w zdaniu, w odpowiednią komórkę tabeli lub w kwadrat przy mapie. Przy zdjęciu, schemacie, wykresie czy legendzie umieść je możliwie blisko właściwego elementu. Unikaj zbiorczej listy pól oddalonej od materiału.
- Wzorem jest zadanie 16 z części 3 LII OG. Każda mapa ma własny wybór litery w lewym górnym rogu. Odpowiedź można zmienić również w powiększeniu.
- Zachowaj relacje między elementami PDF-u. Gdy układ strony utrudnia czytanie lub dotykanie pól, pierwszeństwo mają czytelność i wygoda. Na telefonie można ułożyć mapy jedna pod drugą lub podzielić tabelę na wiersze z etykietami. Nie zasłaniaj treści, legend, skali ani istotnych fragmentów ilustracji.
- Zachowaj ten sam układ w ćwiczeniach i symulacji. Do sprawdzenia odpowiedzi pozostają neutralne. Po sprawdzeniu pokaż ocenę przy odpowiednim polu.
- Przed oddaniem porównaj wyświetlone polecenia i warianty ze źródłem. Sprawdź na komputerze i telefonie, czy wiadomo, do czego należy każde pole, czy można je wygodnie obsłużyć i czy odpowiedzi pozostają widoczne po zapisaniu.

## Dane i bezpieczeństwo postępów

- Zachowaj logowanie Google, synchronizację Firebase, osobne profile i dotychczasowe postępy, w tym szkice, wyniki i powtórki. Korzystaj wyłącznie z darmowego planu Firebase Spark.
- Utrzymuj stabilne identyfikatory, format zapisanych odpowiedzi, pochodzenie zadania, strukturę, poziom i wspólne ilustracje. Zmiana układu nie może unieważnić wcześniejszych wpisów.
- Brakujące dane zgłaszaj w aplikacji i dokumentacji. Skuteczność, opanowanie i oficjalna punktacja to różne miary. W analizie podawaj rozmiar próby.
- Projekt wykorzystuje React, TypeScript, Vite, IndexedDB i Leaflet. Model i walidacja są w `src/data.ts`, zapis w `src/storage.ts`, ocenianie i planowanie w `src/learning.ts`, widoki w `src/*.tsx`. Dane lokalne znajdziesz w `public/materialy` i `public/materialy-p3`.

## Testy, prywatny podgląd i publikacja

1. Po zmianach uruchom `npm run build` i `npm test` w środowisku z Chromium. Zaktualizuj `PROJECT_STATUS.md` dla następnej sesji i wykonaj lokalny commit.
2. Przygotuj prywatny podgląd przez `npm run build -- --mode private-preview` pod osobnym adresem dostępnym tylko właścicielowi. Testuj bez produkcyjnego Firebase. Udostępnij właścicielowi link i wprowadzaj poprawki w tej wersji.
3. Poczekaj na wyraźną zgodę właściciela na publikację, np. „Publikujemy”. Do tego czasu nie wysyłaj zmian ani materiałów na żadną gałąź publicznego repozytorium ani na GitHub Pages.
4. Po akceptacji wyślij zatwierdzoną wersję na GitHub, uruchom produkcyjne wdrożenie przez `.github/workflows/pages.yml` i sprawdź aplikację pod dotychczasowym adresem GitHub Pages. Zachowaj ten adres dla wszystkich użytkowników.
