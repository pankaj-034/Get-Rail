import { randomUUID } from "crypto";

export interface ExchangeListing {
  id: string;
  pnr: string;
  sellerId: string;
  sellerName: string;
  sellerPhone: string;
  trainNumber: string;
  trainName: string;
  from: string;
  fromCode: string;
  to: string;
  toCode: string;
  date: string;
  departure: string;
  arrival: string;
  classCode: string;
  className: string;
  seatNumber: string;
  originalPrice: number;
  sellerPrice: number;
  platformFee: number;
  gst: number;
  totalBuyerPrice: number;
  status: "AVAILABLE" | "REQUESTED" | "COMPLETED" | "CANCELLED";
  requesterId?: string;
  requesterName?: string;
  requesterPhone?: string;
  createdAt: string;
  completedAt?: string;
  passengerName: string;
  ticketId?: string;
}

export interface TrainSearchCache {
  key: string;
  data: any;
  cachedAt: number;
}

class ExchangeStore {
  private listings: Map<string, ExchangeListing> = new Map();
  private listeners: Set<(event: any) => void> = new Set();

  addListener(fn: (event: any) => void) {
    this.listeners.add(fn);
  }

  removeListener(fn: (event: any) => void) {
    this.listeners.delete(fn);
  }

  private broadcast(event: any) {
    this.listeners.forEach((fn) => fn(event));
  }

  getAll(): ExchangeListing[] {
    return Array.from(this.listings.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  getById(id: string): ExchangeListing | undefined {
    return this.listings.get(id);
  }

  create(listing: Omit<ExchangeListing, "id" | "createdAt">): ExchangeListing {
    const id = randomUUID();
    const newListing: ExchangeListing = {
      ...listing,
      id,
      createdAt: new Date().toISOString(),
    };
    this.listings.set(id, newListing);
    this.broadcast({ type: "LISTING_ADDED", listing: newListing });
    return newListing;
  }

  update(id: string, patch: Partial<ExchangeListing>): ExchangeListing | null {
    const existing = this.listings.get(id);
    if (!existing) return null;
    const updated = { ...existing, ...patch };
    this.listings.set(id, updated);
    this.broadcast({ type: "LISTING_UPDATED", listing: updated });
    return updated;
  }
}

class TrainCache {
  private cache: Map<string, TrainSearchCache> = new Map();
  private TTL = 5 * 60 * 1000;

  get(key: string): any | null {
    const entry = this.cache.get(key);
    if (!entry) return null;
    if (Date.now() - entry.cachedAt > this.TTL) {
      this.cache.delete(key);
      return null;
    }
    return entry.data;
  }

  set(key: string, data: any) {
    this.cache.set(key, { key, data, cachedAt: Date.now() });
  }
}

export const exchangeStore = new ExchangeStore();
export const trainCache = new TrainCache();
