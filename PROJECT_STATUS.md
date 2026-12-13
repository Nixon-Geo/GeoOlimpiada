# Stan projektu

## Wdrożenie

Nazwa w interfejsie i PWA to GeoOlympiad. Pliki logo, ikon i podglądu linku generuje `node scripts/brand.mjs`. Adres GitHub Pages i identyfikatory danych pozostają bez zmian.

Darmowe wdrożenie publiczne korzysta z GitHub Pages i procedury w `.github/workflows/pages.yml`. Build obsługuje podkatalog repozytorium. Wersja produkcyjna używa publicznej konfiguracji Firebase `geoolimpiada-418d4`. Zmienna `VITE_FIREBASE_CONFIG` pozwala ją zastąpić. Serwer deweloperski bez tej zmiennej działa lokalnie. Każdy użytkownik ze zweryfikowanym kontem Google ma dostęp tylko do własnych postępów. Konto ma osobną bazę lokalną. W Ustawieniach można skopiować brakujące wpisy gościa. Dodatkowe arkusze ZIP trzeba importować osobno. Prywatne informacje o poprzednim wdrożeniu są w ignorowanym pliku `sites-wdrozenie.local`.

## Ilustracje przy wyjaśnieniach i moment sprawdzania

Wszystkie 32 podrozdziały dziewięciu lekcji mają ilustrację z podpisem bezpośrednio przy wyjaśnieniu. Materiały ZPE i arkusza znajdują się w miejscach użycia, a schematy można odtworzyć przez `python scripts/draw-lesson-figures.py` z Pillow i fontem DejaVu Sans. Każda ilustracja jest dostępna offline i ma podgląd w powiększeniu.

Podczas rozwiązywania formularz wyróżnia wybory neutralnie. Klucz, kolory i ocena pojawiają się po sprawdzeniu całego bieżącego zadania. Wskazówki pozostają dostępne do poziomu 4. Zakończona symulacja ma podgląd ocenionych pól.

## Pogłębione lekcje i sprawdzanie odpowiedzi

Dziewięć tematów wbudowanego arkusza otrzymało pogłębione opracowania, spis treści i pytania z odkrywanymi odpowiedziami. Dane redakcyjne są w `src/content/lesson-guides.json`. Cztery mapy z ZPE są dostępne lokalnie z zadaniami do analizy oraz informacją o licencji. Interaktywne materiały o glebach, zlewiskach i fenie otwierają się w ZPE. Metadane map znajdują się w `src/content/lesson-maps.ts`, wykaz źródeł w `public/materialy/zpe/SOURCES.md`.

Ocenione odpowiedzi w ćwiczeniach zachowują czytelne oznaczenia w polach arkusza po sprawdzeniu i zapisaniu wyniku. Z podsumowania można wrócić do własnych zaznaczeń. Wynik symulacji zawiera opcjonalny podgląd własnego arkusza z kolorami.

## Układ arkusza i informacja o błędach

Siedem zadań wbudowanego arkusza ma rozmieszczone odpowiedzi zgodnie z kontekstem źródłowym. Kod obsługuje odpowiedzi w tekście, tabele, wybór opcji w miejscu polecenia i pola pod wykresami. Po sprawdzeniu zadania błędne odpowiedzi są czerwone, a poprawne zielone. Symulacja korzysta z tego samego układu i ocenia po zakończeniu. W zadaniach na komputerze nawigacja ma 68 px, a czytelność poprawiają osobne bloki poleceń, akapitów i materiałów.

## Poprawka po użyciu na telefonie

Widok zadania otwarty z lekcji lub powtórki pokazuje wszystkie aktywne podpunkty. Wskazany podpunkt ma wyróżnienie i skrót. W tym widoku sprawdzane są wypełnione odpowiedzi. Szkice zapisują się wspólnie na poziomie zadania, a poprzednie szkice podpunktów są przenoszone po wejściu do zadania. Na małym ekranie zadania z lukami mają numerowane pola, a tabele i macierze nie wymagają przewijania w bok.

Rozszerzono omówienia i wskazówki do wszystkich 41 podpunktów oraz dodano przykład zastosowania w 9 lekcjach. Zachowano oryginalny klucz. Testy regresji odtwarzają wejście do zadania o Tatrach z linku do luki 7, możliwość uzupełnienia wszystkich ośmiu luk, sprawdzenie i ponowne wczytanie szkiców oraz dostępność każdego podpunktu w siedmiu zadaniach.

## Etap A

Działa aplikacja React/TypeScript z wbudowanym pierwszym arkuszem, walidacją i importem kolejnych ZIP-ów. Wyświetla 7 zadań z 41 jednostkami odpowiedzi, 9 lekcji oraz 6 materiałów graficznych. Formularze zachowują podpunkty, macierze wyboru, tabele, obliczenia i samoocenę otwartych odpowiedzi. Szkice, wyniki i preferencje zapisuje IndexedDB. Kopie postępów można eksportować i przywracać.

## Etap B

Działa harmonogram powtórek z rosnącymi odstępami, ocena wyników z uwzględnieniem pomocy, wyjaśniany plan dzienny, analiza prób i tematów, stopniowane wskazówki, atlas z zadaniem przestrzennym oraz symulacja z nawigacją, flagami, ocenianiem po zakończeniu i opcjonalnym zweryfikowanym limitem.

Przyjęto przejrzysty algorytm odstępów oparty na jednostkach odpowiedzi. Kamienie milowe są zależne od poprawnych, samodzielnych prób po odczekaniu wyznaczonego czasu. Procent opanowania jest heurystyką, a nie walidowanym psychometrycznie wynikiem. Szczegóły: `src/learning.ts`.

## Etap C

Działa motyw jasny, ciemny i systemowy. Produkcja wspiera PWA i aktywny cache lokalnych zasobów. Sprawdzono programowo mobilny i komputerowy układ Chromium. Testy Playwright obejmują nawigację, ilustracje, ocenę i zapis prób, import, symulację, działanie offline i kopie zapasowe.

## Braki i decyzje

- Pakiet nie dostarcza oficjalnych punktów, szczegółowych kryteriów ani limitu czasu. Wynik opiera się na odsetku i części poprawnych odpowiedzi. Data II etapu jest ustawiana ręcznie, domyślnie licznik orientacyjny kończy się 1 lutego 2027.
- Rozpoznano podpisy klucza na wykresie 6 i zasłonięto je w kopii ćwiczeniowej. W zadaniu 4 usunięto pozostały ślad klucza z transkrypcji i odtworzono czytelne nagłówki macierzy z PDF. W zadaniu 1 rozszerzono kadr z PDF, aby była widoczna pełna skala gujotu. Oryginały pozostają w źródłach.
- Jeden arkusz ogranicza wnioskowanie historyczne. Przy większej liczbie pakietów aplikacja przelicza pokrycie tematów i wielkość próby.
- Atlas oferuje kraje, sprawdzone punkty i wybór ich warstwy. Brak pełnego indeksu nazw, dodatkowych warstw tematycznych, zasięgów zlodowaceń i pełnego pokrycia lokalizacji z arkusza.
- Wymiana danych jest przez kopie JSON. Synchronizacja i wersjonowane zastępowanie pakietów są do dalszej rozbudowy. Nowe rodzaje zadań ponad obsługiwany format mogą wymagać osobnego dostosowania formularzy i oceny.
- Pakiet zawiera autorskie opracowania zgodne z kluczem, bez niezależnej weryfikacji merytorycznej. W zadaniu 4D otwarte pozostaje uzasadnienie z mapą zasięgów zlodowaceń. Trudność pochodzi z oceny autora danych.
- PWA sprawdzono w Chromium. Instalacja na fizycznym telefonie i obsługa w Safari pozostają do weryfikacji.

## Następny krok

Zaimportować drugi przejrzany arkusz zgodnie z DATA_CONTRACT.md. Zweryfikować występujące w nim nowe układy odpowiedzi, scalanie tematów oraz zachowanie wcześniejszych wyników na rzeczywistych danych.
