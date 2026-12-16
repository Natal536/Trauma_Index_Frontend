// =====================================================================
// The domains the map can show. Ids of road accidents and divorces match
// MetricId in Data_processing/mapData.ts. The others have no data yet:
// their UI exists, their values show "—".
// =====================================================================

export type DomainId = 'crime' | 'road-accidents' | 'unemployment' | 'disability' | 'divorces';

export const MAP_DOMAINS: { id: DomainId; label: string }[] = [
  { id: 'crime', label: 'פשיעה' },
  { id: 'road-accidents', label: 'תאונות' },
  { id: 'unemployment', label: 'אבטלה' },
  { id: 'disability', label: 'נכות' },
  { id: 'divorces', label: 'גירושין' },
];

/** Shown wherever a value is not known yet (weighted index, % change, domains with no data). */
export const NO_VALUE = '—';
