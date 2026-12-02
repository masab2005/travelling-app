import { API_BASE_URL } from '../config/api';
import type { HotelBand } from '../data/hotels';
import type { SavedTripRecord } from '../types/trip';
import type { TripSetupAnswers } from '../types/trip-setup';
import { parseTripSetupAnswers } from '../utils/trip-setup';

type TripRequest = {
  ownerId: string;
  answers: TripSetupAnswers;
  hotelBand: HotelBand;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isHotelBand(value: unknown): value is HotelBand {
  return value === 'budget' || value === 'mid' || value === 'luxury';
}

function parseSavedTrip(value: unknown): SavedTripRecord {
  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    typeof value.ownerId !== 'string' ||
    typeof value.createdAt !== 'string' ||
    Number.isNaN(Date.parse(value.createdAt)) ||
    !isHotelBand(value.hotelBand)
  ) {
    throw new Error('The trip service returned a trip in an unexpected format.');
  }
  const answers = parseTripSetupAnswers(JSON.stringify(value.answers));
  if (answers === null) {
    throw new Error('The trip service returned a trip in an unexpected format.');
  }
  return {
    id: value.id,
    ownerId: value.ownerId,
    createdAt: value.createdAt,
    hotelBand: value.hotelBand,
    answers,
  };
}

async function requestJson(
  path: string,
  init?: RequestInit,
): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, init);
  } catch {
    throw new Error('Could not reach the trip service. Check that the backend is running.');
  }
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error('The trip service returned an unreadable response.');
  }
  if (!response.ok) {
    const message =
      isRecord(body) && typeof body.message === 'string'
        ? body.message
        : `The trip service returned error ${response.status}.`;
    throw new Error(message);
  }
  return body;
}

function jsonRequest(method: 'POST' | 'PUT', payload: TripRequest): RequestInit {
  return {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  };
}

export async function getSavedTrips(ownerId: string): Promise<SavedTripRecord[]> {
  const body = await requestJson(
    `/api/v1/trips?owner_id=${encodeURIComponent(ownerId)}`,
  );
  if (!isRecord(body) || !Array.isArray(body.trips)) {
    throw new Error('The trip service returned an unexpected response.');
  }
  return body.trips.map(parseSavedTrip);
}

export async function createSavedTrip(
  ownerId: string,
  answers: TripSetupAnswers,
  hotelBand: HotelBand,
): Promise<SavedTripRecord> {
  const body = await requestJson(
    '/api/v1/trips',
    jsonRequest('POST', { ownerId, answers, hotelBand }),
  );
  if (!isRecord(body)) {
    throw new Error('The trip service returned an unexpected response.');
  }
  return parseSavedTrip(body.trip);
}

export async function updateSavedTrip(
  ownerId: string,
  tripId: string,
  answers: TripSetupAnswers,
  hotelBand: HotelBand,
): Promise<SavedTripRecord> {
  const body = await requestJson(
    `/api/v1/trips/${encodeURIComponent(tripId)}`,
    jsonRequest('PUT', { ownerId, answers, hotelBand }),
  );
  if (!isRecord(body)) {
    throw new Error('The trip service returned an unexpected response.');
  }
  return parseSavedTrip(body.trip);
}
