# Robot Graph Fusion Demo

ilustracyjna aplikacja pokazująca praktyczne użycie biblioteki [`evolutionary-graph-merge`](https://github.com/TOlchawa/evolutionary-graph-merge). Dwa do czterech robotów poruszają się po uproszczonym, dynamicznym świecie, budują lokalne grafy otoczenia i przesyłają je do centrali. Centrala w każdym cyklu ulepsza poprzedni plan scalenia i publikuje aktualny najlepszy wynik.

## Co demonstruje aplikacja

- lokalne, nieskierowane grafy obserwacji generowane osobno dla każdego robota;
- podobieństwo wierzchołków i krawędzi oparte na etykietach, typach, sektorach i sygnaturach sąsiedztwa;
- brak wykorzystywania globalnych identyfikatorów obiektów jako dowodu podobieństwa;
- ciągłą pracę na zmieniających się grafach i zmienną liczbę robotów (2–4);
- kolejne cykle `improve(previousPlan)` zamiast rozpoczynania ewolucji od zera;
- ruch robotów, zbieranie zasobów, stawianie sygnalizatorów, ładowanie, przesuwanie przeszkód i wymianę map;
- scenę Three.js z kamerą orbitalną, lokalne grafy SVG i scalony graf wynikowy;
- komunikację WebSocket z zapasowym odpytywaniem REST;
- responsywny interfejs i instalowalny manifest PWA.

Symulacja jest celowo uproszczona. Stabilne lokalne identyfikatory obserwacji służą wyłącznie zachowaniu ciągłości planu po zmianie pozycji lub sąsiedztwa; funkcje podobieństwa ich nie odczytują. Fitness obliczony dla różnych migawek grafów nie jest ogólnie porównywalny — monotoniczność dotyczy ponownego ulepszania przy niezmienionych danych wejściowych.

## Kolejna implementacja: niepełne obserwacje i niejednoznaczna tożsamość

**Status: planowane rozszerzenie — opis dokumentacyjny, bez implementacji w bieżącej wersji.**

Celem jest dodanie do symulacji sytuacji, w których roboty obserwują te same obiekty i relacje z różnych miejsc, z różną dokładnością oraz z dostępem tylko do części informacji. Centrala nie będzie wtedy otrzymywać jednoznacznej odpowiedzi, czy dwa wierzchołki lub dwie krawędzie są identyczne. Będzie musiała rozważać konkurencyjne hipotezy scalenia na podstawie dostępnych dowodów.

### Perspektywiczne obserwacje wierzchołków

- Każdy robot będzie generować obserwację zależną od swojego położenia, orientacji, odległości od obiektu, zakresu sensora i jakości pomiaru.
- Ta sama rzeczywista encja może zostać zapisana przez jednego robota z pełną etykietą, a przez drugiego z fragmentem etykiety, samą kategorią albo bez etykiety.
- Różne perspektywy mogą też dawać różne przybliżenia położenia, sektoru i sąsiedztwa. Różnica pomiaru nie może być automatycznie traktowana jako dowód, że obiekty są różne.
- Jakość lub pewność pojedynczej obserwacji będzie osobną informacją wejściową. Nie jest ona sama w sobie prawdopodobieństwem tożsamości dwóch wierzchołków.
- Globalny identyfikator encji nadal nie będzie dostępny funkcji podobieństwa ani centrali jako dowód dopasowania.

Przykład: pierwszy robot widzi obiekt kategorii `BEACON` z niepełną etykietą i przybliżonym sektorem, a drugi widzi sygnalizator z pełną etykietą oraz zgodnym sąsiedztwem. Zgodność kategorii, części etykiety, położenia i sąsiedztwa może dawać podobieństwo większe od zera i mniejsze od jeden, ale sam fragment etykiety nie może wymuszać scalenia.

### Niepełne obserwacje krawędzi i relacji

- Robot może wykryć samo istnienie połączenia między wierzchołkami, bez rozpoznania jego rodzaju.
- Inny robot może rozpoznać relację ogólną, a kolejny relację szczegółową, na przykład obserwację, interakcję, bliskość albo wymianę mapy.
- Obserwacje mogą różnić się także pewnością co do końców relacji. Podobieństwo krawędzi powinno uwzględniać zgodność rodzaju relacji oraz podobieństwo obu końców, a nie wyłącznie etykietę krawędzi.
- Relacja szczegółowa i nieokreślona mogą być zgodne, ale nie są automatycznie identyczne. Taka para powinna otrzymywać wynik pośredni zależny od pozostałych dowodów.
- Wykrycie relacji przez jednego robota i brak jej wykrycia przez drugiego nie mogą być same w sobie traktowane jako sprzeczność, jeśli drugi robot nie miał odpowiedniej widoczności.

### Reguły podobieństwa i scalania

- `0` będzie nadal oznaczać rzeczywistą sprzeczność dowodów, a `1` w pełni potwierdzoną tożsamość.
- `0 < podobieństwo < 1` będzie opisywać częściową zgodność obserwacji i hipotezę tożsamości wymagającą porównania z innymi możliwymi dopasowaniami.
- `-1` lub `null` będzie oznaczać brak informacji. Nieznana etykieta, typ relacji albo sąsiedztwo nie mogą być interpretowane jako `0` ani jako dowód zgodności.
- Algorytm ewolucyjny powinien porównywać alternatywne grupowania: pozostawienie obserwacji osobno, scalenie ich lub wybór innego kandydata o podobnych cechach.
- Wspólny fragment etykiety albo zgodność ogólnego typu nie mogą powodować automatycznego łańcuchowego scalenia wszystkich podobnych obiektów.
- Graf wynikowy nadal będzie reprezentować wszystkie bieżące obserwacje wejściowe. Niepewność nie może powodować usuwania obserwacji z wyniku.
- Dla niezmienionych danych wejściowych kolejny cykl nadal ma wychodzić od poprzedniego planu i zastępować go wyłącznie planem o lepszym fitness.

### Prezentacja w interfejsie

Planowane rozszerzenie powinno pokazywać, dlaczego węzły lub krawędzie zostały scalone: warianty etykiet, jakość obserwacji, źródła robotów, zgodne i sprzeczne dowody oraz poziom rozpoznania relacji. Interfejs powinien wyraźnie odróżniać brak danych od dowodu różności oraz podobieństwo pary od jakości pojedynczej obserwacji.

### Kryteria akceptacji przyszłej implementacji

- Ta sama encja obserwowana z dwóch perspektyw z różnymi częściami etykiety może uzyskać podobieństwo pośrednie i zostać scalona po uwzględnieniu dodatkowych dowodów.
- Dwa różne obiekty o takim samym fragmencie etykiety nie są automatycznie uznawane za identyczne.
- Relacja nieokreślona i relacja szczegółowa mogą być zgodne, a wynik zależy również od podobieństwa ich końców.
- Brak zaobserwowania krawędzi przez robota bez widoczności nie jest traktowany jako dowód jej nieistnienia.
- Dane `-1` lub `null` pozostają nieznane i nie wzmacniają ani nie osłabiają dopasowania.
- Testy obejmują zmieniające się położenia i jakość obserwacji, zmienną liczbę robotów, małe grafy oraz powtarzalne ziarna losowe.
- Żadna funkcja podobieństwa ani reguła centrali nie korzysta z globalnych identyfikatorów obiektów świata.

## Technologie

- Java 21, Spring Boot 3.4, Maven;
- biblioteka scalania pobierana z JitPack jako commit `4e0eb70bb9571c6cc505e2e976a49a1b04c0b840`;
- React 19, TypeScript, Vite;
- Three.js i OrbitControls;
- SVG do deterministycznego układu małych grafów.

## Uruchomienie lokalne

Wymagania: JDK 21, Maven 3.9+, Node.js 22+.

### Tryb deweloperski

```bash
npm install
cd backend && mvn spring-boot:run
```

W drugim terminalu, w katalogu głównym:

```bash
npm run dev
```

Otwórz `http://localhost:3000/robot-graph-fusion/`. Vite przekazuje API i WebSocket do backendu na porcie 8085.

### Pakiet produkcyjny

```bash
npm install
npm run build
mvn -f backend/pom.xml clean package
java -jar backend/target/robot-graph-fusion-demo-1.0.0.jar
```

Otwórz `http://localhost:8085/robot-graph-fusion/`. Zbudowany frontend jest kopiowany do `classpath:/static/`, więc jeden JAR obsługuje interfejs, REST i WebSocket.

Domyślnie centrala wykonuje jeden cykl ruchu i scalania co 3 sekundy. Można dodatkowo ograniczyć obciążenie serwera, zwiększając odstęp bez zmiany kodu:

```bash
DEMO_CYCLE_DELAY_MS=5000 java -jar backend/target/robot-graph-fusion-demo-1.0.0.jar
```

### Kontrola jakości

```bash
npm run lint
npm run build
mvn -f backend/pom.xml test
```

Testy backendu obejmują semantyczne podobieństwo, zakres obserwacji, zmiany świata, zmienną liczbę robotów oraz monotoniczne ulepszanie planu dla niezmienionych grafów.

## API

Wszystkie adresy mają prefiks `/robot-graph-fusion`:

- `GET /api/state` — bieżąca migawka symulacji i scalenia;
- `POST /api/control` — sterowanie symulacją;
- `/ws` — strumień kolejnych migawek WebSocket.

Przykładowe żądanie:

```json
{
  "action": "robots",
  "robotCount": 4
}
```

Dostępne akcje: `pause`, `resume`, `reset`, `robots`, `speed`.

## Docker

```bash
docker build -t robot-graph-fusion-demo .
docker run --rm -p 8085:8085 robot-graph-fusion-demo
```

## Wdrożenie na memoritta.com

Aplikacja jest przygotowana do pracy jako samodzielna usługa pod `https://memoritta.com/robot-graph-fusion/`, na prywatnym porcie `8085`. Katalog `deploy/` zawiera:

- `robot-graph-fusion.service` — wyłącznie dedykowaną usługę systemd;
- `nginx-location.conf` — fragment do dodania do istniejącego bloku HTTPS serwera;
- `install.sh` — instalację JAR-a i restart wyłącznie tej usługi.

Nginx musi zachowywać pełny prefiks URI, ponieważ backend ma ustawiony `server.servlet.context-path=/robot-graph-fusion`. Fragment Nginx należy świadomie dołączyć do właściwego bloku `server`; skrypt nie nadpisuje konfiguracji innych aplikacji.

## Struktura

```text
backend/src/main/java/com/memoritta/graphfusion/
├── api/           # DTO migawki i sterowania
├── control/       # cykl aplikacji, REST
├── domain/        # obserwacje i stan świata
├── fusion/        # podobieństwo i ewolucyjne scalanie
├── observation/   # lokalne grafy robotów
├── simulation/    # ruch i interakcje
└── websocket/     # publikacja migawek
src/
├── components/    # scena 3D, grafy, telemetria, sterowanie
├── hooks/         # WebSocket i REST
└── types/         # kontrakt frontend–backend
```
