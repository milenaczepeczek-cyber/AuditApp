import {
  AppStateData,
  AuditAnswer,
  AuditQuestion,
  AuditTemplate,
  CompletedAudit,
  Foreman,
  ProductionLine,
} from '../types';

function createDemoPhotoSvgDataUrl(
  title: string,
  subtitle: string,
  accentHex: string,
  code: string
): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">
    <rect width="640" height="400" fill="#0F172A"/>
    <rect x="16" y="16" width="608" height="368" rx="12" fill="#1E293B" stroke="#475569" stroke-width="2"/>
    <line x1="16" y1="300" x2="624" y2="300" stroke="#F59E0B" stroke-width="6" stroke-dasharray="18 12"/>
    <rect x="44" y="44" width="170" height="34" rx="6" fill="${accentHex}"/>
    <text x="58" y="66" fill="#FFFFFF" font-family="Segoe UI, Arial, sans-serif" font-size="15" font-weight="bold">${code}</text>
    <g transform="translate(260, 95)">
      <polygon points="60,10 115,105 5,105" fill="none" stroke="${accentHex}" stroke-width="7" stroke-linejoin="round"/>
      <line x1="60" y1="45" x2="60" y2="75" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round"/>
      <circle cx="60" cy="91" r="4.5" fill="#FFFFFF"/>
    </g>
    <text x="320" y="242" text-anchor="middle" fill="#F8FAFC" font-family="Segoe UI, Arial, sans-serif" font-size="21" font-weight="bold">${title}</text>
    <text x="320" y="272" text-anchor="middle" fill="#CBD5E1" font-family="Segoe UI, Arial, sans-serif" font-size="15">${subtitle}</text>
    <text x="44" y="346" fill="#94A3B8" font-family="Segoe UI, Arial, sans-serif" font-size="13">DOKUMENTACJA FOTO KAIZEN.IO • HALA PRODUKCYJNA</text>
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

export const DEMO_QUESTIONS_5S: AuditQuestion[] = [
  // 1. Sortowanie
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

  // 2. Systematyka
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

  // 3. Sprzątanie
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

  // 4. Standaryzacja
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

  // 5. Samodyscyplina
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

export const DEMO_TEMPLATE_5S: AuditTemplate = {
  id: 'tpl-5s-standard',
  name: 'Audyt Standardu 5S + BHP Hali',
  description: 'Kompleksowa lista kontrolna 15 punktów w 5 filarach 5S dla obszarów produkcyjnych i logistycznych.',
  questions: DEMO_QUESTIONS_5S,
};

function formatOffsetDate(daysAgo: number, hourStr = '09:15'): { iso: string; short: string } {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const short = `${yyyy}-${mm}-${dd}`;
  return {
    short,
    iso: `${short} ${hourStr}`,
  };
}

function formatFutureDate(daysAhead: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function buildDemoAnswers(
  overrides: Record<
    string,
    Partial<AuditAnswer> & { status: AuditAnswer['status'] }
  >
): AuditAnswer[] {
  return DEMO_QUESTIONS_5S.map((q) => {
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

export function createInitialDemoState(): AppStateData {
  const companyName = 'Zakład Produkcyjny Alfa Sp. z o.o.';

  const d1 = formatOffsetDate(16, '10:20');
  const d2 = formatOffsetDate(9, '14:40');
  const d3 = formatOffsetDate(2, '08:35');

  // Audyt 1: Magazyn Komponentów (11 OK, 3 ERROR, 1 NA -> 79%)
  const answers1 = buildDemoAnswers({
    'q-5': {
      status: 'ERROR',
      priority: 'CRITICAL',
      kaizenNote:
        'Paleta z detalami stalowymi zastawia dostęp do hydrantu wewnętrznego H-04. Natychmiast wyznaczyć odbojnik podłogowy i przesunąć strefę buforową o 1,2 m.',
      dueDate: formatFutureDate(1),
      photoDataUrl: createDemoPhotoSvgDataUrl(
        'Zastawiony dostęp do hydrantu H-04',
        'Magazyn Komponentów • Alejka B2',
        '#DC2626',
        'KRYTYCZNY BHP'
      ),
    },
    'q-6': {
      status: 'ERROR',
      priority: 'MEDIUM',
      kaizenNote:
        'Brak oznaczeń stanów MIN/MAX na 4 gniazdach regału przepływowego ze śrubami M8. Wydrukować i nakleić laminowane etykiety Kanban.',
      dueDate: formatFutureDate(4),
      photoDataUrl: createDemoPhotoSvgDataUrl(
        'Brak etykiet Kanban MIN / MAX',
        'Regał przepływowy FIFO • Sekcja C',
        '#D97706',
        'PRIORYTET ŚREDNI'
      ),
    },
    'q-11': {
      status: 'NA',
    },
    'q-14': {
      status: 'ERROR',
      priority: 'LOW',
      kaizenNote:
        'Brak podpisu z obchodu porannego na tablicy strefowej z dnia poprzedniego. Przypomnieć operatorom wózka na odprawie zmianowej.',
      dueDate: formatFutureDate(5),
      photoDataUrl: createDemoPhotoSvgDataUrl(
        'Nieuzupełniona karta obchodu 5S',
        'Tablica wizualna Magazynu Komponentów',
        '#2563EB',
        'PRIORYTET NISKI'
      ),
    },
  });

  // Audyt 2: Linia Pakowania B (13 OK, 2 ERROR, 0 NA -> 87%)
  const answers2 = buildDemoAnswers({
    'q-4': {
      status: 'ERROR',
      priority: 'MEDIUM',
      kaizenNote:
        'Brak noża bezpiecznego i klucza imbusowego 6 mm na tablicy cieni przy owijarce. Uzupełnić narzędzia i oznaczyć numerem gniazda.',
      dueDate: formatFutureDate(3),
      photoDataUrl: createDemoPhotoSvgDataUrl(
        'Brak narzędzi na tablicy cieni',
        'Linia Pakowania B • Stanowisko Owijarki',
        '#D97706',
        'PRIORYTET ŚREDNI'
      ),
    },
    'q-9': {
      status: 'ERROR',
      priority: 'LOW',
      kaizenNote:
        'Zużyta szczotka przemysłowa w kąciku czystości 5S oraz brak zapasowych worków na folię stretch. Wymienić zestaw z magazynu BHP.',
      dueDate: formatFutureDate(5),
      photoDataUrl: createDemoPhotoSvgDataUrl(
        'Niekompletny kącik czystości 5S',
        'Linia Pakowania B • Filar F-12',
        '#2563EB',
        'PRIORYTET NISKI'
      ),
    },
  });

  // Audyt 3: Linia Montażowa A (12 OK, 2 ERROR, 1 NA -> 86%)
  const answers3 = buildDemoAnswers({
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

  const audits: CompletedAudit[] = [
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
      templateId: DEMO_TEMPLATE_5S.id,
      templateName: DEMO_TEMPLATE_5S.name,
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
      templateId: DEMO_TEMPLATE_5S.id,
      templateName: DEMO_TEMPLATE_5S.name,
      auditorName: 'inż. Krzysztof Adamski',
      scorePercent: 87,
      okCount: 13,
      errorCount: 2,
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
      templateId: DEMO_TEMPLATE_5S.id,
      templateName: DEMO_TEMPLATE_5S.name,
      auditorName: 'mgr Karolina Mazur',
      scorePercent: 79,
      okCount: 11,
      errorCount: 3,
      naCount: 1,
      answers: answers1,
    },
  ];

  return {
    settings: {
      companyName,
      companySubtitle: 'Zakład Produkcji Przemysłowej • System Jakości i Lean 5S',
      defaultAuditorName: 'inż. Krzysztof Adamski',
      targetScorePercent: 85,
    },
    lines: DEMO_LINES,
    foremen: DEMO_FOREMEN,
    templates: [DEMO_TEMPLATE_5S],
    audits,
  };
}
