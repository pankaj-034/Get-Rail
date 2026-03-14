import React, {
  createContext, useContext, useState, useEffect, useMemo, useRef, ReactNode,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getApiUrl, apiRequest } from "@/lib/query-client";
import { EXCHANGE_GST_RATE, EXCHANGE_PLATFORM_FEE, TrainClass, Train } from "@/constants/trainData";

export interface Passenger {
  name: string;
  age: string;
  gender: "M" | "F" | "O";
}

export interface Ticket {
  id: string;
  pnr: string;
  userId: string;
  userPhone: string;
  passengerName: string;
  trainId: string;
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
  basePrice: number;
  gst: number;
  platformFee: number;
  totalPrice: number;
  status: "CONFIRMED" | "WAITLISTED" | "CANCELLED";
  bookedAt: string;
  refundAmount?: number;
  passengers: Passenger[];
}

export interface Transaction {
  id: string;
  pnr: string;
  bookedAt: string;
  status: "CONFIRMED" | "WAITLISTED" | "CANCELLED";
  displayStatus: "waitlist" | "confirmed" | "refund";
  totalPrice: number;
  refundAmount?: number;
  trainName: string;
}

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

export interface RouteSearch {
  from: string;
  fromCode: string;
  to: string;
  toCode: string;
  timestamp: number;
}

interface DataContextValue {
  tickets: Ticket[];
  exchangeListings: ExchangeListing[];
  wsConnected: boolean;
  bookTicket: (params: {
    train: Train;
    selectedClass: TrainClass;
    date: string;
    passengers: Passenger[];
    userId: string;
    userPhone: string;
  }) => Promise<Ticket | null>;
  listForExchange: (data: {
    ticketId?: string;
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
    passengerName: string;
  }) => Promise<void>;
  requestExchange: (listingId: string, requesterId: string, requesterName: string, requesterPhone: string) => Promise<void>;
  cancelExchangeListing: (listingId: string) => Promise<void>;
  approveExchange: (listingId: string) => Promise<void>;
  getMyTickets: (userId: string) => Ticket[];
  getMyTransactions: (userId: string) => Transaction[];
  cancelTicket: (ticketId: string) => void;
  refreshExchangeListings: () => Promise<void>;
  recentSearches: RouteSearch[];
  addRecentSearch: (search: RouteSearch) => void;
}

const DataContext = createContext<DataContextValue | null>(null);
const TICKETS_KEY = "getrail_tickets_v2";
const RECENT_SEARCHES_KEY = "getrail_recent_searches";

export function DataProvider({ children }: { children: ReactNode }) {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [exchangeListings, setExchangeListings] = useState<ExchangeListing[]>([]);
  const [recentSearches, setRecentSearches] = useState<RouteSearch[]>([]);
  const [wsConnected, setWsConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    loadTickets();
    loadExchangeListings();
    loadRecentSearches();
    connectWebSocket();
    return () => {
      wsRef.current?.close();
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
    };
  }, []);

  function connectWebSocket() {
    try {
      const apiUrl = getApiUrl();
      const wsUrl = apiUrl.replace("https://", "wss://").replace("http://", "ws://").replace(/\/$/, "") + "/ws";
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => setWsConnected(true);
      ws.onclose = () => {
        setWsConnected(false);
        reconnectTimer.current = setTimeout(connectWebSocket, 3000);
      };
      ws.onerror = () => {
        ws.close();
      };
      ws.onmessage = (e) => {
        try {
          const msg = JSON.parse(e.data);
          if (msg.type === "CONNECTED") {
            setExchangeListings(msg.listings || []);
          } else if (msg.type === "LISTING_ADDED") {
            setExchangeListings((prev) => {
              const exists = prev.find((l) => l.id === msg.listing.id);
              if (exists) return prev;
              return [msg.listing, ...prev];
            });
          } else if (msg.type === "LISTING_UPDATED") {
            setExchangeListings((prev) =>
              prev.map((l) => (l.id === msg.listing.id ? msg.listing : l))
            );
          }
        } catch {}
      };
    } catch {}
  }

  async function loadTickets() {
    try {
      const stored = await AsyncStorage.getItem(TICKETS_KEY);
      if (stored) setTickets(JSON.parse(stored));
    } catch {}
  }

  async function loadRecentSearches() {
    try {
      const stored = await AsyncStorage.getItem(RECENT_SEARCHES_KEY);
      if (stored) setRecentSearches(JSON.parse(stored));
    } catch {}
  }

  async function loadExchangeListings() {
    try {
      const baseUrl = getApiUrl();
      const res = await fetch(new URL("/api/exchange/listings", baseUrl).toString());
      if (res.ok) {
        const data = await res.json();
        setExchangeListings(data);
      }
    } catch {}
  }

  async function saveTickets(updated: Ticket[]) {
    setTickets(updated);
    await AsyncStorage.setItem(TICKETS_KEY, JSON.stringify(updated));
  }

  async function bookTicket({ train, selectedClass, date, passengers, userId, userPhone }: {
    train: Train;
    selectedClass: TrainClass;
    date: string;
    passengers: Passenger[];
    userId: string;
    userPhone: string;
  }): Promise<Ticket> {
    const basePrice = selectedClass.price * passengers.length;
    const gst = Math.round(basePrice * 0.05);
    const platformFee = 35;
    const totalPrice = basePrice + gst + platformFee;

    const ticket: Ticket = {
      id: `ticket_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      pnr: `IRCTC${Date.now() % 1000000000}`,
      userId,
      userPhone,
      passengerName: passengers[0].name,
      trainId: train.id,
      trainNumber: train.number,
      trainName: train.name,
      from: train.from,
      fromCode: train.fromCode,
      to: train.to,
      toCode: train.toCode,
      date,
      departure: train.departure,
      arrival: train.arrival,
      classCode: selectedClass.code,
      className: selectedClass.name,
      seatNumber: `IRCTC-${selectedClass.code}-001`,
      basePrice,
      gst,
      platformFee,
      totalPrice,
      status: selectedClass.status === "WL" ? "WAITLISTED" : "CONFIRMED",
      bookedAt: new Date().toISOString(),
      passengers,
    };

    const updated = [ticket, ...tickets];
    await saveTickets(updated);
    return ticket;
  }

  async function listForExchange(data: {
    ticketId?: string;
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
    passengerName: string;
  }) {
    const gst = Math.round(data.sellerPrice * EXCHANGE_GST_RATE);
    const totalBuyerPrice = data.sellerPrice + gst + EXCHANGE_PLATFORM_FEE;

    await apiRequest("POST", "/api/exchange/listings", {
      ...data,
      platformFee: EXCHANGE_PLATFORM_FEE,
      gst,
      totalBuyerPrice,
    });
  }

  async function requestExchange(listingId: string, requesterId: string, requesterName: string, requesterPhone: string) {
    await apiRequest("POST", `/api/exchange/listings/${listingId}/request`, {
      requesterId, requesterName, requesterPhone,
    });
  }

  async function cancelExchangeListing(listingId: string) {
    await apiRequest("POST", `/api/exchange/listings/${listingId}/cancel`, {});
  }

  async function approveExchange(listingId: string) {
    await apiRequest("POST", `/api/exchange/listings/${listingId}/approve`, {});
  }

  function getMyTransactions(userId: string): Transaction[] {
    return tickets
      .filter((t) => t.userId === userId)
      .map((t) => ({
        id: t.id,
        pnr: t.pnr,
        bookedAt: t.bookedAt,
        status: t.status,
        displayStatus: ((): "waitlist" | "confirmed" | "refund" => {
          if (t.status === "WAITLISTED") return "waitlist";
          if (t.status === "CONFIRMED") return "confirmed";
          return "refund";
        })(),
        totalPrice: t.totalPrice,
        refundAmount: t.status === "CANCELLED" ? Math.round(t.totalPrice * 0.8) : t.refundAmount,
        trainName: t.trainName,
      }))
      .sort((a, b) => new Date(b.bookedAt).getTime() - new Date(a.bookedAt).getTime());
  }

  function getMyTickets(userId: string): Ticket[] {
    return tickets.filter((t) => t.userId === userId);
  }

  function cancelTicket(ticketId: string) {
    const updated = tickets.map((t) =>
      t.id === ticketId 
        ? { 
            ...t, 
            status: "CANCELLED" as const,
            refundAmount: Math.round(t.totalPrice * 0.8)
          } 
        : t
    );
    saveTickets(updated);
  }

  async function refreshExchangeListings() {
    await loadExchangeListings();
  }

  function addRecentSearch(search: RouteSearch) {
    setRecentSearches(prev => {
      // Remove same route if exists to move it to top
      const filtered = prev.filter(s => !(s.fromCode === search.fromCode && s.toCode === search.toCode));
      const updated = [search, ...filtered].slice(0, 4); // Keep last 4 searches
      AsyncStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated)).catch(console.error);
      return updated;
    });
  }

  const value = useMemo(
    () => ({
      tickets,
      exchangeListings,
      wsConnected,
      bookTicket,
      listForExchange,
      requestExchange,
      cancelExchangeListing,
      approveExchange,
      getMyTickets,
      getMyTransactions,
      cancelTicket,
      refreshExchangeListings,
      recentSearches,
      addRecentSearch,
    }),
    [tickets, exchangeListings, wsConnected, recentSearches]
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData must be used within DataProvider");
  return ctx;
}
