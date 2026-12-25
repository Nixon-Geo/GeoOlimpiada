# Kontrakt pakietów edukacyjnych 1.0.0

Jeden ZIP opisuje jeden arkusz, czyli edycję, etap i część. Wspólny katalog nadrzędny w ZIP jest opcjonalny. Nazwy plików i ścieżki są rozróżniane według wielkości liter. Aktualny egzemplarz znajdziesz w `public/materialy`.

| Plik | Wymagania |
| --- | --- |
| `questions.json` | `schema_version`, `dataset_type: "questions"`, `edition_id`, `parents` oraz `items`. |
| `topics.json` | `schema_version`, `dataset_type: "topics"`, `items`. |
| `learning_materials.json` | `schema_version`, `dataset_type: "learning_materials"`, `items`. |
| `exercise_review.json` | Opcjonalne metadane przeglądu, wymagane do aktywacji konkretnych ćwiczeń. |
| `illustrations/` | PNG, JPEG, WebP lub GIF. Zachowuj opis, stronę i współrzędne wycinka `bbox_pt` z PDF. |
| `source.pdf`, `source_transcription.txt`, `analysis_report.md`, `schema.json` | Opcjonalne źródła i dokumentacja. Walidator używa lokalnej, zaufanej kopii schematu. |

## Zależności

Przykład identyfikatorów i referencji, pokazujący fragmenty pól. Pełny wzór pól obowiązkowych, ograniczeń i typów to `public/materialy/schema.json`.

```json
{
  "edition_id": "OG_053",
  "parents": [
    {"id": "OG_053_II_P1_Q01", "part_ids": ["OG_053_II_P1_Q01_A"]}
  ],
  "items": [
    {
      "id": "OG_053_II_P1_Q01_A",
      "parent_id": "OG_053_II_P1_Q01",
      "stage": 2,
      "session": 1,
      "subpart_id": "A",
      "topic_ids": ["geo.hydro.europe"],
      "points": null,
      "grading_criteria": null
    }
  ]
}
```

- Zadanie główne ma wspólny tekst i uporządkowaną listę `part_ids`, strony, numer oraz kopię oryginalnego tekstu z kluczem. Każdy podpunkt wskazuje ten sam arkusz, numer oraz `parent_id`.
- Podpunkt przechowuje polecenie, typ, `data`, klucz `answer`, kryteria, punktację, trudność od 1 do 5, powiązania tematyczne, wyjaśnienie i jego pochodzenie. Używaj `null` dla brakującej punktacji. Typ `otwarte` i klucz tekstowy uruchamiają samoocenę. `data.options` może być listą opcji, a `answer` liczbą, napisem, tablicą lub obiektem pól. Dla kolejności użyj typu `ustalanie kolejności` i klucza zachowującego kolejność. Dla nowych typów sprawdź renderowanie i ocenianie przed udostępnieniem.
- Temat ma dział, temat nadrzędny, nazwę zagadnienia, pojęcia, umiejętności, treść, `related_topic_ids` i `question_ids`. Ten ostatni odsyłacz powinien odpowiadać `topic_ids` w zadaniach. Identyfikatory tematów można współdzielić między arkuszami. Aplikacja scala referencje i zachowuje treści lekcji dostępne dla każdej edycji.
- Lekcja ma `topic_id`, treść, zakres i stan weryfikacji, pojęcia, umiejętności, oryginalne ćwiczenia i zalecane rozszerzenia. Nie zmieniaj identyfikatorów istniejących danych, jeśli ich znaczenie nie uległo zmianie.

## Kontrola wersji ćwiczeniowej

```json
{
  "version": 1,
  "texts": {"OG_053_II_P1_Q01": "Polecenie przepisane ze źródła bez oznaczeń klucza."},
  "assets": {"illustrations/mapa.png": "illustrations/mapa_cwiczenie.png"},
  "fields": {"OG_053_II_P1_Q01_A": {"a": "Etykieta pola z polecenia"}}
}
```

W `texts` potwierdź tekst każdego zadania. W `assets` podaj ścieżkę ćwiczeniową każdej używanej ilustracji. Po kontroli można podać tę samą ścieżkę po obu stronach. Dodatkowe etykiety są opcjonalne. Pole `duration_minutes` (liczba całkowita 1–600) dodaj dopiero po potwierdzeniu oficjalnego limitu.

Arkusz z brakami trafia do biblioteki i statystyk źródłowych. Zadanie bez przejrzanego tekstu lub kompletu przejrzanych ilustracji pozostaje zablokowane. W tym wydaniu zaimportowane pakiety się nie nadpisują. Popraw wersję ćwiczeniową przed importem. Odrzucana jest powtórka tego samego arkusza, kolizja identyfikatorów zadań oraz nieobsługiwana wersja formatu. Przyszłe wersje formatu wymagają jawnej migracji do modelu aplikacji.

Opcjonalne `coaching` w `exercise_review.json` mapuje identyfikator podpunktu na `hint` (naprowadzenie bez klucza), `reasoning` (tok rozumowania) oraz `trap` (typowy błąd). Omówienie pojawia się po sprawdzeniu lub na najwyższym poziomie podpowiedzi. Lekcja może zawierać `worked_example` z polami `title` i `text`, pokazujący zastosowanie materiału.

Opcjonalne `layouts` w `exercise_review.json` mapuje identyfikator zadania na bloki w kolejności czytania. Blok `text` może zawierać pole tekstowe lub wybór w miejscu `{{ID_podpunktu}}` albo `{{ID_podpunktu:kod_pola}}`. Pozostałe bloki to `art` ze ścieżką z `assets`, `charts` z mapą podpunktów na ścieżki wykresów, `table: true` dla tabeli dopasowań oraz `part` z identyfikatorem podpunktu i `kind: "field" | "options" | "stages"`. Układ musi obejmować wszystkie podpunkty zadania. `data.answer_format: "exact_text"` oznacza krótką odpowiedź z jednym konkretnym kluczem, sprawdzaną po opuszczeniu pola.

## Polecenia i tabele w układzie ćwiczeniowym

Zachowaj pełne brzmienie poleceń, uwag i wariantów zgodnie z `AGENTS.md`. W `exercise_review.json` blok układu `{"rows":["OG_052_II_P3_Q17_1","OG_052_II_P3_Q17_2"],"headers":["Produkty przetwórstwa przemysłowego","Miejscowość"],"answerFirst":false}` wyświetla wiersze w kolejności identyfikatorów. Każdy wiersz łączy treść `prompt` z polem odpowiedzi. Ustaw `answerFirst` na `true`, jeśli odpowiedź jest w pierwszej kolumnie, i podaj nagłówki w kolejności z arkusza. Wszystkie podpunkty zadania muszą wystąpić w jego układzie.

Dla bloku `kind: "options"` można podać `data.option_labels` w tej samej kolejności co `data.options`. Pozwala to odtworzyć formy gramatyczne z PDF-u i zachować wartości używane przez wcześniejsze szkice oraz klucz.

## Kolejne arkusze i opisy wariantów

- Opcjonalne pole `school_year` w `questions.json` ma postać `2025/2026`. Dla oficjalnego identyfikatora `OG_NNN` aplikacja może wyliczyć rok z numeru edycji.
- Słownik `data.option_texts` przechowuje pełne brzmienie wariantu bez litery, np. `{"A":"komin wulkaniczny przebijający wapienie"}`. Dla konkretnego pola tabeli można podać `{"genesis":{"A":"komin wulkaniczny przebijający wapienie"}}`. Pole `data.field_options` pozwala zdefiniować wartości list, np. `{"genesis":["A","B"]}`. Wartości w szkicach i kluczu nadal używają kodów. Proste legendy aplikacja rozpoznaje z przejrzanego tekstu. Gdy litera ma różne znaczenie w kilku podpunktach, podaj jawne opisy.
- Pole `answer: null` sygnalizuje brak klucza. Aplikacja zgłasza brak w ustawieniach pakietu. Punktację dodawaj wyłącznie na podstawie źródła.

## Przygotowanie i import partii

```sh
node scripts/worksheet.mjs extract ARKUSZ.pdf katalog KLUCZ.pdf
node scripts/worksheet.mjs pack katalog pakiet.zip
```

Pierwszy krok wymaga Popplera. Zachowuje PDF-y i wyodrębnia tekst z układem. W katalogu uzupełnij `questions.json`, `topics.json`, `exercise_review.json` i ilustracje. Porównaj polecenia, warianty, tabele, ilustracje i klucz z PDF-ami. Bez osobnej transkrypcji klucza przekaż tylko dwa argumenty po poleceniu `extract`. Narzędzie `pack` waliduje strukturę i sprawdza wskazane ilustracje. Gdy etap przygotowania pomija lekcje, tworzy pustą kolekcję materiałów.

Wybierz gotowe pliki ZIP razem w Ustawieniach. Aplikacja zapisuje każdy poprawny pakiet osobno i zgłasza odrzucone pliki. Tożsamość arkusza wynika z edycji, etapu i części, a kolizje identyfikatorów zadań są odrzucane. Otwórz każdy arkusz i sprawdź jego pola, materiały i ocenianie.

## Oficjalne archiwum II stopnia

```sh
python3 scripts/archive_worksheets.py --edition 51
python3 scripts/archive_worksheets.py
python3 scripts/archive_release.py scripts/archive-reviews/LI-P2.json KATALOG --zip PAKIET.zip
```

Skrypty wymagają Pythona, PyMuPDF, lxml i Popplera. Pierwsze polecenie przetwarza jedną edycję, drugie wszystkie pary w oficjalnej tabeli w kolejności od najnowszej. `--refresh` odświeża indeks. `archive-work/registry.json` i katalogi edycji przechowują sumy, PDF-y, ekstrakcję i kandydatów. Migawkę rejestru zapisano w `scripts/archive-reviews/registry.json`. Pełne dopasowanie numerów nigdy samo nie kwalifikuje zadania. Skany bez warstwy tekstowej są oznaczane do OCR lub przeglądu.

Manifest zweryfikowanego arkusza przypina sumy obu PDF-ów i opisuje tylko dopuszczone podpunkty. Konwerter sprawdza oznaczenia kolorystyczne w kluczu dla obsługiwanych luk. Przy zaznaczonych kwadratach i tabelach indeksy odpowiedzi wynikają z odczytu wskazanej strony oficjalnego klucza. Zadania z nieobsługiwanym kluczem wymagają oddzielnej kwalifikacji. Pole `archive_selection: true` oznacza wybrane zadania z arkusza. Pole `official_source` wskazuje oba dokumenty i strony. Arkusze bez jawnej punktacji przechowują `points: null`.

Dla legendy wspólnej dla całego zadania można podać `exercise_review.option_texts`, czyli mapę `ID_zadania → kod → opis`. Warianty z legendy graficznej powinny opisywać to, co jest oznaczone na mapie, wykresie lub diagramie, bez ujawniania rozwiązania. Opisy wpływają na listę wariantów, tekst po zaznaczeniu i informację po sprawdzeniu. Pole odpowiedzi i klucz zachowują kod.
