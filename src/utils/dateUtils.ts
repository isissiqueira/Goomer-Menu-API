// Tipos de entrada aceitos para formatação
type TimeInput = string | Date | null | undefined;

// Formatar horário para o banco de dados - HH:MM:SS
export function formatarParaBanco(horario: TimeInput): string {
  if (!horario) return '00:00:00';
  
  // Se for uma string com formato HH:MM
  if (typeof horario === 'string' && /^\d{2}:\d{2}$/.test(horario)) {
    return `${horario}:00`;
  }
  
  // Se for uma string com formato HH:MM:SS
  if (typeof horario === 'string' && /^\d{2}:\d{2}:\d{2}$/.test(horario)) {
    return horario;
  }
  
  // Se for um objeto do tipo Date
  if (horario instanceof Date) {
    return horario.toTimeString().slice(0, 8);
  }
  
  // Se for uma string ISO
  try {
    const date = new Date(horario);
    if (!isNaN(date.getTime())) {
      return date.toTimeString().slice(0, 8);
    }
  } catch (e) {
    console.error('Erro ao formatar horário:', e);
  }
  
  return '00:00:00';
}

// Formatar horário para exibição - HH:MM
export function formatarParaExibicao(horario: any): string {
  if (!horario) return '00:00';
  
  // Se já estiver no formato HH:MM
  if (typeof horario === 'string' && /^\d{2}:\d{2}$/.test(horario)) {
    return horario;
  }
  
  // Se estiver no formato HH:MM:SS
  if (typeof horario === 'string' && /^\d{2}:\d{2}:\d{2}/.test(horario)) {
    return horario.substring(0, 5);
  }
  
  // Se for um objeto Date
  if (horario instanceof Date) {
    return horario.toTimeString().slice(0, 5);
  }
  
  // Se for um objeto time do PostgreSQL
  if (typeof horario === 'object' && horario !== null) {
    const timeStr = String(horario);
    const match = timeStr.match(/(\d{2}:\d{2})(:\d{2})?/);
    return (match && match[1]) || '00:00';
  }
  
  return '00:00';
}

// Validar o formato HH:MM
export function validarFormatoHora(timeString: string): boolean {
  return /^([01]\d|2[0-3]):([0-5]\d)$/.test(timeString);
}

// Converter hora:minuto para minutos
export function horaMinutoParaMinutos(horaMinuto: string): number {
  const [hora, minuto] = horaMinuto.split(':').map(Number);
  if (hora === undefined || minuto === undefined) return 0;
  return hora * 60 + minuto;
}

// Validar se os minutos são múltiplos de 15
export function minutosMultiploDeQuinze(horaMinuto: string): boolean {
  if (!validarFormatoHora(horaMinuto)) return false;
  const minuto = Number(horaMinuto.split(':')[1]);
  return minuto % 15 === 0;
}

// Formatar dias da semana para exibição
export function formatarDiasSemana(days: string[], lang: "pt" | "en" = "pt"): string {
  if (!days || days.length === 0) return "";

  const daysMap: Record<string, { pt: string; en: string }> = {
    monday: { pt: "Seg", en: "Mon" },
    tuesday: { pt: "Ter", en: "Tue" },
    wednesday: { pt: "Qua", en: "Wed" },
    thursday: { pt: "Qui", en: "Thu" },
    friday: { pt: "Sex", en: "Fri" },
    saturday: { pt: "Sáb", en: "Sat" },
    sunday: { pt: "Dom", en: "Sun" }
  };

  return days
    .map((d) => daysMap[d.toLowerCase()]?.[lang] || d)
    .join(", ");
}

// Mapeamentos pt<->en (abreviado pt)
const ptAbrevToEn: Record<string, string> = {
  dom: "sunday",
  seg: "monday",
  ter: "tuesday",
  qua: "wednesday",
  qui: "thursday",
  sex: "friday",
  sáb: "saturday"
};

const enToPtAbrev: Record<string, string> = {
  sunday: "dom",
  monday: "seg",
  tuesday: "ter",
  wednesday: "qua",
  thursday: "qui",
  friday: "sex",
  saturday: "sáb"
};

export function converterDiasPtParaEnglish(dias: string[]): string[] {
  if (!Array.isArray(dias)) return [];
  return dias
    .map(d => d?.toLowerCase?.().trim())
    .map(d => ptAbrevToEn[d] ?? d)           // mantém se já vier em inglês
    .filter(Boolean);
}

export function converterDiasEnglishParaPtAbrev(dias: string[]): string[] {
  if (!Array.isArray(dias)) return [];
  return dias
    .map(d => d?.toLowerCase?.().trim())
    .map(d => enToPtAbrev[d] ?? d)           // mantém caso já venha em pt
    .filter(Boolean);
}

// Para exibir como "seg, ter, qua"
export function formatarDiasSemanaPtAbrev(diasEnglish: string[]): string {
  return converterDiasEnglishParaPtAbrev(diasEnglish).join(", ");
}