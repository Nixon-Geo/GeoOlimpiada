# GeoOlimpiada

Przeczytaj PROJECT_STATUS.md przed zmianami. Aplikacja przygotowuje do II etapu Olimpiady Geograficznej. Interfejs i opracowania są po polsku.

- Stos React, TypeScript, Vite, IndexedDB i Leaflet. Korzystaj z lokalnych danych i utrzymuj działanie offline.
- Model oraz walidacja w `src/data.ts`, zapis w `src/storage.ts`, ocenianie i planowanie w `src/learning.ts`, widoki w `src/*.tsx`. Źródła startowe w `public/materialy`.
- Utrzymuj stabilne identyfikatory, pochodzenie zadania, jego strukturę, poziom i wspólne ilustracje. Zobacz DATA_CONTRACT.md. Pełny tekst z kluczem oraz niezrecenzowane ilustracje mają pozostać poza ekranem rozwiązywania.
- Brakujące dane zgłaszaj w aplikacji i dokumentacji. Skuteczność, opanowanie i oficjalna punktacja to różne miary. W analizie podawaj rozmiar próby.
- Uruchom `npm run build` i `npm test` w środowisku z Chromium. Zaktualizuj PROJECT_STATUS.md po większej zmianie.
- Najpierw przygotuj prywatny podgląd w trybie `private-preview` i lokalny commit. Do czasu wyraźnej akceptacji użytkownika nie wysyłaj zmian do publicznego repozytorium (także na inne gałęzie) ani na GitHub Pages. Po akceptacji opublikuj sprawdzoną wersję pod dotychczasowym adresem. Zachowaj Firebase Spark i logowanie Google.
