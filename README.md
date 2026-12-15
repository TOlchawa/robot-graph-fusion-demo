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
