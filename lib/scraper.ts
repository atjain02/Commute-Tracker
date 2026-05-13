// eslint-disable-next-line @typescript-eslint/no-require-imports
const { fetchFaresWithRetry } = require('@commutetracker/scraper');

export interface FareResult {
  provider: string;
  origin: string;
  destination: string;
  date: string;
  trainNumber: string | null;
  routeName: string | null;
  departureTime: string | null;
  arrivalTime: string | null;
  travelClass: string | null;
  fareFamily: string | null;
  price: number | null;
  currency: string;
  inventory: number | null;
}

export async function fetchFares(
  origin: string,
  destination: string,
  date: string
): Promise<FareResult[]> {
  return fetchFaresWithRetry({ origin, destination, date });
}
