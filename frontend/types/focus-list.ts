export interface FocusListSummary {
  name: string;
  instrumentCount: number;
}

export interface FocusListInstrument {
  instrumentId: string;
  name: string | null;
  isin: string | null;
}
