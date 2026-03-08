import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { generatePNR, generateSeatNumber, EXCHANGE_GST_RATE, EXCHANGE_PLATFORM_FEE, Train, TrainClass } from "@/constants/trainData";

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
  passengers: Passenger[];
}

export interface ExchangeListing {
  id: string;
  ticketId: string;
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
}

interface DataContextValue {
  tickets: Ticket[];
  exchangeListings: ExchangeListing[];
  bookTicket: (params: {
    train: Train;
    selectedClass: TrainClass;
    date: string;
    passengers: Passenger[];
    userId: string;
    userPhone: string;
  }) => Promise<Ticket>;
  listForExchange: (ticketId: string, sellerPrice: number) => Promise<void>;
  requestExchange: (listingId: string, requesterId: string, requesterName: string, requesterPhone: string) => Promise<void>;
  cancelExchangeListing: (listingId: string) => void;
  completeExchange: (listingId: string) => Promise<void>;
  getMyTickets: (userId: string) => Ticket[];
  cancelTicket: (ticketId: string) => void;
}

const DataContext = createContext<DataContextValue | null>(null);
const TICKETS_KEY = "smartrail_tickets";
const EXCHANGE_KEY = "smartrail_exchange";

export function DataProvider({ children }: { children: ReactNode }) {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [exchangeListings, setExchangeListings] = useState<ExchangeListing[]>([]);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [t, e] = await Promise.all([
        AsyncStorage.getItem(TICKETS_KEY),
        AsyncStorage.getItem(EXCHANGE_KEY),
      ]);
      if (t) setTickets(JSON.parse(t));
      if (e) setExchangeListings(JSON.parse(e));
    } catch (err) {
      console.error("Failed to load data", err);
    }
  }

  async function saveTickets(updated: Ticket[]) {
    setTickets(updated);
    await AsyncStorage.setItem(TICKETS_KEY, JSON.stringify(updated));
  }

  async function saveExchangeListings(updated: ExchangeListing[]) {
    setExchangeListings(updated);
    await AsyncStorage.setItem(EXCHANGE_KEY, JSON.stringify(updated));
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
      pnr: generatePNR(),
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
      seatNumber: generateSeatNumber(selectedClass.code),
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

  async function listForExchange(ticketId: string, sellerPrice: number) {
    const ticket = tickets.find((t) => t.id === ticketId);
    if (!ticket) return;

    const gst = Math.round(sellerPrice * EXCHANGE_GST_RATE);
    const totalBuyerPrice = sellerPrice + gst + EXCHANGE_PLATFORM_FEE;

    const listing: ExchangeListing = {
      id: `exchange_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      ticketId: ticket.id,
      pnr: ticket.pnr,
      sellerId: ticket.userId,
      sellerName: ticket.passengerName,
      sellerPhone: ticket.userPhone,
      trainNumber: ticket.trainNumber,
      trainName: ticket.trainName,
      from: ticket.from,
      fromCode: ticket.fromCode,
      to: ticket.to,
      toCode: ticket.toCode,
      date: ticket.date,
      departure: ticket.departure,
      arrival: ticket.arrival,
      classCode: ticket.classCode,
      className: ticket.className,
      seatNumber: ticket.seatNumber,
      originalPrice: ticket.totalPrice,
      sellerPrice,
      platformFee: EXCHANGE_PLATFORM_FEE,
      gst,
      totalBuyerPrice,
      status: "AVAILABLE",
      createdAt: new Date().toISOString(),
      passengerName: ticket.passengerName,
    };

    await saveExchangeListings([listing, ...exchangeListings]);
  }

  async function requestExchange(listingId: string, requesterId: string, requesterName: string, requesterPhone: string) {
    const updated = exchangeListings.map((l) =>
      l.id === listingId
        ? { ...l, status: "REQUESTED" as const, requesterId, requesterName, requesterPhone }
        : l
    );
    await saveExchangeListings(updated);
  }

  function cancelExchangeListing(listingId: string) {
    const updated = exchangeListings.map((l) =>
      l.id === listingId ? { ...l, status: "CANCELLED" as const } : l
    );
    saveExchangeListings(updated);
  }

  async function completeExchange(listingId: string) {
    const listing = exchangeListings.find((l) => l.id === listingId);
    if (!listing || !listing.requesterId || !listing.requesterName) return;

    const updatedListings = exchangeListings.map((l) =>
      l.id === listingId
        ? { ...l, status: "COMPLETED" as const, completedAt: new Date().toISOString() }
        : l
    );
    await saveExchangeListings(updatedListings);

    const updatedTickets = tickets.map((t) =>
      t.id === listing.ticketId
        ? {
            ...t,
            userId: listing.requesterId!,
            userPhone: listing.requesterPhone || t.userPhone,
            passengerName: listing.requesterName!,
            passengers: t.passengers.map((p, i) =>
              i === 0 ? { ...p, name: listing.requesterName! } : p
            ),
          }
        : t
    );
    await saveTickets(updatedTickets);
  }

  function getMyTickets(userId: string): Ticket[] {
    return tickets.filter((t) => t.userId === userId);
  }

  function cancelTicket(ticketId: string) {
    const updated = tickets.map((t) =>
      t.id === ticketId ? { ...t, status: "CANCELLED" as const } : t
    );
    saveTickets(updated);
  }

  const value = useMemo(
    () => ({
      tickets,
      exchangeListings,
      bookTicket,
      listForExchange,
      requestExchange,
      cancelExchangeListing,
      completeExchange,
      getMyTickets,
      cancelTicket,
    }),
    [tickets, exchangeListings]
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData must be used within DataProvider");
  return ctx;
}
