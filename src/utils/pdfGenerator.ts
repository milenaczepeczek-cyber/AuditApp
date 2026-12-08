import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import {
  AuditAnswer,
  CompletedAudit,
  DefectPriority,
  ProductionLine,
} from '../types';
import { calculatePillarBreakdown, getLineLatestStats } from './storage';

function escapeHtml(text: string | undefined | null): string {
  if (!text) return '';
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function getScoreColorHex(score: number): { bg: string; border: string; text: string; bar: string } {
  if (score >= 85) {
    return { bg: '#ECFDF5', border: '#10B981', text: '#047857', bar: '#10B981' };
  }
  if (score >= 70) {
    return { bg: '#FFFBEB', border: '#F59E0B', text: '#B45309', bar: '#F59E0B' };
  }
  return { bg: '#FEF2F2', border: '#EF4444', text: '#B91C1C', bar: '#EF4444' };
}

function getPriorityBadge(priority?: DefectPriority): {
  label: string;
  bg: string;
  text: string;
  border: string;
} {
  switch (priority) {
    case 'CRITICAL':
      return {
        label: 'KRYTYCZNY (BHP / STOP)',
        bg: '#FEF2F2',
        text: '#B91C1C',
        border: '#EF4444',
      };
    case 'MEDIUM':
      return {
        label: 'ŚREDNI',
        bg: '#FFFBEB',
        text: '#B45309',
        border: '#F59E0B',
      };
    default:
      return {
        label: 'NISKI',
        bg: '#EFF6FF',
        text: '#1D4ED8',
        border: '#60A5FA',
      };
  }
}

async function waitForImages(container: HTMLElement): Promise<void> {
  const images = Array.from(container.querySelectorAll('img'));
  await Promise.all(
    images.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete && img.naturalWidth > 0) {
            resolve();
            return;
          }
          img.onload = () => resolve();
          img.onerror = () => resolve();
        })
    )
  );
}

async function renderPagesToPdf(pageHtmlList: string[], filename: string): Promise<void> {
  const host = document.createElement('div');
  host.style.position = 'fixed';
  host.style.left = '-10000px';
  host.style.top = '0';
  host.style.zIndex = '-9999';
  host.style.background = '#FFFFFF';
  document.body.appendChild(host);

  try {
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    const pageWidthMm = 210;
    const pageHeightMm = 297;

    for (let i = 0; i < pageHtmlList.length; i += 1) {
      host.innerHTML = pageHtmlList[i];
      const pageEl = host.firstElementChild as HTMLElement;
      await waitForImages(pageEl);

      const canvas = await html2canvas(pageEl, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#FFFFFF',
        logging: false,
        width: 794,
        windowWidth: 794,
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.92);
      const renderedHeightMm = (canvas.height * pageWidthMm) / canvas.width;

      if (i > 0) {
        pdf.addPage('a4', 'portrait');
      }

      pdf.addImage(
        imgData,
        'JPEG',
        0,
        0,
        pageWidthMm,
        Math.min(renderedHeightMm, pageHeightMm)
      );
    }

    pdf.save(filename);
  } finally {
    document.body.removeChild(host);
  }
}

function sanitizeFilePart(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ł/g, 'l')
    .replace(/Ł/g, 'L')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

/**
 * 1. RAPORT ZARZĄDCZY (PDF) – Karta Wyników Hali (dla Dyrekcji)
 * 1-stronicowy dokument A4 z rozbiciem na filary 5S, porównaniem wszystkich linii
 * oraz tabelą wyłącznie usterek o priorytecie Krytycznym (bez zdjęć szczegółowych).
 */
export async function generateExecutivePdf(
  audit: CompletedAudit,
  allLines: ProductionLine[],
  allAudits: CompletedAudit[],
  currentCompanyName?: string
): Promise<void> {
  const company = currentCompanyName || audit.companyName;
  const pillars = calculatePillarBreakdown(audit.answers);
  const scoreColors = getScoreColorHex(audit.scorePercent);

  const criticalDefects = audit.answers.filter(
    (a) => a.status === 'ERROR' && a.priority === 'CRITICAL'
  );

  const lineComparisonRows = allLines
    .map((line) => {
      const stats = getLineLatestStats(allAudits, line.id);
      const isCurrent = line.id === audit.lineId;
      const latestScore = stats.latest ? `${stats.latest.scorePercent}%` : 'Brak danych';
      const avgScore = stats.avgScore !== null ? `${stats.avgScore}%` : '—';
      const openDefects = stats.latest ? stats.latest.errorCount : 0;
      const latestDate = stats.latest ? stats.latest.dateShort : '—';
      const rowColor = stats.latest ? getScoreColorHex(stats.latest.scorePercent) : null;

      return `
        <tr style="background:${isCurrent ? '#F1F5F9' : '#FFFFFF'}; border-bottom:1px solid #E2E8F0;">
          <td style="padding:7px 10px; font-weight:${isCurrent ? '700' : '600'}; color:#0F172A; font-size:12px;">
            ${escapeHtml(line.name)} ${
        isCurrent
          ? '<span style="display:inline-block; margin-left:6px; padding:1px 6px; font-size:10px; background:#0F172A; color:#FFFFFF; border-radius:4px;">AUDYTOWANA</span>'
          : ''
      }
          </td>
          <td style="padding:7px 10px; color:#475569; font-size:12px;">${escapeHtml(latestDate)}</td>
          <td style="padding:7px 10px; font-weight:700; font-size:12px; color:${rowColor ? rowColor.text : '#64748B'};">${latestScore}</td>
          <td style="padding:7px 10px; color:#0F172A; font-size:12px; font-weight:600;">${avgScore}</td>
          <td style="padding:7px 10px; text-align:center; font-size:12px; font-weight:700; color:${openDefects > 0 ? '#B91C1C' : '#047857'};">
            ${openDefects}
          </td>
        </tr>
      `;
    })
    .join('');

  const pillarsHtml = pillars
    .map((p) => {
      const c = getScoreColorHex(p.percent);
      return `
        <div style="margin-bottom:8px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:3px; font-size:12px;">
            <span style="font-weight:700; color:#0F172A;">${escapeHtml(p.pillar)}</span>
            <span style="font-weight:700; color:${c.text};">${p.percent}% <span style="font-weight:500; color:#64748B; font-size:11px;">(${p.ok}/${p.ok + p.error} pkt${p.na > 0 ? `, N/D: ${p.na}` : ''})</span></span>
          </div>
          <div style="width:100%; height:10px; background:#E2E8F0; border-radius:5px; overflow:hidden;">
            <div style="width:${p.percent}%; height:100%; background:${c.bar}; border-radius:5px;"></div>
          </div>
        </div>
      `;
    })
    .join('');

  const criticalRowsHtml =
    criticalDefects.length === 0
      ? `
        <div style="padding:14px 16px; background:#ECFDF5; border:1px solid #10B981; border-radius:8px; color:#065F46; font-size:12px; font-weight:600;">
          ✓ Brak niezgodności o priorytecie KRYTYCZNYM (BHP / STOP) podczas niniejszego audytu.
        </div>
      `
      : `
        <table style="width:100%; border-collapse:collapse; border:1px solid #FECACA; border-radius:8px; overflow:hidden;">
          <thead>
            <tr style="background:#FEF2F2; border-bottom:1px solid #FECACA; text-align:left;">
              <th style="padding:7px 10px; font-size:11px; color:#991B1B; width:24%;">Filar / Obszar</th>
              <th style="padding:7px 10px; font-size:11px; color:#991B1B; width:34%;">Stwierdzona niezgodność</th>
              <th style="padding:7px 10px; font-size:11px; color:#991B1B; width:28%;">Zalecane działanie (Kaizen)</th>
              <th style="padding:7px 10px; font-size:11px; color:#991B1B; width:14%;">Termin</th>
            </tr>
          </thead>
          <tbody>
            ${criticalDefects
              .slice(0, 5)
              .map(
                (d) => `
              <tr style="border-bottom:1px solid #FEE2E2; background:#FFFFFF;">
                <td style="padding:7px 10px; font-size:11px; font-weight:700; color:#0F172A; vertical-align:top;">${escapeHtml(d.pillar)}</td>
                <td style="padding:7px 10px; font-size:11px; color:#334155; vertical-align:top;">${escapeHtml(d.questionText)}</td>
                <td style="padding:7px 10px; font-size:11px; color:#0F172A; font-weight:600; vertical-align:top;">${escapeHtml(d.kaizenNote || 'Pilne usunięcie zagrożenia')}</td>
                <td style="padding:7px 10px; font-size:11px; font-weight:700; color:#B91C1C; vertical-align:top;">${escapeHtml(d.dueDate || 'Natychmiast')}</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      `;

  const pageHtml = `
    <div style="width:794px; height:1122px; box-sizing:border-box; padding:34px 38px; background:#FFFFFF; color:#0F172A; font-family:'Segoe UI', Roboto, Arial, sans-serif; display:flex; flex-direction:column; justify-content:space-between;">
      <div>
        <!-- Nagłówek -->
        <div style="display:flex; justify-content:space-between; align-items:flex-start; padding-bottom:16px; border-bottom:3px solid #0F172A;">
          <div style="display:flex; align-items:center; gap:12px;">
            <div style="padding:0 14px; height:46px; border-radius:10px; background:#0F172A; color:#FFFFFF; display:flex; align-items:center; justify-content:center; font-weight:900; font-size:18px; letter-spacing:0.2px;">
              Kaizen<span style="color:#F59E0B;">.io</span>
            </div>
            <div>
              <div style="font-size:11px; font-weight:700; color:#64748B; text-transform:uppercase; letter-spacing:1px;">KAIZEN.IO • RAPORT ZARZĄDCZY • KARTA WYNIKÓW HALI</div>
              <div style="font-size:19px; font-weight:800; color:#0F172A; margin-top:2px;">${escapeHtml(company)}</div>
            </div>
          </div>
          <div style="text-align:right; font-size:11px; color:#475569; line-height:1.5;">
            <div><strong style="color:#0F172A;">Data audytu:</strong> ${escapeHtml(audit.date)}</div>
            <div><strong style="color:#0F172A;">ID raportu:</strong> ${escapeHtml(audit.id.toUpperCase())}</div>
            <div><strong style="color:#0F172A;">Szablon:</strong> ${escapeHtml(audit.templateName)}</div>
          </div>
        </div>

        <!-- Główna ramka wyniku i metadanych -->
        <div style="display:flex; gap:16px; margin-top:18px; align-items:stretch;">
          <div style="flex:1; background:#F8FAFC; border:1px solid #CBD5E1; border-radius:10px; padding:14px 16px;">
            <div style="font-size:11px; text-transform:uppercase; font-weight:700; color:#64748B; letter-spacing:0.6px;">AUDYTOWANY OBSZAR PRODUKCYJNY</div>
            <div style="font-size:20px; font-weight:800; color:#0F172A; margin-top:4px;">${escapeHtml(audit.lineName)}</div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:12px; font-size:12px;">
              <div><span style="color:#64748B;">Zmiana robocza:</span><br/><strong style="color:#0F172A;">${escapeHtml(audit.shift)}</strong></div>
              <div><span style="color:#64748B;">Mistrz odpowiedzialny:</span><br/><strong style="color:#0F172A;">${escapeHtml(audit.foremanName)}</strong></div>
              <div><span style="color:#64748B;">Audytor weryfikujący:</span><br/><strong style="color:#0F172A;">${escapeHtml(audit.auditorName)}</strong></div>
              <div><span style="color:#64748B;">Bilans punktów:</span><br/><strong style="color:#047857;">${audit.okCount} OK</strong> / <strong style="color:#B91C1C;">${audit.errorCount} BŁĄD</strong> / <span style="color:#64748B;">${audit.naCount} N/D</span></div>
            </div>
          </div>

          <div style="width:210px; background:${scoreColors.bg}; border:2px solid ${scoreColors.border}; border-radius:10px; padding:14px 16px; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center;">
            <div style="font-size:11px; font-weight:800; text-transform:uppercase; color:${scoreColors.text}; letter-spacing:0.8px;">WYNIK GŁÓWNY AUDYTU</div>
            <div style="font-size:46px; font-weight:900; line-height:1.1; color:${scoreColors.text}; margin:6px 0;">${audit.scorePercent}%</div>
            <div style="font-size:11px; font-weight:700; color:#334155;">
              ${audit.scorePercent >= 85 ? 'STANDARD UTRZYMANY' : audit.scorePercent >= 70 ? 'WYMAGA POPRAWY' : 'STAN ALARMOWY'}
            </div>
          </div>
        </div>

        <!-- Rozbicie na sekcje audytu -->
        <div style="margin-top:20px;">
          <div style="font-size:13px; font-weight:800; text-transform:uppercase; color:#0F172A; letter-spacing:0.6px; margin-bottom:10px; padding-bottom:4px; border-bottom:1px solid #CBD5E1;">
            1. Rozbicie Punktacji na Obszary Kontrolne (${escapeHtml(audit.templateName)})
          </div>
          ${pillarsHtml}
        </div>

        <!-- Porównanie wszystkich linii -->
        <div style="margin-top:18px;">
          <div style="font-size:13px; font-weight:800; text-transform:uppercase; color:#0F172A; letter-spacing:0.6px; margin-bottom:8px; padding-bottom:4px; border-bottom:1px solid #CBD5E1;">
            2. Zestawienie Porównawcze Wszystkich Linii w Zakładzie
          </div>
          <table style="width:100%; border-collapse:collapse; border:1px solid #CBD5E1; border-radius:8px; overflow:hidden;">
            <thead>
              <tr style="background:#0F172A; color:#FFFFFF; text-align:left;">
                <th style="padding:7px 10px; font-size:11px;">Linia / Obszar Produkcyjny</th>
                <th style="padding:7px 10px; font-size:11px;">Ostatni obchód</th>
                <th style="padding:7px 10px; font-size:11px;">Ostatni wynik</th>
                <th style="padding:7px 10px; font-size:11px;">Średnia</th>
                <th style="padding:7px 10px; font-size:11px; text-align:center;">Otwarte usterki</th>
              </tr>
            </thead>
            <tbody>
              ${lineComparisonRows}
            </tbody>
          </table>
        </div>

        <!-- Wyłącznie usterki krytyczne -->
        <div style="margin-top:18px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; padding-bottom:4px; border-bottom:1px solid #CBD5E1;">
            <span style="font-size:13px; font-weight:800; text-transform:uppercase; color:#0F172A; letter-spacing:0.6px;">
              3. Rejestr Usterek Krytycznych (BHP / STOP)
            </span>
            <span style="font-size:11px; font-weight:700; color:${criticalDefects.length > 0 ? '#B91C1C' : '#047857'};">
              Wykryto: ${criticalDefects.length} (wszystkich usterek łącznie: ${audit.errorCount})
            </span>
          </div>
          ${criticalRowsHtml}
        </div>
      </div>

      <!-- Stopka -->
      <div style="padding-top:10px; border-top:1px solid #CBD5E1; display:flex; justify-content:space-between; align-items:center; font-size:10px; color:#64748B;">
        <span>Wygenerowano w systemie <strong style="color:#0F172A;">Kaizen.io</strong> • Dokument dla Dyrekcji i Kierownictwa Zakładu</span>
        <span>Strona 1 z 1</span>
      </div>
    </div>
  `;

  const filename = `Kaizen_io_Raport_Zarzadczy_${sanitizeFilePart(audit.lineName)}_${audit.dateShort}.pdf`;
  await renderPagesToPdf([pageHtml], filename);
}

/**
 * 2. KARTA DLA MISTRZA LINII (PDF) – Plan Działań Korygujących (Shopfloor)
 * Dokument operacyjny A4 zaadresowany imiennie do Mistrza Linii, zawierający wszystkie usterki
 * ze zdjęciami, ramką Kaizen, terminem oraz kratką [ ] Wykonano / Podpis mistrza.
 */
export async function generateForemanPdf(
  audit: CompletedAudit,
  currentCompanyName?: string
): Promise<void> {
  const company = currentCompanyName || audit.companyName;
  const defects: AuditAnswer[] = audit.answers.filter((a) => a.status === 'ERROR');

  // Dzielimy karty usterek na strony A4 tak, aby żadna karta ani zdjęcie nie zostały przecięte (2 na 1. stronie, po 2 na kolejnych)
  const chunks: AuditAnswer[][] = [];
  if (defects.length === 0) {
    chunks.push([]);
  } else {
    const perPage = 2;
    for (let i = 0; i < defects.length; i += perPage) {
      chunks.push(defects.slice(i, i + perPage));
    }
  }

  const totalPages = chunks.length;

  const pagesHtml = chunks.map((pageDefects, pageIdx) => {
    const startNumber = pageIdx * 2 + 1;

    const defectCardsHtml =
      pageDefects.length === 0
        ? `
          <div style="margin-top:24px; padding:32px; background:#ECFDF5; border:2px solid #10B981; border-radius:12px; text-align:center;">
            <div style="font-size:22px; font-weight:800; color:#047857; margin-bottom:8px;">
              ✓ BRAK USTEREK DO USUNIĘCIA – WYNIK ${audit.scorePercent}%
            </div>
            <div style="font-size:13px; color:#065F46;">
              Podczas obchodu linii <strong>${escapeHtml(audit.lineName)}</strong> nie stwierdzono żadnych niezgodności wymagających działań korygujących. Gratulacje dla zespołu zmiany!
            </div>
          </div>
        `
        : pageDefects
            .map((defect, idx) => {
              const itemNumber = startNumber + idx;
              const badge = getPriorityBadge(defect.priority);
              const photoBlock = defect.photoDataUrl
                ? `<img src="${defect.photoDataUrl}" alt="Dowód foto" style="width:215px; height:150px; object-fit:cover; border-radius:8px; border:1px solid #CBD5E1; background:#0F172A; display:block;" />`
                : `<div style="width:215px; height:150px; border-radius:8px; border:1px dashed #94A3B8; background:#F1F5F9; display:flex; align-items:center; justify-content:center; color:#64748B; font-size:11px; font-weight:600; text-align:center; padding:12px; box-sizing:border-box;">Brak załączonego zdjęcia z obchodu</div>`;

              return `
                <div style="margin-top:16px; border:2px solid #0F172A; border-radius:10px; overflow:hidden; background:#FFFFFF;">
                  <!-- Pasek górny usterki -->
                  <div style="background:#0F172A; color:#FFFFFF; padding:8px 14px; display:flex; justify-content:space-between; align-items:center;">
                    <div style="font-size:13px; font-weight:800;">
                      USTERKA #${itemNumber} <span style="font-weight:500; color:#CBD5E1; margin-left:8px;">• ${escapeHtml(defect.pillar)}</span>
                    </div>
                    <div style="background:${badge.bg}; color:${badge.text}; border:1px solid ${badge.border}; padding:2px 9px; border-radius:4px; font-size:11px; font-weight:800;">
                      PRIORYTET: ${badge.label}
                    </div>
                  </div>

                  <!-- Treść karty usterki -->
                  <div style="padding:14px; display:flex; gap:14px; align-items:flex-start;">
                    <div style="flex-shrink:0;">
                      ${photoBlock}
                    </div>

                    <div style="flex:1; display:flex; flex-direction:column; gap:10px;">
                      <div>
                        <div style="font-size:10px; font-weight:800; text-transform:uppercase; color:#64748B; letter-spacing:0.5px;">PYTANIE KONTROLNE / STWIERDZONY BRAK:</div>
                        <div style="font-size:13px; font-weight:700; color:#0F172A; margin-top:2px; line-height:1.35;">
                          ${escapeHtml(defect.questionText)}
                        </div>
                      </div>

                      <!-- Wyróżniona ramka Kaizen -->
                      <div style="background:#FFFBEB; border:2px solid #F59E0B; border-radius:8px; padding:10px 12px;">
                        <div style="font-size:10px; font-weight:800; text-transform:uppercase; color:#B45309; letter-spacing:0.5px;">
                          ZALECANE USPRAWNIENIE / DZIAŁANIE KORYGUJĄCE (KAIZEN):
                        </div>
                        <div style="font-size:12.5px; font-weight:700; color:#0F172A; margin-top:3px; line-height:1.4;">
                          ${escapeHtml(defect.kaizenNote || 'Przywrócić zgodność ze standardem stanowiskowym 5S.')}
                        </div>
                      </div>

                      <!-- Termin i pole podpisu na wydruk tablicowy -->
                      <div style="display:flex; gap:10px; align-items:stretch; margin-top:2px;">
                        <div style="width:145px; background:#F8FAFC; border:1px solid #CBD5E1; border-radius:6px; padding:7px 10px;">
                          <div style="font-size:10px; font-weight:700; color:#64748B; text-transform:uppercase;">TERMIN REALIZACJI</div>
                          <div style="font-size:13px; font-weight:800; color:#B91C1C; margin-top:2px;">
                            ${escapeHtml(defect.dueDate || audit.dateShort)}
                          </div>
                        </div>

                        <div style="flex:1; background:#F8FAFC; border:2px dashed #475569; border-radius:6px; padding:7px 12px; display:flex; align-items:center; justify-content:space-between;">
                          <div style="display:flex; align-items:center; gap:9px;">
                            <div style="width:18px; height:18px; border:2px solid #0F172A; background:#FFFFFF; border-radius:3px;"></div>
                            <span style="font-size:12px; font-weight:800; color:#0F172A;">Wykonano / Podpis mistrza:</span>
                          </div>
                          <span style="font-size:11px; color:#94A3B8;">........................................</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              `;
            })
            .join('');

    return `
      <div style="width:794px; height:1122px; box-sizing:border-box; padding:32px 36px; background:#FFFFFF; color:#0F172A; font-family:'Segoe UI', Roboto, Arial, sans-serif; display:flex; flex-direction:column; justify-content:space-between;">
        <div>
          <!-- Nagłówek operacyjny Shopfloor -->
          <div style="background:#0F172A; color:#FFFFFF; border-radius:10px; padding:16px 20px;">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <span style="font-size:11px; font-weight:800; color:#34D399; letter-spacing:0.8px; text-transform:uppercase;">
                <strong style="color:#FFFFFF; text-transform:none; font-size:12.5px; margin-right:6px;">Kaizen<span style="color:#FBBF24;">.io</span></strong> • PLAN DZIAŁAŃ KORYGUJĄCYCH (${escapeHtml(audit.templateName.toUpperCase())})
              </span>
              <span style="font-size:11px; color:#CBD5E1;">${escapeHtml(company)}</span>
            </div>
            <div style="font-size:18px; font-weight:800; margin-top:6px; line-height:1.3;">
              Karta Działań Korygujących – Mistrz: <span style="color:#FBBF24;">${escapeHtml(audit.foremanName)}</span> | ${escapeHtml(audit.lineName)}
            </div>
            <div style="display:flex; gap:22px; margin-top:10px; padding-top:10px; border-top:1px solid #334155; font-size:11.5px; color:#E2E8F0;">
              <div><strong>Zmiana:</strong> ${escapeHtml(audit.shift)}</div>
              <div><strong>Data obchodu:</strong> ${escapeHtml(audit.date)}</div>
              <div><strong>Audytor:</strong> ${escapeHtml(audit.auditorName)}</div>
              <div><strong>Wynik linii:</strong> ${audit.scorePercent}%</div>
              <div><strong>Liczba usterek:</strong> ${defects.length}</div>
            </div>
          </div>

          ${defectCardsHtml}
        </div>

        <!-- Stopka z potwierdzeniem zamknięcia karty na tablicy -->
        <div>
          <div style="background:#F8FAFC; border:1px solid #CBD5E1; border-radius:8px; padding:10px 14px; margin-bottom:10px; display:flex; justify-content:space-between; align-items:center; font-size:11px;">
            <div>
              <strong>Weryfikacja zamknięcia wszystkich działań przy kolejnym obchodzie:</strong>
              <span style="color:#64748B; margin-left:6px;">Data weryfikacji: ____-____-202__</span>
            </div>
            <div>
              <strong>Podpis Audytora / Kierownika:</strong> ................................................
            </div>
          </div>
          <div style="padding-top:8px; border-top:1px solid #CBD5E1; display:flex; justify-content:space-between; align-items:center; font-size:10px; color:#64748B;">
            <span>Wygenerowano w systemie <strong style="color:#0F172A;">Kaizen.io</strong> • Dokument operacyjny dla Mistrza Linii (${escapeHtml(audit.foremanName)})</span>
            <span>Strona ${pageIdx + 1} z ${totalPages}</span>
          </div>
        </div>
      </div>
    `;
  });

  const filename = `Kaizen_io_Karta_Mistrza_${sanitizeFilePart(audit.foremanName)}_${sanitizeFilePart(audit.lineName)}_${audit.dateShort}.pdf`;
  await renderPagesToPdf(pagesHtml, filename);
}
