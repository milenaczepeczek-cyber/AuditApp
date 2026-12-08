import {
  AppStateData,
  AuditAnswer,
  AuditQuestion,
  AuditTemplate,
  CompletedAudit,
  DashboardWidgetConfig,
  Foreman,
  PILLARS_5S,
  ProductionLine,
  ScheduledAuditRule,
} from '../types';

function createDemoPhotoSvgDataUrl(
  title: string,
  subtitle: string,
  accentHex: string,
  code: string
): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">
    <rect width="640" height="400" fill="#09090B"/>
    <rect x="16" y="16" width="608" height="368" rx="14" fill="#18181B" stroke="#3F3F46" stroke-width="2"/>
    <line x1="16" y1="300" x2="624" y2="300" stroke="#F59E0B" stroke-width="6" stroke-dasharray="18 12"/>
    <rect x="44" y="44" width="185" height="34" rx="8" fill="${accentHex}"/>
    <text x="58" y="66" fill="#FFFFFF" font-family="Segoe UI, Arial, sans-serif" font-size="14" font-weight="bold">${code}</text>
    <g transform="translate(260, 95)">
      <polygon points="60,10 115,105 5,105" fill="none" stroke="${accentHex}" stroke-width="7" stroke-linejoin="round"/>
      <line x1="60" y1="45" x2="60" y2="75" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round"/>
      <circle cx="60" cy="91" r="4.5" fill="#FFFFFF"/>
    </g>
    <text x="320" y="242" text-anchor="middle" fill="#FAFAFA" font-family="Segoe UI, Arial, sans-serif" font-size="21" font-weight="bold">${title}</text>
    <text x="320" y="272" text-anchor="middle" fill="#A1A1AA" font-family="Segoe UI, Arial, sans-serif" font-size="15">${subtitle}</text>
    <text x="44" y="346" fill="#71717A" font-family="Segoe UI, Arial, sans-serif" font-size="13">DOKUMENTACJA FOTO KAIZEN.IO • HALA PRODUKCYJNA</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const DEMO_FOREMEN: Foreman[] = [
  {
    id: 'foreman-1',
    name: 'Marek Kowalski',
    role: 'Mistrz Montażu',
    defaultShift: 'Zmiana I',
  },
  {
    id: 'foreman-2',
    name: 'Anna Nowak',
    role: 'Mistrz Pakowania i Konfekcji',
    defaultShift: 'Zmiana II',
  },
  {
    id: 'foreman-3',
    name: 'Piotr Wiśniewski',
    role: 'Mistrz Logistyki i Magazynu',
    defaultShift: 'Zmiana I',
  },
  {
    id: 'foreman-4',
    name: 'Katarzyna Lewandowska',
    role: 'Mistrz Zmiany Nocnej',
    defaultShift: 'Zmiana III',
  },
];

export const DEMO_LINES: ProductionLine[] = [
  {
    id: 'line-a',
    name: 'Linia Montażowa A',
    code: 'LMA-01',
    defaultForemanId: 'foreman-1',
  },
  {
    id: 'line-b',
    name: 'Linia Pakowania B',
    code: 'LPB-02',
    defaultForemanId: 'foreman-2',
  },
  {
    id: 'line-mag',
    name: 'Magazyn Komponentów',
    code: 'MAG-03',
    defaultForemanId: 'foreman-3',
  },
];

// SZABLON 1: 5S
export const DEMO_QUESTIONS_5S: AuditQuestion[] = [
  {
    id: 'q-1',
    pillar: '1. Sortowanie (Seiri)',
    text: 'Czy na stanowisku znajdują się wyłącznie narzędzia i materiały niezbędne do bieżącej produkcji?',
    hint: 'Sprawdź blaty robocze, parapety i przestrzeń pod stołami pod kątem zbędnych części lub prywatnych przedmiotów.',
  },
  {
    id: 'q-2',
    pillar: '1. Sortowanie (Seiri)',
    text: 'Czy uszkodzone detale, braki (NOK) oraz odpady są natychmiast odkładane do czerwonych pojemników?',
    hint: 'Zwróć uwagę, czy elementy niezgodne nie leżą luzem obok dobrych komponentów.',
  },
  {
    id: 'q-3',
    pillar: '1. Sortowanie (Seiri)',
    text: 'Czy strefa Czerwonej Kartki (Red Tag) jest prowadzona prawidłowo i nie zawiera przeterminowanych pozycji?',
    hint: 'Sprawdź daty wystawienia kartek oraz czy zbędne wyposażenie zostało wywiezione ze strefy roboczej.',
  },
  {
    id: 'q-4',
    pillar: '2. Systematyka (Seiton)',
    text: 'Czy wszystkie narzędzia posiadają wyznaczone i podpisane miejsca na tablicach cieni?',
    hint: 'Oceń czy brakujące narzędzie można rozpoznać w ciągu 3 sekund na podstawie obrysu.',
  },
  {
    id: 'q-5',
    pillar: '2. Systematyka (Seiton)',
    text: 'Czy drogi transportowe, pola odkładcze oraz dostęp do gaśnic i wyłączników awaryjnych są w pełni drożne?',
    hint: 'Żadna paleta ani wózek nie może przekraczać żółtych linii komunikacyjnych ani zastawiać sprzętu BHP/PPOŻ.',
  },
  {
    id: 'q-6',
    pillar: '2. Systematyka (Seiton)',
    text: 'Czy pojemniki z komponentami posiadają czytelne etykiety z indeksem oraz poziomami MIN / MAX?',
    hint: 'Sprawdź regały przepływowe FIFO i czytelność oznaczeń kolorystycznych.',
  },
  {
    id: 'q-7',
    pillar: '3. Sprzątanie (Seiso)',
    text: 'Czy posadzka wokół maszyn i stanowisk jest czysta, sucha oraz wolna od wycieków oleju i opiłków?',
    hint: 'Zajrzyj pod przenośniki, agregaty hydrauliczne oraz narożniki osłon bezpieczeństwa.',
  },
  {
    id: 'q-8',
    pillar: '3. Sprzątanie (Seiso)',
    text: 'Czy korpusy maszyn, czujniki, osłony z poliwęglanu i ekrany HMI są czyste i przejrzyste?',
    hint: 'Zabrudzone czujniki optyczne lub zaklejone osłony obniżają bezpieczeństwo i precyzję procesu.',
  },
  {
    id: 'q-9',
    pillar: '3. Sprzątanie (Seiso)',
    text: 'Czy kącik czystości 5S jest kompletny, sprawny i odłożony na wyznaczone miejsce?',
    hint: 'Sprawdź obecność szczotki, szufelki, sorbentu oraz czytelny harmonogram czyszczenia autonomicznego.',
  },
  {
    id: 'q-10',
    pillar: '4. Standaryzacja (Seiketsu)',
    text: 'Czy aktualne Instrukcje Stanowiskowe (SOP) i Standardy Wizualne 5S są wywieszone i aktualne?',
    hint: 'Zweryfikuj datę rewizji dokumentu, podpis lidera oraz widoczność zdjęć stanu wzorcowego.',
  },
  {
    id: 'q-11',
    pillar: '4. Standaryzacja (Seiketsu)',
    text: 'Czy oznaczenia rurociągów, mediów, punktów smarowania i zakresów zielono-czerwonych na manometrach są czytelne?',
    hint: 'Operator powinien jednym rzutem oka ocenić, czy ciśnienie i temperatura mieszczą się w normie.',
  },
  {
    id: 'q-12',
    pillar: '4. Standaryzacja (Seiketsu)',
    text: 'Czy tablica zarządzania wizualnego linii (SQDC / KPI / Plan działań 5S) jest uzupełniona na bieżącą zmianę?',
    hint: 'Sprawdź wpisy z ostatniej doby oraz status zamknięcia wcześniejszych działań korygujących.',
  },
  {
    id: 'q-13',
    pillar: '5. Samodyscyplina (Shitsuke)',
    text: 'Czy wszyscy pracownicy w obszarze stosują wymagane Środki Ochrony Indywidualnej (okulary, obuwie S3, odzież)?',
    hint: 'Zwróć szczególną uwagę na strefy podwyższonego hałasu, okulary ochronne i zapiętą odzież roboczą.',
  },
  {
    id: 'q-14',
    pillar: '5. Samodyscyplina (Shitsuke)',
    text: 'Czy potwierdzono realizację listy kontrolnej przekazania zmiany i porannego obchodu 5S przez operatorów?',
    hint: 'Sprawdź podpisy na karcie obchodu stanowiskowego z bieżącego tygodnia.',
  },
  {
    id: 'q-15',
    pillar: '5. Samodyscyplina (Shitsuke)',
    text: 'Czy działania korygujące z poprzedniego audytu 5S zostały trwale wdrożone i utrzymane?',
    hint: 'Porównaj stan faktyczny z otwartymi punktami na Karcie Działań Korygujących Mistrza.',
  },
];

// SZABLON 2: BHP I PPOŻ
export const CATEGORIES_BHP: string[] = [
  '1. Środki Ochrony Indywidualnej (ŚOI)',
  '2. Bezpieczeństwo Maszyn i LOTO',
  '3. Drogi Ewakuacyjne i PPOŻ',
  '4. Ergonomia i Substancje Chemiczne',
];

export const DEMO_QUESTIONS_BHP: AuditQuestion[] = [
  {
    id: 'bhp-1',
    pillar: '1. Środki Ochrony Indywidualnej (ŚOI)',
    text: 'Czy wszyscy operatorzy i goście w strefie produkcyjnej noszą wymagane okulary ochronne, obuwie S3 i kamizelki?',
    hint: 'Sprawdź również pracowników tymczasowych, serwisantów oraz operatorów wózków widłowych.',
  },
  {
    id: 'bhp-2',
    pillar: '1. Środki Ochrony Indywidualnej (ŚOI)',
    text: 'Czy w strefach przekroczenia hałasu (>85 dB) pracownicy stosują ochronniki słuchu, a piktogramy BHP są widoczne?',
    hint: 'Zweryfikuj stan dozowników z zatyczkami przeciwhałasowymi przy wejściu na halę.',
  },
  {
    id: 'bhp-3',
    pillar: '2. Bezpieczeństwo Maszyn i LOTO',
    text: 'Czy wszystkie osłony bezpieczeństwa, kurtyny świetlne i rygle drzwi serwisowych działają prawidłowo (brak mostkowania)?',
    hint: 'Sprawdź czy żaden wyłącznik krańcowy nie został zablokowany opaską lub kluczem serwisowym.',
  },
  {
    id: 'bhp-4',
    pillar: '2. Bezpieczeństwo Maszyn i LOTO',
    text: 'Czy przyciski zatrzymania awaryjnego (E-STOP) są nieuszkodzone, opisane i natychmiast dostępne z pozycji operatora?',
    hint: 'Upewnij się, że wokół grzybków bezpieczeństwa nie ustawiono pojemników ani skrzynek.',
  },
  {
    id: 'bhp-5',
    pillar: '2. Bezpieczeństwo Maszyn i LOTO',
    text: 'Czy podczas prac konserwacyjnych stosowane są kłódki i zawieszki systemu LOTO (Lockout / Tagout)?',
    hint: 'Sprawdź stację LOTO oraz obecność imiennych przywieszek przy głównych rozłącznikach energii.',
  },
  {
    id: 'bhp-6',
    pillar: '3. Drogi Ewakuacyjne i PPOŻ',
    text: 'Czy drogi i wyjścia ewakuacyjne posiadają pełną szerokość i nie są zastawione paletami ani wózkami?',
    hint: 'Drzwi ewakuacyjne muszą otwierać się swobodnie na zewnątrz bez użycia klucza.',
  },
  {
    id: 'bhp-7',
    pillar: '3. Drogi Ewakuacyjne i PPOŻ',
    text: 'Czy gaśnice, hydranty oraz apteczki pierwszej pomocy mają ważne przeglądy i wolną strefę dostępu min. 1 m?',
    hint: 'Sprawdź datę ważności legalizacji na kontrolce gaśnicy oraz kompletność wyposażenia apteczki i płuczki do oczu.',
  },
  {
    id: 'bhp-8',
    pillar: '4. Ergonomia i Substancje Chemiczne',
    text: 'Czy wszystkie pojemniki z chemią techniczną (oleje, zmywacze, chłodziwa) mają oryginalne etykiety CLP i wanny wychwytowe?',
    hint: 'Niedopuszczalne jest przechowywanie chemikaliów w nieopisanych butelkach po napojach.',
  },
  {
    id: 'bhp-9',
    pillar: '4. Ergonomia i Substancje Chemiczne',
    text: 'Czy Karty Charakterystyki (SDS) stosowanych substancji są aktualne i dostępne przy stanowisku?',
    hint: 'Sprawdź segregator BHP lub kod QR z instrukcją postępowania na wypadek rozlania.',
  },
  {
    id: 'bhp-10',
    pillar: '4. Ergonomia i Substancje Chemiczne',
    text: 'Czy stanowiska pracy spełniają zasady ergonomii (maty antyzmęczeniowe, oświetlenie, podnośniki dla detali >12 kg)?',
    hint: 'Zapytaj operatora o uciążliwości związane z powtarzalnym dźwiganiem lub niewygodną pozycją ciała.',
  },
];

// SZABLON 3: JAKOŚĆ PROCESU LPA / ISO 9001
export const CATEGORIES_QUALITY: string[] = [
  '1. Dokumentacja i Parametry Procesu',
  '2. Pomiary i Zabezpieczenia Poka-Yoke',
  '3. Identyfikowalność (Traceability)',
  '4. Kontrola Wyrobu Niezgodnego (NOK)',
];

export const DEMO_QUESTIONS_QUALITY: AuditQuestion[] = [
  {
    id: 'lpa-1',
    pillar: '1. Dokumentacja i Parametry Procesu',
    text: 'Czy operator pracuje zgodnie z zatwierdzonym Planem Kontroli i Instrukcją Pracy dla aktualnie produkowanego wyrobu?',
    hint: 'Porównaj numer referencyjny zlecenia produkcyjnego z numerem instrukcji otwartej na stanowisku.',
  },
  {
    id: 'lpa-2',
    pillar: '1. Dokumentacja i Parametry Procesu',
    text: 'Czy nastawy maszyny (temperatura, ciśnienie, moment dokręcania, prędkość) mieszczą się w oknie tolerancji karty procesu?',
    hint: 'Porównaj odczyt z ekranu HMI z zatwierdzoną kartą nastaw technologicznych.',
  },
  {
    id: 'lpa-3',
    pillar: '1. Dokumentacja i Parametry Procesu',
    text: 'Czy zwolnienie pierwszej sztuki (First Piece Approval) na początku zmiany zostało udokumentowane i podpisane?',
    hint: 'Sprawdź kartę pomiarową pierwszej sztuki lub rekord w systemie MES.',
  },
  {
    id: 'lpa-4',
    pillar: '2. Pomiary i Zabezpieczenia Poka-Yoke',
    text: 'Czy wszystkie używane przyrządy pomiarowe (suwmiarki, mikrometry, klucze dynamometryczne, sprawdziany) mają ważną kalibrację?',
    hint: 'Odczytaj datę następnego wzorcowania z naklejki metrologicznej na narzędziu.',
  },
  {
    id: 'lpa-5',
    pillar: '2. Pomiary i Zabezpieczenia Poka-Yoke',
    text: 'Czy test systemów Poka-Yoke z użyciem wzorców błędów (Red Rabbit / Master Sample) został wykonany na starcie zmiany?',
    hint: 'Sprawdź tablicę wzorców testowych oraz rejestr potwierdzeń zadziałania czujnika błędu.',
  },
  {
    id: 'lpa-6',
    pillar: '2. Pomiary i Zabezpieczenia Poka-Yoke',
    text: 'Czy pomiary międzyoperacyjne SPC są wykonywane z wymaganą częstotliwością (np. co 1 godz. / co 50 szt.)?',
    hint: 'Zweryfikuj godziny wpisów na karcie kontrolnej i brak luk w rejestracji.',
  },
  {
    id: 'lpa-7',
    pillar: '3. Identyfikowalność (Traceability)',
    text: 'Czy każdy pojemnik z półproduktem i wyrobem gotowym posiada czytelną etykietę ze statusem jakości, partią i datą?',
    hint: 'Na linii nie mogą znajdować się anonimowe kuwety bez identyfikacji numeru partii.',
  },
  {
    id: 'lpa-8',
    pillar: '3. Identyfikowalność (Traceability)',
    text: 'Czy zachowana jest zasada FIFO (First-In, First-Out) podczas pobierania komponentów do montażu?',
    hint: 'Porównaj daty dostawy na otwartych opakowaniach z zapasem na regale.',
  },
  {
    id: 'lpa-9',
    pillar: '4. Kontrola Wyrobu Niezgodnego (NOK)',
    text: 'Czy zamykana skrzynia na braki (czerwony pojemnik NOK / Kwarantanna) zabezpiecza przed przypadkowym użyciem wadliwej części?',
    hint: 'Sprawdź czy pojemnik NOK jest zamknięty lub odseparowany fizycznie od strumienia dobrych detali.',
  },
  {
    id: 'lpa-10',
    pillar: '4. Kontrola Wyrobu Niezgodnego (NOK)',
    text: 'Czy operator zna aktualne Alerty Jakościowe (Quality Alerts / reklamacje klienta) wywieszone na stanowisku?',
    hint: 'Poproś operatora o wskazanie ostatniego alertu jakościowego i wady, na którą zwraca szczególną uwagę.',
  },
];

// SZABLON 4: UTRZYMANIE RUCHU TPM
export const CATEGORIES_TPM: string[] = [
  '1. Stan Techniczny i Szczelność',
  '2. Smarowanie i Media Robocze',
  '3. Osłony, Czujniki i Napędy',
  '4. Konserwacja Autonomiczna Operatora',
];

export const DEMO_QUESTIONS_TPM: AuditQuestion[] = [
  {
    id: 'tpm-1',
    pillar: '1. Stan Techniczny i Szczelność',
    text: 'Czy maszyna pracuje bez nietypowych drgań, stuków, przegrzewania łożysk i zapachu spalenizny?',
    hint: 'Posłuchaj pracy napędów głównych, przekładni oraz siłowników pneumatycznych podczas cyklu.',
  },
  {
    id: 'tpm-2',
    pillar: '1. Stan Techniczny i Szczelność',
    text: 'Czy układy hydrauliczne, wodne i chłodzące są w 100% szczelne, a wokół maszyny nie występują wycieki?',
    hint: 'Sprawdź złączki przewodów elastycznych, siłowniki oraz tacę ociekową pod agregatem.',
  },
  {
    id: 'tpm-3',
    pillar: '1. Stan Techniczny i Szczelność',
    text: 'Czy brak jest słyszalnych nieszczelności sprężonego powietrza na wyspach zaworowych i stacji przygotowania FRL?',
    hint: 'Syczące powietrze na szybkozłączkach oznacza straty ciśnienia i wysokie koszty energii.',
  },
  {
    id: 'tpm-4',
    pillar: '2. Smarowanie i Media Robocze',
    text: 'Czy poziomy oleju, smaru i chłodziwa w wziernikach mieszczą się pomiędzy zaznaczonymi kreskami MIN i MAX?',
    hint: 'Sprawdź czystość szybki wziernika oraz kolor oleju (brak emulsji lub zanieczyszczeń).',
  },
  {
    id: 'tpm-5',
    pillar: '2. Smarowanie i Media Robocze',
    text: 'Czy ciśnienie na reduktorach i manometrach znajduje się w oznaczonym na zielono polu pracy roboczej?',
    hint: 'Każdy manometr na maszynie powinien mieć wizualnie oznaczony zakres dopuszczalny.',
  },
  {
    id: 'tpm-6',
    pillar: '3. Osłony, Czujniki i Napędy',
    text: 'Czy przewody elektryczne, łańcuchy kablowe i węże nie mają przetarć izolacji, a szafa sterownicza jest szczelnie zamknięta?',
    hint: 'Otwarta szafa elektryczna powoduje zasysanie pyłu produkcyjnego na falowniki i sterowniki PLC.',
  },
  {
    id: 'tpm-7',
    pillar: '3. Osłony, Czujniki i Napędy',
    text: 'Czy filtry wentylatorów szaf sterowniczych i chłodnic są drożne i niezapchane kurzem ani mgłą olejową?',
    hint: 'Zatkane maty filtracyjne to główna przyczyna awarii elektroniki w sezonie letnim.',
  },
  {
    id: 'tpm-8',
    pillar: '3. Osłony, Czujniki i Napędy',
    text: 'Czy fotokomórki, czujniki indukcyjne i prowadnice liniowe są stabilnie zamocowane (brak luźnych śrub, opasek „trytytek”)?',
    hint: 'Zwróć uwagę na prowizoryczne naprawy taśmą klejącą lub drutem.',
  },
  {
    id: 'tpm-9',
    pillar: '4. Konserwacja Autonomiczna Operatora',
    text: 'Czy Karta Konserwacji Autonomicznej TPM (CIL — Clean, Inspect, Lubricate) jest regularnie wypełniana na zmianie?',
    hint: 'Sprawdź wpisy z bieżącego tygodnia oraz czytelność zdjęć punktów kontrolnych na karcie.',
  },
  {
    id: 'tpm-10',
    pillar: '4. Konserwacja Autonomiczna Operatora',
    text: 'Czy wszystkie otwarte etykiety usterek TPM (niebieskie / czerwone kartki) są zarejestrowane w systemie UR z terminem usunięcia?',
    hint: 'Sprawdź czy na maszynie nie wiszą przeterminowane kartki TPM sprzed wielu tygodni.',
  },
];

export const DEMO_TEMPLATES: AuditTemplate[] = [
  {
    id: 'tpl-5s-standard',
    name: 'Audyt Standardu 5S',
    shortTag: '5S LEAN',
    iconKey: '5s',
    accentColor: 'emerald',
    description: 'Organizacja stanowiska, tablice cieni, czystość maszyn, standardy wizualne SOP i samodyscyplina.',
    categories: PILLARS_5S,
    questions: DEMO_QUESTIONS_5S,
  },
  {
    id: 'tpl-bhp-ppoz',
    name: 'Audyt Bezpieczeństwa BHP i PPOŻ',
    shortTag: 'BHP / PPOŻ',
    iconKey: 'bhp',
    accentColor: 'amber',
    description: 'Środki ochrony indywidualnej, osłony maszyn i LOTO, drogi ewakuacyjne, gaśnice oraz chemia CLP.',
    categories: CATEGORIES_BHP,
    questions: DEMO_QUESTIONS_BHP,
  },
  {
    id: 'tpl-quality-lpa',
    name: 'Audyt Jakości Procesu (LPA / ISO)',
    shortTag: 'JAKOŚĆ LPA',
    iconKey: 'quality',
    accentColor: 'sky',
    description: 'Parametry procesu, kalibracja przyrządów, testy Poka-Yoke, identyfikowalność FIFO i izolacja braków.',
    categories: CATEGORIES_QUALITY,
    questions: DEMO_QUESTIONS_QUALITY,
  },
  {
    id: 'tpl-tpm-ur',
    name: 'Audyt Utrzymania Ruchu (TPM)',
    shortTag: 'TPM / MASZYNY',
    iconKey: 'tpm',
    accentColor: 'violet',
    description: 'Szczelność hydrauliki i pneumatyki, poziomy smarowania, stan szaf sterowniczych i konserwacja CIL.',
    categories: CATEGORIES_TPM,
    questions: DEMO_QUESTIONS_TPM,
  },
];

export const DEMO_TEMPLATE_5S: AuditTemplate = DEMO_TEMPLATES[0];

function formatDateObj(d: Date, hourStr = '09:15'): { iso: string; short: string } {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const short = `${yyyy}-${mm}-${dd}`;
  return { short, iso: `${short} ${hourStr}` };
}

function formatOffsetDate(daysAgo: number, hourStr = '09:15'): { iso: string; short: string } {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return formatDateObj(d, hourStr);
}

function formatPrevMonthDay(dayOfMonth: number, hourStr = '10:15'): { iso: string; short: string } {
  const now = new Date();
  const prevMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, dayOfMonth);
  return formatDateObj(prevMonthDate, hourStr);
}

function formatFutureDate(daysAhead: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return formatDateObj(d).short;
}

function buildDemoAnswers(
  questions: AuditQuestion[],
  overrides: Record<string, Partial<AuditAnswer> & { status: AuditAnswer['status'] }>
): AuditAnswer[] {
  return questions.map((q) => {
    const ov = overrides[q.id];
    if (!ov) {
      return {
        questionId: q.id,
        pillar: q.pillar,
        questionText: q.text,
        status: 'OK',
      };
    }
    return {
      questionId: q.id,
      pillar: q.pillar,
      questionText: q.text,
      ...ov,
    };
  });
}

export function createDefaultSchedules(): ScheduledAuditRule[] {
  const today = formatOffsetDate(0).short;
  const sevenDaysAgo = formatOffsetDate(7).short;
  const twoDaysAhead = formatFutureDate(2);
  const prevMonth15 = formatPrevMonthDay(15).short;

  return [
    {
      id: 'sched-weekly-5s',
      title: 'Cotygodniowy Obchód 5S — Montaż A',
      templateId: 'tpl-5s-standard',
      lineId: 'line-a',
      foremanId: 'foreman-1',
      shift: 'Zmiana I',
      startDate: sevenDaysAgo,
      reminderTime: '09:30',
      frequency: 'WEEKLY',
      reminderEnabled: true,
      active: true,
      completedDates: [sevenDaysAgo], // Dzisiejszy termin (today) jest do wykonania — pokaże żywą przypominajkę!
    },
    {
      id: 'sched-biweekly-lpa',
      title: 'Audyt Jakości LPA — Pakowanie B',
      templateId: 'tpl-quality-lpa',
      lineId: 'line-b',
      foremanId: 'foreman-2',
      shift: 'Zmiana II',
      startDate: twoDaysAhead,
      reminderTime: '14:15',
      frequency: 'BIWEEKLY',
      reminderEnabled: true,
      active: true,
      completedDates: [],
    },
    {
      id: 'sched-monthly-bhp',
      title: 'Comiesięczna Kontrola BHP i PPOŻ',
      templateId: 'tpl-bhp-ppoz',
      lineId: 'line-mag',
      foremanId: 'foreman-3',
      shift: 'Zmiana I',
      startDate: prevMonth15,
      reminderTime: '08:00',
      frequency: 'MONTHLY',
      reminderEnabled: true,
      active: true,
      completedDates: [prevMonth15],
    },
    {
      id: 'sched-today-tpm',
      title: 'Przegląd Szczelności i Smarowania TPM',
      templateId: 'tpl-tpm-ur',
      lineId: 'line-a',
      foremanId: 'foreman-1',
      shift: 'Zmiana I',
      startDate: today,
      reminderTime: '11:00',
      frequency: 'MONTHLY',
      reminderEnabled: true,
      active: true,
      completedDates: [],
    },
  ];
}

export function createDefaultDashboardConfig(): DashboardWidgetConfig {
  return {
    chartStyle: 'area',
    defaultPeriod: 'prev_month',
    showKpiCards: true,
    showTrendChart: true,
    showCategoryDonut: true,
    showLineRanking: true,
    showExecutiveNote: true,
    executiveNoteTitle: 'Podsumowanie Zarządcze Miesiąca (Raport Kierownictwa)',
    executiveNoteContent:
      'W poprzednim miesiącu zrealizowano plan audytów 5S, BHP, Jakości LPA oraz TPM na wszystkich kluczowych obszarach. Najwyższą stabilność procesu utrzymała Linia Pakowania B (średnia powyżej 88%). Główne działania korygujące skupiono na eliminacji wycieków hydraulicznych na prasie PM-02 oraz odblokowaniu dróg ewakuacyjnych w Magazynie Komponentów.',
  };
}

export function createPreviousMonthDemoAudits(companyName: string): CompletedAudit[] {
  const pm1 = formatPrevMonthDay(4, '08:45');
  const pm2 = formatPrevMonthDay(9, '11:20');
  const pm3 = formatPrevMonthDay(15, '09:10');
  const pm4 = formatPrevMonthDay(21, '14:30');
  const pm5 = formatPrevMonthDay(27, '10:05');

  return [
    {
      id: 'audit-prev-5',
      date: pm5.iso,
      dateShort: pm5.short,
      companyName,
      lineId: 'line-b',
      lineName: 'Linia Pakowania B',
      shift: 'Zmiana II',
      foremanId: 'foreman-2',
      foremanName: 'Anna Nowak',
      templateId: 'tpl-5s-standard',
      templateName: 'Audyt Standardu 5S',
      auditorName: 'inż. Krzysztof Adamski',
      scorePercent: 93,
      okCount: 14,
      errorCount: 1,
      naCount: 0,
      answers: buildDemoAnswers(DEMO_QUESTIONS_5S, {
        'q-9': {
          status: 'ERROR',
          priority: 'LOW',
          kaizenNote: 'Uzupełnić zapas czyściwa przemysłowego w kąciku czystości 5S przy owijarce.',
          dueDate: pm5.short,
        },
      }),
    },
    {
      id: 'audit-prev-4',
      date: pm4.iso,
      dateShort: pm4.short,
      companyName,
      lineId: 'line-a',
      lineName: 'Linia Montażowa A',
      shift: 'Zmiana I',
      foremanId: 'foreman-1',
      foremanName: 'Marek Kowalski',
      templateId: 'tpl-tpm-ur',
      templateName: 'Audyt Utrzymania Ruchu (TPM)',
      auditorName: 'inż. Krzysztof Adamski',
      scorePercent: 80,
      okCount: 8,
      errorCount: 2,
      naCount: 0,
      answers: buildDemoAnswers(DEMO_QUESTIONS_TPM, {
        'tpm-3': {
          status: 'ERROR',
          priority: 'MEDIUM',
          kaizenNote: 'Nieszczelność szybkozłączki sprężonego powietrza na wyspie zaworowej nr 2 — wymienić uszczelnienie.',
          dueDate: pm5.short,
          photoDataUrl: createDemoPhotoSvgDataUrl(
            'Nieszczelność szybkozłączki FRL',
            'Linia Montażowa A • Wyspa zaworowa W-02',
            '#D97706',
            'TPM • POWIETRZE'
          ),
        },
        'tpm-7': {
          status: 'ERROR',
          priority: 'LOW',
          kaizenNote: 'Zabrudzona mata filtracyjna wentylatora szafy sterowniczej S-01 — wymienić wkład.',
          dueDate: pm5.short,
        },
      }),
    },
    {
      id: 'audit-prev-3',
      date: pm3.iso,
      dateShort: pm3.short,
      companyName,
      lineId: 'line-mag',
      lineName: 'Magazyn Komponentów',
      shift: 'Zmiana I',
      foremanId: 'foreman-3',
      foremanName: 'Piotr Wiśniewski',
      templateId: 'tpl-bhp-ppoz',
      templateName: 'Audyt Bezpieczeństwa BHP i PPOŻ',
      auditorName: 'mgr Karolina Mazur',
      scorePercent: 70,
      okCount: 7,
      errorCount: 3,
      naCount: 0,
      answers: buildDemoAnswers(DEMO_QUESTIONS_BHP, {
        'bhp-6': {
          status: 'ERROR',
          priority: 'CRITICAL',
          kaizenNote: 'Paleta EUR wystawiona poza żółtą linię w alejce ewakuacyjnej B1 — natychmiast przestawić do gniazda buforowego.',
          dueDate: pm3.short,
          photoDataUrl: createDemoPhotoSvgDataUrl(
            'Zastawiona alejka ewakuacyjna B1',
            'Magazyn Komponentów • Sektor B',
            '#DC2626',
            'KRYTYCZNY BHP'
          ),
        },
        'bhp-7': {
          status: 'ERROR',
          priority: 'MEDIUM',
          kaizenNote: 'Uzupełnić brakujące plastry i sól fizjologiczną w apteczce ściennej A-02.',
          dueDate: pm4.short,
        },
        'bhp-8': {
          status: 'ERROR',
          priority: 'MEDIUM',
          kaizenNote: 'Odnowić wytartą etykietę CLP na spryskiwaczu warsztatowym.',
          dueDate: pm4.short,
        },
      }),
    },
    {
      id: 'audit-prev-2',
      date: pm2.iso,
      dateShort: pm2.short,
      companyName,
      lineId: 'line-b',
      lineName: 'Linia Pakowania B',
      shift: 'Zmiana II',
      foremanId: 'foreman-2',
      foremanName: 'Anna Nowak',
      templateId: 'tpl-quality-lpa',
      templateName: 'Audyt Jakości Procesu (LPA / ISO)',
      auditorName: 'mgr Karolina Mazur',
      scorePercent: 90,
      okCount: 9,
      errorCount: 1,
      naCount: 0,
      answers: buildDemoAnswers(DEMO_QUESTIONS_QUALITY, {
        'lpa-6': {
          status: 'ERROR',
          priority: 'LOW',
          kaizenNote: 'Jednorazowe opóźnienie wpisu kontrolnego SPC o 20 minut podczas przezbrojenia.',
          dueDate: pm3.short,
        },
      }),
    },
    {
      id: 'audit-prev-1',
      date: pm1.iso,
      dateShort: pm1.short,
      companyName,
      lineId: 'line-a',
      lineName: 'Linia Montażowa A',
      shift: 'Zmiana I',
      foremanId: 'foreman-1',
      foremanName: 'Marek Kowalski',
      templateId: 'tpl-5s-standard',
      templateName: 'Audyt Standardu 5S',
      auditorName: 'inż. Krzysztof Adamski',
      scorePercent: 79,
      okCount: 11,
      errorCount: 3,
      naCount: 1,
      answers: buildDemoAnswers(DEMO_QUESTIONS_5S, {
        'q-3': { status: 'NA' },
        'q-4': {
          status: 'ERROR',
          priority: 'MEDIUM',
          kaizenNote: 'Brak klucza dynamometrycznego na tablicy cieni po zakończeniu zmiany.',
          dueDate: pm2.short,
        },
        'q-8': {
          status: 'ERROR',
          priority: 'LOW',
          kaizenNote: 'Zakurzona osłona z poliwęglanu na gnieździe nr 2 — wyczyścić płynem antystatycznym.',
          dueDate: pm2.short,
        },
        'q-12': {
          status: 'ERROR',
          priority: 'LOW',
          kaizenNote: 'Nieuzupełniony wykres OEE z trzeciej zmiany na tablicy SQDC.',
          dueDate: pm2.short,
        },
      }),
    },
  ];
}

export function createInitialDemoState(): AppStateData {
  const companyName = 'Zakład Produkcyjny Alfa Sp. z o.o.';

  const d1 = formatOffsetDate(5, '10:20');
  const d2 = formatOffsetDate(3, '14:40');
  const d3 = formatOffsetDate(1, '08:35');

  const answers1 = buildDemoAnswers(DEMO_QUESTIONS_BHP, {
    'bhp-6': {
      status: 'ERROR',
      priority: 'CRITICAL',
      kaizenNote:
        'Paleta z detalami stalowymi zawęża drogę ewakuacyjną przy wyjściu E-04. Natychmiast zamontować odbojnik podłogowy i przesunąć strefę buforową o 1,2 m.',
      dueDate: formatFutureDate(1),
      photoDataUrl: createDemoPhotoSvgDataUrl(
        'Zawężona droga ewakuacyjna E-04',
        'Magazyn Komponentów • Alejka B2',
        '#DC2626',
        'KRYTYCZNY BHP'
      ),
    },
    'bhp-8': {
      status: 'ERROR',
      priority: 'MEDIUM',
      kaizenNote:
        'Brak etykiety CLP na pojemniku ze środkiem odtłuszczającym przy strefie kompletacji. Nakleić zalaminowane oznaczenie zgodne z kartą SDS.',
      dueDate: formatFutureDate(4),
      photoDataUrl: createDemoPhotoSvgDataUrl(
        'Brak oznaczenia CLP na pojemniku',
        'Strefa kompletacji • Sekcja C',
        '#D97706',
        'PRIORYTET ŚREDNI'
      ),
    },
  });

  const answers2 = buildDemoAnswers(DEMO_QUESTIONS_QUALITY, {
    'lpa-4': {
      status: 'ERROR',
      priority: 'MEDIUM',
      kaizenNote:
        'Waga kontrolna WK-02 posiada nieczytelną naklejkę kalibracyjną. Przekazać do laboratorium metrologicznego celem weryfikacji i naklejenia nowej plomby.',
      dueDate: formatFutureDate(3),
      photoDataUrl: createDemoPhotoSvgDataUrl(
        'Nieczytelna plomba kalibracji wagi WK-02',
        'Linia Pakowania B • Punkt Kontroli Końcowej',
        '#D97706',
        'PRIORYTET ŚREDNI'
      ),
    },
  });

  const answers3 = buildDemoAnswers(DEMO_QUESTIONS_5S, {
    'q-3': {
      status: 'NA',
    },
    'q-7': {
      status: 'ERROR',
      priority: 'CRITICAL',
      kaizenNote:
        'Ślady wycieku oleju hydraulicznego pod prasą montażową PM-02 tuż przy przejściu operatora. Ryzyko poślizgnięcia! Zastosować sorbent i zgłosić pilnie do Utrzymania Ruchu.',
      dueDate: formatFutureDate(0),
      photoDataUrl: createDemoPhotoSvgDataUrl(
        'Wyciek oleju pod prasą montażową PM-02',
        'Linia Montażowa A • Gniazdo 3',
        '#DC2626',
        'KRYTYCZNY BHP / STOP'
      ),
    },
    'q-10': {
      status: 'ERROR',
      priority: 'MEDIUM',
      kaizenNote:
        'Wywieszona nieaktualna rewizja instrukcji montażu korpusu (Rev. 2 zamiast Rev. 4). Podmienić zalaminowany standard wizualny.',
      dueDate: formatFutureDate(2),
      photoDataUrl: createDemoPhotoSvgDataUrl(
        'Nieaktualna instrukcja SOP (Rev. 2)',
        'Linia Montażowa A • Stanowisko 04',
        '#D97706',
        'PRIORYTET ŚREDNI'
      ),
    },
  });

  const currentMonthAudits: CompletedAudit[] = [
    {
      id: 'audit-demo-3',
      date: d3.iso,
      dateShort: d3.short,
      companyName,
      lineId: 'line-a',
      lineName: 'Linia Montażowa A',
      shift: 'Zmiana I',
      foremanId: 'foreman-1',
      foremanName: 'Marek Kowalski',
      templateId: DEMO_TEMPLATES[0].id,
      templateName: DEMO_TEMPLATES[0].name,
      auditorName: 'inż. Krzysztof Adamski',
      scorePercent: 86,
      okCount: 12,
      errorCount: 2,
      naCount: 1,
      answers: answers3,
    },
    {
      id: 'audit-demo-2',
      date: d2.iso,
      dateShort: d2.short,
      companyName,
      lineId: 'line-b',
      lineName: 'Linia Pakowania B',
      shift: 'Zmiana II',
      foremanId: 'foreman-2',
      foremanName: 'Anna Nowak',
      templateId: DEMO_TEMPLATES[2].id,
      templateName: DEMO_TEMPLATES[2].name,
      auditorName: 'inż. Krzysztof Adamski',
      scorePercent: 90,
      okCount: 9,
      errorCount: 1,
      naCount: 0,
      answers: answers2,
    },
    {
      id: 'audit-demo-1',
      date: d1.iso,
      dateShort: d1.short,
      companyName,
      lineId: 'line-mag',
      lineName: 'Magazyn Komponentów',
      shift: 'Zmiana I',
      foremanId: 'foreman-3',
      foremanName: 'Piotr Wiśniewski',
      templateId: DEMO_TEMPLATES[1].id,
      templateName: DEMO_TEMPLATES[1].name,
      auditorName: 'mgr Karolina Mazur',
      scorePercent: 80,
      okCount: 8,
      errorCount: 2,
      naCount: 0,
      answers: answers1,
    },
  ];

  const prevMonthAudits = createPreviousMonthDemoAudits(companyName);

  return {
    settings: {
      companyName,
      companySubtitle: 'Zakład Produkcji Przemysłowej • System Audytów 5S, BHP, Jakości i TPM',
      defaultAuditorName: 'inż. Krzysztof Adamski',
      targetScorePercent: 85,
    },
    lines: DEMO_LINES,
    foremen: DEMO_FOREMEN,
    templates: DEMO_TEMPLATES,
    audits: [...currentMonthAudits, ...prevMonthAudits],
    schedules: createDefaultSchedules(),
    dashboardConfig: createDefaultDashboardConfig(),
  };
}
