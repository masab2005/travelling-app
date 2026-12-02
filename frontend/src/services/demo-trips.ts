import { API_BASE_URL } from '../config/api';

export type AdvisoryStatus = 'safe' | 'caution' | 'alert';

export type AdvisoryEvidence = {
  segment_id: string | null;
  text: string;
  predicted_label: 1 | 2;
  class2_probability: number;
  uncertain: boolean;
  hazard_date_range: string | null;
};

export type DestinationAssessment = {
  status: AdvisoryStatus;
  reason: string;
  evidence: AdvisoryEvidence[];
};

export type DemoTrip = {
  trip_id: string;
  traveler_id: string;
  trip_name: string;
  start_date: string;
  end_date: string;
  destination_ids: string[];
  status: AdvisoryStatus;
  destination_statuses: Record<string, DestinationAssessment>;
  available_destination_statuses: Record<string, DestinationAssessment>;
  pdf_filename: string;
  advisory_issue_date: string | null;
  advisory_hazard_date_range: string | null;
};

export type DemoTripsResponse = {
  source: {
    mode: 'demo_replay';
    banner: string;
    pdf_filenames: string[];
  };
  trips: DemoTrip[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isAdvisoryStatus(value: unknown): value is AdvisoryStatus {
  return value === 'safe' || value === 'caution' || value === 'alert';
}

function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

function isEvidence(value: unknown): value is AdvisoryEvidence {
  return (
    isRecord(value) &&
    (typeof value.segment_id === 'string' || value.segment_id === null) &&
    typeof value.text === 'string' &&
    (value.predicted_label === 1 || value.predicted_label === 2) &&
    typeof value.class2_probability === 'number' &&
    value.class2_probability >= 0 &&
    value.class2_probability <= 1 &&
    typeof value.uncertain === 'boolean' &&
    (typeof value.hazard_date_range === 'string' ||
      value.hazard_date_range === null)
  );
}

function isDestinationAssessment(
  value: unknown,
): value is DestinationAssessment {
  return (
    isRecord(value) &&
    isAdvisoryStatus(value.status) &&
    typeof value.reason === 'string' &&
    Array.isArray(value.evidence) &&
    value.evidence.every(isEvidence)
  );
}

function isDemoTrip(value: unknown): value is DemoTrip {
  if (
    !isRecord(value) ||
    typeof value.trip_id !== 'string' ||
    typeof value.traveler_id !== 'string' ||
    typeof value.trip_name !== 'string' ||
    typeof value.start_date !== 'string' ||
    !isIsoDate(value.start_date) ||
    typeof value.end_date !== 'string' ||
    !isIsoDate(value.end_date) ||
    value.end_date < value.start_date ||
    !Array.isArray(value.destination_ids) ||
    value.destination_ids.length === 0 ||
    !value.destination_ids.every(
      (destinationId) => typeof destinationId === 'string',
    ) ||
    !isAdvisoryStatus(value.status) ||
    !isRecord(value.destination_statuses) ||
    !Object.values(value.destination_statuses).every(
      isDestinationAssessment,
    ) ||
    !isRecord(value.available_destination_statuses) ||
    !Object.values(value.available_destination_statuses).every(
      isDestinationAssessment,
    ) ||
    typeof value.pdf_filename !== 'string' ||
    (typeof value.advisory_issue_date !== 'string' &&
      value.advisory_issue_date !== null) ||
    (typeof value.advisory_hazard_date_range !== 'string' &&
      value.advisory_hazard_date_range !== null)
  ) {
    return false;
  }
  return true;
}

function isDemoTripsResponse(value: unknown): value is DemoTripsResponse {
  return (
    isRecord(value) &&
    isRecord(value.source) &&
    value.source.mode === 'demo_replay' &&
    typeof value.source.banner === 'string' &&
    Array.isArray(value.source.pdf_filenames) &&
    value.source.pdf_filenames.every(
      (filename) => typeof filename === 'string',
    ) &&
    Array.isArray(value.trips) &&
    value.trips.every(isDemoTrip)
  );
}

async function fetchDemoTrips(): Promise<DemoTripsResponse> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/api/v1/demo/trips`);
  } catch {
    throw new Error(
      'Could not reach the advisory backend. Check that it is running and the app API URL is correct.',
    );
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error('The advisory backend returned an unreadable response.');
  }

  if (!response.ok) {
    const message =
      isRecord(body) && typeof body.message === 'string'
        ? body.message
        : `The advisory backend returned error ${response.status}.`;
    throw new Error(message);
  }
  if (!isDemoTripsResponse(body)) {
    throw new Error('The advisory backend returned trip data in an unexpected format.');
  }
  return body;
}

let cachedResponse: DemoTripsResponse | null = null;
let pendingRequest: Promise<DemoTripsResponse> | null = null;

export function invalidateDemoTripsCache(): void {
  cachedResponse = null;
}

export async function getDemoTrips(
  forceRefresh = false,
): Promise<DemoTripsResponse> {
  if (forceRefresh) {
    cachedResponse = null;
  }
  if (cachedResponse !== null) {
    return cachedResponse;
  }
  if (pendingRequest !== null) {
    return pendingRequest;
  }

  const request = fetchDemoTrips().then((response) => {
    cachedResponse = response;
    return response;
  });
  pendingRequest = request;
  try {
    return await request;
  } finally {
    if (pendingRequest === request) {
      pendingRequest = null;
    }
  }
}
