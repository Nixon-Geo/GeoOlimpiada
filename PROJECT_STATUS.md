# Stan projektu

## Aktywna biblioteka LI i LII

LII P1 · ded03b4 · Pages 51820819157. 7 zadań, 41 pól. Porównano klucz, poprawiono nagłówki 2 i wybór 7C. Sześć testów oraz sprawdzenie publiczne wszystkich 7 widoków, 375 i 1280 px.

Wdrożenie 69f15c8, GitHub Pages 51820547896, sprawdzone publicznie. 6 arkuszy, 37 zadań, 246 jednostek. Starsze materiały i historia zachowane. Przywracać pojedynczo w src/content/worksheet-folders.ts po kontroli LII i LI. Wcześniejsze liczby poniżej dotyczą historii projektu.

## Ponowna kontrola PDF

ZIP zawiera 38 plików, 37 różnych kluczy, jeden duplikat XLVIII P3. scripts/audit_zip.py porównał sumy i zarejestrował 274 numery zadań w scripts/archive-reviews/inventory.json. Znaczniki literowe wymagają ręcznego rozwinięcia do wierszy i pól. Poprzednie odrzucenia ze względu na datę wymagają ponownej oceny.

XXXIX P1 zweryfikowano z oryginałami. Uzupełniono zadania 1, 2, 3 i 5, zachowano zadanie 4. Razem 5 zadań i 43 pola, w tym 3 samooceny obliczeń. Brak podanej punktacji. Kontrola widoku w Chromium 375 i 1280 px. Baza po partii ma 25 arkuszy, 72 zadania i 404 pola. Pozostałe 36 arkuszy w trakcie audytu.

## Finalizacja przed II etapem

Wersja `43ddefb` została opublikowana w [oficjalnym wydaniu GitHub Pages](https://nixon-geo.github.io/GeoOlimpiada/) w [uruchomieniu 51816613135](https://github.com/Nixon-Geo/GeoOlimpiada/actions/runs/51816613135). Sumy kontrolne wszystkich 25 publicznych zestawów pytań są zgodne z kompilacją.

Na oficjalnej stronie w mobilnym Chromium sprawdzono kolejkę niezrobionych, automatyczny zapis wyniku, przejście dalej, kolejkę błędów oraz pełną etykietę odpowiedzi po przywróceniu szkicu. W pełnym przebiegu Playwright zaliczono 48 z 53 testów. Pozostałe pięć zaliczono w powtórkach z jednym procesem testowym. W dwóch testach offline wydłużono oczekiwanie na instalację pamięci podręcznej większego archiwum.

Pełne opisy wariantów są wyświetlane w listach, przy wyborach na diagramach, po zaznaczeniu i po sprawdzeniu. Słownik może pochodzić z legendy w oryginalnym tekście albo z metadanych zweryfikowanego arkusza. Zapis i ocenianie nadal korzystają z oryginalnego kodu.

Wersja użytkowa korzysta z 25 arkuszy, 68 zadań i 365 podpunktów. W stosunku do wersji z 6 arkuszami doszły 32 zadania i 125 podpunktów. Dodatkowe arkusze są wyborem zakwalifikowanych zadań z edycji XXXV–L. Sprawdzono zgodność identyfikatorów, odpowiedzi i punktacji wszystkich 240 dotychczasowych podpunktów z wydaniem poprzedniej partii.

Wśród 343 kandydatów z istniejącego rejestru jest 38 zakwalifikowanych zadań, 9 odrzuconych i 296 wciąż wymagających weryfikacji. Niektóre zakwalifikowane zadania zawierają tylko niezależne, sprawdzone podpunkty. Rejestr wskazuje wyłączenia. Skrypty archive_marks.py i archive_checks.py wiążą dokładne brzmienie odpowiedzi z kolorem tekstu lub wektorowym krzyżykiem w kluczu. archive_release.py przypina sumy PDF-ów i dopuszcza wyłącznie pozycje z manifestu przeglądu. Zalecenia dotyczące danych zmiennych i stan nieukończonych prac znajdują się w scripts/archive-reviews/registry.json. Przetwarzanie korzystało z PDF-ów już pobranych w archive-work.

Biblioteka na telefonie pokazuje wydania, zwinięte wiersze arkuszy i mały licznik. Na ekranie startowym działają trzy kolejki. Niezrobione uwzględniają szkice i niedokończone zadania. Do poprawy pokazuje podpunkty z błędną ostatnią odpowiedzią. W kolejkach wynik zadania ocenianego automatycznie zapisuje się po sprawdzeniu, a przy samoocenie można go zapisać po zatwierdzeniu oceny. Po informacji zwrotnej przycisk prowadzi do kolejnego zadania odpowiedniego dla danej kolejki. Format IndexedDB i Firebase pozostał zgodny z dotychczasowym zapisem.

## Archiwum II stopnia

Oficjalny indeks XXXIII–LII obejmuje 60 pozycji. Pierwszy przebieg pominął 4 arkusze w bazie i 9 pozycji bez osobnej oficjalnej pary. Dla 47 par wyodrębniono 343 zadania z dopasowaniem numeru w kluczu. To kandydaci, nie zatwierdzone odpowiedzi. Wyniki w archive-work i migawka w scripts/archive-reviews/registry.json. Skrypty archive_worksheets.py i archive_release.py oraz instrukcja w DATA_CONTRACT.md.

Z części 2 i 3 LI OG zakwalifikowano zadania 9, 11, 12B/D, 14, 16 i 17. To 6 zadań i 41 podpunktów. Pozostałe wymagają weryfikacji. Pilotaż zachowuje oryginalne PDF-y, odnośniki do stron klucza, polecenia, tabelę modeli Ziemi, przekrój geologiczny i pola na schemacie jaskini. Punktacja pozostaje pusta. Baza ma teraz 6 arkuszy, 36 zadań i 240 podpunktów. Następna partia zaczyna się od pozostałych zadań z LI, następnie od L.

Prywatny podgląd udostępnia kompilację `f5a0140`. Kompilacje produkcyjna i prywatna oraz wszystkie 32 testy Playwright przeszły. Na ekranie 375 px sprawdzono 41 nowych pól z oficjalnymi kluczami i zapis wyników. Import próbnej partii potwierdził przyjęcie poprawnego pakietu pomiędzy dwoma duplikatami.

## Biblioteka arkuszy i pierwsze przejście

Zadania olimpijskie grupują edycje, etapy i zwinięte arkusze. Liczniki i paski pokazują ukończenie oraz opanowanie, także przy filtrowaniu. Status wylicza się z istniejących szkiców, aktywnych symulacji i prób. Nierozwiązane jednostki lub niepełne pola pozostają w toku. Po pierwszym przejściu kolejka zbiera kompletne zadania z błędami. Przy opanowaniu liczy się najnowsza ocena każdego podpunktu. Plan i ekran startowy kierują najpierw do zadań z niepełnym pokryciem.

Listy odpowiedzi korzystają ze wspólnych opisów z polecenia lub metadanych. Długie warianty i materiały można otworzyć w trakcie pracy. Oryginalne wartości odpowiedzi i format zapisu pozostały kompatybilne.

Import obsługuje wybór partii ZIP-ów. Polecenia extract i pack w scripts/worksheet.mjs wspierają przygotowanie następnych pakietów z PDF-ów. Instrukcja jest w DATA_CONTRACT.md. Załączony ZIP odpowiada obecnej części 1 LII OG. Partie archiwalne opisano powyżej.

## Plan i diagnostyka przed II etapem 2027 · prywatny podgląd

Audyt objął cztery części z dwóch edycji, 30 zadań, 38 tematów i 199 podpunktów. Wszystkie zapisane klucze przechodzą przez funkcję oceniania. Brak oficjalnych punktów i limitów. Każdy identyfikator tematu występuje w jednej części. Format dopasowania obejmuje 123 podpunkty w czterech częściach. Liczność podpunktów zależy od podziału zadań.

| Priorytet po audycie | Wpływ | Koszt | Ryzyko |
| --- | --- | --- | --- |
| Plan proponował też świeżo ćwiczone tematy i ponownie przydzielał cały budżet. Dodano bloki, przeplatanie i bezpośrednie przejście do zadania. | wysoki | średni | średnie |
| Średnia wielokrotnych prób maskowała trudności. Dodano pomiar po przerwie, mapę tematów i diagnostykę ostatnich odpowiedzi. | wysoki | mały | małe |
| Rozpoznawanie klucza mogło zastąpić rozumowanie. Dodano 38 autorskich ćwiczeń z rozwiązaniami, dwie serie punktów w atlasie i modelowy klimatogram. | wysoki | średni | małe |
| Ujednolicenie tematów kolejnych roczników i prognoza punktowa po uzyskaniu kryteriów i walidacji. Odłożone. | wysoki | duży | wysokie |

Plan liczy różne zadania z odpowiedzią zapisaną w bieżącym dniu lokalnym. Budżet to orientacyjne bloki po 15 min. W rankingu uwzględnia termin, błędy, pomoc, opanowanie, trudność i występowanie działu, formatu oraz tematu w arkuszach. Ostatnie 21 dni wzmacnia nacisk na powtórki i trudność. Wskaźnik gotowości liczy poprawną samodzielną próbę po minimum 20 h od poprzedniej, z aktywną serią i terminem w przyszłości. Próg jest heurystyczny. Klasyfikacja umiejętności w src/learning.ts oznacza dominującą czynność. Ćwiczenia w src/Transfer.tsx i atlasie służą samoocenie. Wyliczenia korzystają z zapisanych prób, bez migracji i dodatkowych zapisów Firebase.

Ograniczenia architektoniczne obejmują rozbudowane renderowanie wyjątków w Task.tsx, ponowny odczyt lokalnej historii po zdalnej zmianie wyniku i zależność importowanych ZIP-ów od urządzenia. Pierwszą próbę dzienną z podpowiedzią wykluczamy z wykresu. Zadanie otwarte może obejmować samoocenę. Po sprawdzeniu trzeba użyć „Zapisz wynik”.

## Wydanie LI, część 1 oraz LII, część 2

Od wersji `339b733` podgląd dla właściciela działa w Sites jako „GeoOlympiad – prywatny podgląd”. Aktualizuj ten sam projekt z dostępem wyłącznie dla właściciela, kompilując w trybie `private-preview`. Port 3000 służy wyłącznie do lokalnych testów. Dane testowe w IndexedDB są przypisane do adresu. Szczegóły w ignorowanym pliku `podglad-sites.local`.

W zadaniu 5 LI OG diagram Venna w ćwiczeniach i symulacji jest rysowany wektorowo. Kwadratowe pola wyboru liter mają co najmniej 44 × 44 px. W omówieniu lewego koła poprawiono liczbę śródlądowych państw UE na pięć. Słowenia ma dostęp do Adriatyku.

Po akceptacji właściciela opublikowano `69145ff` na [GitHub Pages](https://github.com/Nixon-Geo/GeoOlimpiada/actions/runs/49399696157). W Chromium przy szerokości 375 px sprawdzono publiczną listę 30 zadań, po jednym zadaniu z każdego arkusza oraz obecność trzech pól na diagramie w zadaniu 5 LI OG.

- `P1-odp.pdf` to LI OG, część 1, zadania 1–8. Pakiet `public/materialy-li-p1` ma 59 jednostek odpowiedzi. W zadaniu 3 PDF lokalizuje zbiornik powyżej Nowego Sącza. Zachowano oryginał, w omówieniu wyjaśniono rzeczywiste położenie Rożnowa poniżej miasta.
- `P2_O_LII.pdf` to LII OG, część 2, zadania 8–15. Pakiet `public/materialy-p2` ma 53 jednostki odpowiedzi. W 13D nazwa Niagara oraz część państw były już wpisane w arkuszu. Uczestnik uzupełnia tylko puste pola.
- Łącznie 4 arkusze, 30 zadań i 199 jednostek odpowiedzi. Doszło 20 krótkich lekcji i 16 ilustracji ćwiczeniowych. Klucze pochodzą z przekazanych rozwiązań. Oba arkusze nie podają punktacji ani limitu czasu.
- `src/data.ts` waliduje wielokolumnowe tabele i pozycje pól na ilustracjach. `src/Task.tsx` wykorzystuje te same odpowiedzi w powiększeniu, ćwiczeniach i symulacji. `tests/editions.spec.ts` sprawdza poprawne odpowiedzi dla obu arkuszy, symulacje i niezależne szkice obu zadań nr 8 offline.
- Kompilacje produkcyjna i prywatna oraz 26 testów Chromium zakończone powodzeniem. Sprawdzono szerokości 375 i 1280 px.

## Wydanie LII OG, część 3

Zasady kontynuowania projektu są w [AGENTS.md](AGENTS.md). W zadaniach 16–22 przywrócono pełne polecenia z PDF-u. W 17 widać wszystkie trzy zdania i pięć miejscowości. W zadaniach 17–20 i 21A odpowiedzi umieszczono w tabelach, które na telefonie układają się w pojedyncze wiersze z etykietami. W 21B warianty zachowują brzmienie z PDF-u oraz dotychczasowe wartości w szkicach. Zmiany dotyczą tylko części 3. Przy dodawaniu kolejnych arkuszy porównaj wszystkie polecenia i warianty z oryginałem.

W zadaniu 16 wbudowanego arkusza wybór A–E jest w kwadracie przy każdej mapie. Na wąskim ekranie mapy są jedna pod drugą. Kliknięcie mapy powiększa ją i pozwala zmienić odpowiedź. W ćwiczeniach i symulacji zachowano pełne wartości odpowiedzi w szkicach oraz identyfikatory pól. Kadry w `NetworkMaps` w `src/Task.tsx` wykorzystują dotychczasową ilustrację 458 × 349 pkt.

Wydanie `7574855` opublikowano 13 grudnia 2026 r. na [GitHub Pages](https://nixon-geo.github.io/GeoOlimpiada/). [Wdrożenie](https://github.com/Nixon-Geo/GeoOlimpiada/actions/runs/49143799967) zakończyło się pomyślnie. Zweryfikowano publiczną kompilację i pakiet części 3. Część 1 pozostaje w `public/materialy`. Drugi wbudowany pakiet w `public/materialy-p3` zawiera zadania 16–22 z pliku P3-odp_LII.pdf, 46 pól, 9 krótkich lekcji, 6 ilustracji ćwiczeniowych i klucz. Razem 14 zadań, 87 pól, 18 lekcji. Dotychczasowe identyfikatory i magazyny postępów pozostały bez zmian. Procent wykonania całej biblioteki ma większy mianownik. Dodatkowe pakiety ZIP pozostają lokalne.

Procedura podglądu po testach: `npm run build -- --mode private-preview`, następnie serwuj tylko katalog dist na prywatnym porcie HTTP. Ten tryb wyłącza Firebase i rejestrację service workera. Używaj osobnego adresu. Wydanie produkcyjne korzysta z normalnej kompilacji, Google, Firebase Spark i PWA. Nie wysyłaj zmian na GitHub przed zgodą użytkownika.

W 16 usunięto litery z map, w 22 odpowiedzi są poza kadrem. W 17 zachowano Gliwice zgodnie z kluczem i wyjaśniono zmianę produkcji. W 18 akceptowane są warianty nazwy Niemiec, a w 21 B3 przedział 21,5–22,7%. Brak oficjalnej punktacji i czasu. Opracowania autorskie bez niezależnej recenzji. Testy części 3 są w `tests/part3.spec.ts`.
Weryfikacja 13.12.2026 — kompilacja produkcyjna i prywatna poprawne, 22/22 testów Chromium uruchomionych kolejno, w tym 46 odpowiedzi na ekranie 375 px i zapis symulacji offline. W równoległym przebiegu raz nie odtworzono szkicu zadania 1 po natychmiastowym przeładowaniu. Obserwować przy kolejnych zmianach. Podgląd lokalny wyświetlił 14 zadań, bez żądań zewnętrznych przy otwarciu zadania 16.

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

## Braki i decyzje z pierwszego wydania

- Pakiet nie dostarcza oficjalnych punktów, szczegółowych kryteriów ani limitu czasu. Wynik opiera się na odsetku i części poprawnych odpowiedzi. Data II etapu jest ustawiana ręcznie, domyślnie licznik orientacyjny kończy się 1 lutego 2027.
- Rozpoznano podpisy klucza na wykresie 6 i zasłonięto je w kopii ćwiczeniowej. W zadaniu 4 usunięto pozostały ślad klucza z transkrypcji i odtworzono czytelne nagłówki macierzy z PDF. W zadaniu 1 rozszerzono kadr z PDF, aby była widoczna pełna skala gujotu. Oryginały pozostają w źródłach.
- Cztery arkusze z dwóch edycji ograniczają wnioskowanie historyczne. Przy większej liczbie pakietów aplikacja przelicza pokrycie tematów i wielkość próby.
- Atlas oferuje kraje, sprawdzone punkty i wybór ich warstwy. Brak pełnego indeksu nazw, dodatkowych warstw tematycznych, zasięgów zlodowaceń i pełnego pokrycia lokalizacji z arkusza.
- Kopie JSON uzupełniają synchronizację postępów przez Firebase. Wersjonowane zastępowanie pakietów pozostaje do rozbudowy. Nowe rodzaje zadań ponad obsługiwany format mogą wymagać osobnego dostosowania formularzy i oceny.
- Pakiet zawiera autorskie opracowania zgodne z kluczem, bez niezależnej weryfikacji merytorycznej. W zadaniu 4D otwarte pozostaje uzasadnienie z mapą zasięgów zlodowaceń. Trudność pochodzi z oceny autora danych.
- PWA sprawdzono w Chromium. Instalacja na fizycznym telefonie i obsługa w Safari pozostają do weryfikacji.

## Historyczny plan po pierwszym wydaniu

Kolejne arkusze i poprawki przygotowywać według AGENTS.md, zaczynając od prywatnego podglądu.
