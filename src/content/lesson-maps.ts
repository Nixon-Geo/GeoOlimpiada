interface LessonMap {
  title: string
  source: string
  reading: string
  file?: string
  credits?: string
  license?: '3.0' | '4.0'
}

const source = 'https://zpe.gov.pl/a/'
const tectonics: LessonMap = {
  title: 'Położenie Polski na tle wielkich jednostek tektonicznych',
  source: source + 'przeczytaj/D1H4Ra56m',
  reading: 'Odczytaj z legendy nazwy jednostek i wskaż, w którym pasie leżą Sudety oraz Karpaty. Zestaw mapę z opisem wieku skał. Granica dużej jednostki nie rozstrzyga rodzaju skały w konkretnej wychodni.',
  file: 'jednostki-tektoniczne.png',
  credits: 'Englishsquare.pl sp. z o.o.',
  license: '3.0',
}
const ice: LessonMap = {
  title: 'Zlodowacenia na obszarze Polski',
  source: source + 'przeczytaj/D1H4Ra56m',
  reading: 'Najpierw odczytaj z legendy wiek granic. Porównaj ich przebieg w północnej i południowej Polsce. Następnie sprawdź, dlaczego na południu profilu można oczekiwać mniej epizodów glacjalnych. Uwzględnij różnice między podziałem na mapie a założeniami arkusza.',
  file: 'zlodowacenia-polski.png',
  credits: 'Englishsquare.pl sp. z o.o.',
  license: '3.0',
}
const bialka: LessonMap = {
  title: 'Lodowiec Białki w Tatrach',
  source: source + 'przeczytaj/D10JdqyWk',
  reading: 'Prześledź przebieg lodowca od górnych partii dolin w stronę przedpola. Zastanów się, jak ukształtowanie dolin kierowało przepływem lodu i gdzie osady mogły zostać złożone przy jego czole.',
  file: 'lodowiec-bialki.png',
  credits: 'Englishsquare.pl sp. z o.o. na podstawie J. Zasadnego, „Topografia Tatr podczas maksimum ostatniego zlodowacenia”',
  license: '3.0',
}
const hotspots: LessonMap = {
  title: 'Rozmieszczenie plam gorąca',
  source: source + 'przeczytaj/DbdFFSztf',
  reading: 'Odszukaj Hawaje i Islandię. Zestaw tę mapę z mapą płyt litosferycznych w tym samym materiale ZPE i sprawdź, która plama leży na granicy płyt. Sama mapa położenia nie pokazuje kierunku ruchu płyty. Do jego wyznaczenia użyj wieku wulkanów z arkusza.',
  file: 'plamy-goraca.webp',
  credits: 'JorisvS, wersja zmodyfikowana na ZPE',
  license: '4.0',
}

export const lessonMaps: Record<string, (LessonMap & { section: number })[]> = {
  'geo.petrology.rocks': [{ ...tectonics, section: 0 }],
  'geo.regional.poland_mountains': [{ ...tectonics, section: 2 }, { ...bialka, section: 3 }],
  'geo.geomorph.glacial': [{ ...ice, section: 3 }, { ...bialka, section: 1 }],
  'geo.tectonics.hotspots': [{ ...hotspots, section: 0 }],
  'geo.soils.poland': [{
    section: 0,
    title: 'Interaktywna mapa glebowa Polski',
    source: source + 'grafika-interaktywna/D15TvCPZu',
    reading: 'Porównaj zasięg gleb na obszarach wyżynnych, nizinnych i w dolinach rzek. Dobierz do dwóch obszarów prawdopodobne skały macierzyste, a potem sprawdź, czy opis profilu potwierdza wniosek z mapy.',
  }],
  'geo.hydro.europe': [{
    section: 1,
    title: 'Zlewiska i dorzecza Polski',
    source: source + 'grafika-interaktywna/DNn7BqXEL',
    reading: 'Znajdź obszary Polski odwadniane poza Bałtykiem. Powiąż jeden z nich z dorzeczem Łaby albo Dunaju i prześledź kierunek odpływu aż do morza.',
  }],
  'geo.atmosphere.foehn': [{
    section: 0,
    title: 'Schemat powstawania fenu',
    source: source + 'grafika-interaktywna/D1DAnDSSJ',
    reading: 'Na przekroju rozpoznaj stronę nawietrzną i zawietrzną. Zaznacz w myślach odcinki ochładzania oraz ogrzewania i sprawdź, gdzie zaczyna się kondensacja.',
  }],
}
