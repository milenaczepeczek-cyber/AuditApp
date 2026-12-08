export function formatPolishTodayLong(): string {
  const now = new Date();
  return now.toLocaleDateString('pl-PL', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function toISODateInput(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function getQuickDueDate(preset: 'today' | 'tomorrow' | 'friday'): string {
  const now = new Date();
  if (preset === 'today') {
    return toISODateInput(now);
  }
  if (preset === 'tomorrow') {
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    return toISODateInput(tomorrow);
  }
  // Do najbliższego piątku (jeśli dziś piątek -> dziś lub za tydzień; przyjmujemy najbliższy piątek, min. dziś -> jeśli po piątku to przyszły piątek)
  const friday = new Date(now);
  const day = friday.getDay(); // 0 = Nd, 5 = Pt
  let diff = 5 - day;
  if (diff < 0) diff += 7;
  if (diff === 0) diff = 7; // Jeśli dziś piątek, "Do piątku" daje kolejny piątek lub można wybrać "Dziś"
  friday.setDate(friday.getDate() + diff);
  return toISODateInput(friday);
}

export function formatNowAuditTimestamp(): { full: string; short: string } {
  const now = new Date();
  const short = toISODateInput(now);
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  return {
    short,
    full: `${short} ${hh}:${min}`,
  };
}
