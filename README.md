# Kaizen.io — Mobilne Audyty Produkcji i 5S

Kompletny prototyp aplikacji webowej **PWA (Progressive Web App)** w stylistyce **Industrial Clean**, zaprojektowany w podejściu **Mobile-First** (obsługa jednym kciukiem na hali produkcyjnej) z responsywnym panelem desktopowym dla kierownictwa i dyrekcji.

## Stos technologiczny
- **React 18 + Vite 6 + TypeScript**
- **Tailwind CSS** (styl Industrial Clean: `#F8FAFC` / `#FFFFFF` / `#0F172A`, statusy Emerald / Red / Amber)
- **lucide-react** (ikony przemysłowe i nawigacyjne)
- **jsPDF + html2canvas** (generowanie dwóch niezależnych raportów A4 PDF z pełną obsługą polskich znaków UTF-8: `ą, ć, ę, ł, ń, ó, ś, ź, ż`)
- **Offline-First (`localStorage` + Service Worker + Web App Manifest)**

## Szybkie uruchomienie

> **Wymagania:** Zainstalowane środowisko **Node.js LTS** (v18+ lub v20+).  
> *(Jeśli na systemie Windows nie ma jeszcze Node.js, zainstaluj go w PowerShell komendą: `winget install OpenJS.NodeJS.LTS`, a następnie uruchom ponownie terminal).*

```bash
npm install
npm run dev
```

Budowanie wersji produkcyjnej:

```bash
npm run build
npm run preview
```

## Kluczowe funkcjonalności
1. **Ekran Startowy** — nagłówek z edytowalną nazwą firmy (*Zakład Produkcyjny Alfa Sp. z o.o.*), średnim wynikiem zakładu (`84%` w danych demo), dużym przyciskiem `ROZPOCZNIJ NOWY AUDYT` oraz kartami statusu wszystkich linii produkcyjnych.
2. **Konfiguracja Audytu** — wybór linii, zmiany (`Zmiana I / II / III`), przypisanego Mistrza Linii, szablonu 5S oraz audytora.
3. **Aktywny Audyt na Hali** — Sticky Header z wynikiem na żywo, 3 duże przyciski oceny pod kciuk (`OK`, `BŁĄD / DO POPRAWY`, `N/D`) oraz rozwijany Panel Niezgodności:
   - Aparat (`capture="environment"`) z automatyczną kompresją Canvas API (max `800px`, JPEG `0.7`),
   - Priorytet (`Niski`, `Średni`, `Krytyczny BHP/Stop`),
   - Zalecenie Kaizen z **dyktowaniem głosowym po polsku** (`SpeechRecognition` `pl-PL`),
   - Szybki wybór terminu realizacji (`Dziś`, `Do jutra`, `Do piątku` + kalendarz).
4. **Dwa niezależne raporty PDF (A4, UTF-8)**:
   - **Raport Zarządczy (dla Dyrekcji)** (`Kaizen_io_Raport_Zarzadczy_...pdf`) — 1 strona A4: wynik główny, rozbicie na 5 filarów 5S, tabela porównawcza wszystkich linii zakładu oraz tabela wyłącznie usterek Krytycznych (bez zdjęć).
   - **Karta dla Mistrza Linii (Shopfloor)** (`Kaizen_io_Karta_Mistrza_...pdf`) — imienna karta działań korygujących na tablicę przy linii ze wszystkimi usterkami, zdjęciami z aparatu, wyróżnioną ramką Kaizen, terminem i kratką `[ ] Wykonano / Podpis mistrza`.
5. **Historia i Trendy** — interaktywny wykres SVG trendu wyników względem celu zakładu, ranking linii produkcyjnych oraz archiwum z możliwością ponownego pobrania obu plików PDF.
6. **Ustawienia** — edycja nazwy firmy, dodawanie/usuwanie linii i mistrzów zmian, edycja pytań w 5 filarach 5S oraz przycisk *Resetuj dane demo*.
