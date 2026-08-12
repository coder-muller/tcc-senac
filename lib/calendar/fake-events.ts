import { addDays, addWeeks, startOfDay, startOfWeek } from "date-fns"

import { WEEK_STARTS_ON } from "@/lib/calendar/constants"
import type { CalendarEvent, EventTone } from "@/lib/calendar/types"

function at(weekStart: Date, day: number, hour: number, minute = 0) {
  const date = addDays(weekStart, day)
  date.setHours(hour, minute, 0, 0)
  return date
}

function allDayRange(
  weekStart: Date,
  startDay: number,
  endDayExclusive: number
) {
  return {
    start: startOfDay(addDays(weekStart, startDay)),
    end: startOfDay(addDays(weekStart, endDayExclusive)),
  }
}

function event(
  id: string,
  title: string,
  start: Date,
  end: Date,
  tone: EventTone,
  extra?: Partial<Pick<CalendarEvent, "allDay" | "customer" | "location">>
): CalendarEvent {
  return {
    id,
    title,
    start,
    end,
    tone,
    allDay: extra?.allDay ?? false,
    customer: extra?.customer,
    location: extra?.location,
  }
}

export function getFakeEvents(reference = new Date()): CalendarEvent[] {
  const weekStart = startOfWeek(reference, { weekStartsOn: WEEK_STARTS_ON })
  const prev = addWeeks(weekStart, -1)
  const next = addWeeks(weekStart, 1)
  const later = addWeeks(weekStart, 2)

  return [
    event(
      "evt-briefing-marina",
      "Briefing com Marina",
      at(weekStart, 0, 9),
      at(weekStart, 0, 10),
      "session",
      { customer: "Marina Alves", location: "Estúdio — sala 2" }
    ),
    event(
      "evt-pauta",
      "Reunião de pauta",
      at(weekStart, 0, 9, 30),
      at(weekStart, 0, 11),
      "meeting",
      { location: "Google Meet" }
    ),
    event(
      "evt-ensaio-ana",
      "Ensaio Ana Costa",
      at(weekStart, 0, 14),
      at(weekStart, 0, 16, 30),
      "session",
      { customer: "Ana Costa", location: "Estúdio — ciclorama" }
    ),
    event(
      "evt-standup",
      "Standup do estúdio",
      at(weekStart, 1, 8),
      at(weekStart, 1, 8, 30),
      "internal"
    ),
    event(
      "evt-sync-manha",
      "Sync de produção",
      at(weekStart, 1, 8, 15),
      at(weekStart, 1, 9),
      "internal"
    ),
    event(
      "evt-fornecedor",
      "Call com fornecedor",
      at(weekStart, 1, 11),
      at(weekStart, 1, 12),
      "meeting",
      { location: "Zoom" }
    ),
    event(
      "evt-festival",
      "Festival de inverno",
      allDayRange(weekStart, 1, 2).start,
      allDayRange(weekStart, 1, 2).end,
      "hold",
      { allDay: true, location: "Parque da Cidade" }
    ),
    event(
      "evt-overlap-1",
      "Revisão de contrato",
      at(weekStart, 2, 10),
      at(weekStart, 2, 12),
      "meeting",
      { location: "Sala 1" }
    ),
    event(
      "evt-overlap-2",
      "Seleção de fotos",
      at(weekStart, 2, 10),
      at(weekStart, 2, 11, 30),
      "session",
      { customer: "Ana Costa" }
    ),
    event(
      "evt-overlap-3",
      "Call com a noiva",
      at(weekStart, 2, 10, 15),
      at(weekStart, 2, 12),
      "session",
      { customer: "Lima & Souza" }
    ),
    event(
      "evt-overlap-4",
      "Alinhamento interno",
      at(weekStart, 2, 10, 15),
      at(weekStart, 2, 11, 45),
      "internal"
    ),
    event(
      "evt-overlap-5",
      "Visita do fornecedor",
      at(weekStart, 2, 10, 30),
      at(weekStart, 2, 12),
      "meeting",
      { location: "Estúdio" }
    ),
    event(
      "evt-overlap-6",
      "Bloqueio de edição",
      at(weekStart, 2, 10, 30),
      at(weekStart, 2, 11, 15),
      "hold"
    ),
    event(
      "evt-entrega-album",
      "Entrega do álbum",
      at(weekStart, 2, 14),
      at(weekStart, 2, 16),
      "session",
      { customer: "Ana Costa", location: "Estúdio — recepção" }
    ),
    event(
      "evt-call-lab",
      "Call com o lab",
      at(weekStart, 2, 14, 30),
      at(weekStart, 2, 15, 30),
      "meeting"
    ),
    event(
      "evt-edicao",
      "Edição noturna",
      at(weekStart, 2, 20),
      at(weekStart, 2, 22),
      "internal",
      { location: "Remoto" }
    ),
    event(
      "evt-workshop",
      "Workshop de iluminação",
      allDayRange(weekStart, 3, 6).start,
      allDayRange(weekStart, 3, 6).end,
      "session",
      { allDay: true, location: "Estúdio — galpão" }
    ),
    event(
      "evt-1-1-pedro",
      "1:1 com Pedro",
      at(weekStart, 3, 10),
      at(weekStart, 3, 11),
      "meeting",
      { customer: "Pedro Nunes" }
    ),
    event(
      "evt-visita-espaco",
      "Visita ao espaço",
      at(weekStart, 3, 16),
      at(weekStart, 3, 17, 30),
      "session",
      { customer: "Família Rocha", location: "Casa Fasano" }
    ),
    event(
      "evt-prewedding",
      "Ensaio pré-wedding",
      at(weekStart, 4, 9),
      at(weekStart, 4, 12),
      "session",
      { customer: "Lima & Souza", location: "Jardim Botânico" }
    ),
    event(
      "evt-almoco-cliente",
      "Almoço com cliente",
      at(weekStart, 4, 12, 30),
      at(weekStart, 4, 14),
      "meeting",
      { customer: "Lima & Souza", location: "Maní" }
    ),
    event(
      "evt-backup",
      "Backup noturno",
      at(weekStart, 4, 23),
      at(weekStart, 5, 1),
      "internal"
    ),
    event(
      "evt-casamento-lima",
      "Casamento Lima",
      at(weekStart, 5, 15),
      at(weekStart, 5, 22),
      "session",
      { customer: "Lima & Souza", location: "Fazenda Catuçaba" }
    ),
    event(
      "evt-off",
      "Manutenção do estúdio",
      allDayRange(weekStart, 6, 7).start,
      allDayRange(weekStart, 6, 7).end,
      "hold",
      { allDay: true }
    ),
    event(
      "evt-prev-mensal",
      "Revisão mensal",
      allDayRange(prev, 2, 3).start,
      allDayRange(prev, 2, 3).end,
      "internal",
      { allDay: true }
    ),
    event(
      "evt-prev-ensaio",
      "Ensaio Silva",
      at(prev, 4, 10),
      at(prev, 4, 13),
      "session",
      { customer: "Carla Silva", location: "Estúdio — sala 1" }
    ),
    event(
      "evt-next-kickoff",
      "Kickoff de campanha",
      at(next, 0, 10),
      at(next, 0, 11, 30),
      "meeting",
      { location: "Sala de briefing" }
    ),
    event(
      "evt-next-casamento",
      "Casamento Rocha",
      at(next, 5, 16),
      at(next, 5, 22),
      "session",
      { customer: "Família Rocha", location: "Casa Fasano" }
    ),
    event(
      "evt-later-retouch",
      "Entrega de retoque",
      at(later, 2, 15),
      at(later, 2, 16),
      "session",
      { customer: "Marina Alves" }
    ),
  ]
}
