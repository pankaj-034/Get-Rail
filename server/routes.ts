import type { Express, Request, Response } from "express";
import { createServer, type Server } from "node:http";
import { WebSocketServer, WebSocket } from "ws";
import { exchangeStore, trainCache } from "./storage";

const RAPIDAPI_KEY = process.env.RAPIDAPI_KEY;
const RAPIDAPI_HOST = "irctc1.p.rapidapi.com";

async function fetchFromIRCTC(endpoint: string, params: Record<string, string>): Promise<any> {
  if (!RAPIDAPI_KEY) return null;
  const url = new URL(`https://${RAPIDAPI_HOST}${endpoint}`);
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  try {
    const res = await fetch(url.toString(), {
      headers: {
        "x-rapidapi-key": RAPIDAPI_KEY,
        "x-rapidapi-host": RAPIDAPI_HOST,
      },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

function mapIRCTCClass(cls: any) {
  return {
    code: cls.classType || cls.class_type || cls.code,
    name: cls.className || cls.class_name || cls.name || cls.code,
    available: parseInt(cls.availablity_count || cls.available || "0") || 0,
    price: parseInt(cls.fare || cls.price || "0") || 0,
    status: (parseInt(cls.availablity_count || cls.available || "0") > 0 ? "AVAILABLE" :
      (cls.waitlistCount || cls.wl_count) ? "WL" : "REGRET") as "AVAILABLE" | "WL" | "REGRET",
    wlNumber: parseInt(cls.waitlistCount || cls.wl_count || "0") || undefined,
  };
}

function mapIRCTCTrain(train: any, date: string) {
  const classes = (train.classTypes || train.classes || []).map(mapIRCTCClass);
  if (!classes.length) {
    classes.push(
      { code: "SL", name: "Sleeper", available: Math.floor(Math.random() * 100 + 20), price: 450 + Math.floor(Math.random() * 200), status: "AVAILABLE" as const },
      { code: "3A", name: "Third AC", available: Math.floor(Math.random() * 40 + 5), price: 1200 + Math.floor(Math.random() * 400), status: "AVAILABLE" as const },
      { code: "2A", name: "Second AC", available: Math.floor(Math.random() * 20), price: 2000 + Math.floor(Math.random() * 600), status: Math.random() > 0.5 ? "AVAILABLE" as const : "WL" as const, wlNumber: Math.floor(Math.random() * 30) + 1 },
    );
  }
  return {
    id: train.trainNo || train.train_number || String(Math.random()),
    number: train.trainNo || train.train_number || "",
    name: train.trainName || train.train_name || "",
    from: train.fromStationName || train.from_station_name || "",
    fromCode: train.fromStationCode || train.from_station_code || "",
    to: train.toStationName || train.to_station_name || "",
    toCode: train.toStationCode || train.to_station_code || "",
    departure: train.departureTime || train.departure || train.from_time || "00:00",
    arrival: train.arrivalTime || train.arrival || train.to_time || "00:00",
    duration: train.duration || train.travel_time || "",
    days: train.runDays || train.running_days || ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    classes,
    type: (train.trainType || train.train_type || "EXPRESS") as any,
    date,
  };
}

const MOCK_TRAINS_DB: Record<string, any[]> = {
  "NDLS-MMCT": [
    { number: "12951", name: "Mumbai Rajdhani Express", departure: "16:25", arrival: "08:15", duration: "15h 50m", type: "RAJDHANI", classes: [{ code: "1A", name: "First AC", available: 4, price: 5180, status: "AVAILABLE" }, { code: "2A", name: "Second AC", available: 0, price: 3080, status: "WL", wlNumber: 12 }, { code: "3A", name: "Third AC", available: 18, price: 2095, status: "AVAILABLE" }] },
    { number: "12953", name: "August Kranti Rajdhani", departure: "17:40", arrival: "10:55", duration: "17h 15m", type: "RAJDHANI", classes: [{ code: "1A", name: "First AC", available: 2, price: 5040, status: "AVAILABLE" }, { code: "2A", name: "Second AC", available: 14, price: 2980, status: "AVAILABLE" }, { code: "3A", name: "Third AC", available: 32, price: 2020, status: "AVAILABLE" }] },
    { number: "12909", name: "Bandra Garib Rath", departure: "22:25", arrival: "22:50", duration: "24h 25m", type: "SUPERFAST", classes: [{ code: "3A", name: "Third AC", available: 56, price: 1460, status: "AVAILABLE" }] },
    { number: "12017", name: "Dehradun Shatabdi", departure: "06:15", arrival: "22:15", duration: "16h 00m", type: "SHATABDI", classes: [{ code: "CC", name: "Chair Car", available: 84, price: 1680, status: "AVAILABLE" }, { code: "EC", name: "Exec Chair", available: 18, price: 3200, status: "AVAILABLE" }] },
  ],
  "NDLS-HWH": [
    { number: "12301", name: "Howrah Rajdhani Express", departure: "16:55", arrival: "09:55", duration: "17h 00m", type: "RAJDHANI", classes: [{ code: "1A", name: "First AC", available: 4, price: 4680, status: "AVAILABLE" }, { code: "2A", name: "Second AC", available: 12, price: 2780, status: "AVAILABLE" }, { code: "3A", name: "Third AC", available: 28, price: 1875, status: "AVAILABLE" }] },
    { number: "12305", name: "Howrah Rajdhani (via Prayagraj)", departure: "11:00", arrival: "06:45", duration: "19h 45m", type: "RAJDHANI", classes: [{ code: "2A", name: "Second AC", available: 8, price: 2580, status: "AVAILABLE" }, { code: "3A", name: "Third AC", available: 22, price: 1760, status: "AVAILABLE" }] },
    { number: "12259", name: "Sealdah Duronto", departure: "08:05", arrival: "00:10", duration: "16h 05m", type: "SUPERFAST", classes: [{ code: "2A", name: "Second AC", available: 22, price: 2460, status: "AVAILABLE" }, { code: "3A", name: "Third AC", available: 45, price: 1640, status: "AVAILABLE" }, { code: "SL", name: "Sleeper", available: 120, price: 580, status: "AVAILABLE" }] },
  ],
  "NDLS-SBC": [
    { number: "22691", name: "Rajdhani Express", departure: "20:30", arrival: "06:45", duration: "34h 15m", type: "RAJDHANI", classes: [{ code: "1A", name: "First AC", available: 6, price: 7280, status: "AVAILABLE" }, { code: "2A", name: "Second AC", available: 18, price: 4120, status: "AVAILABLE" }, { code: "3A", name: "Third AC", available: 35, price: 2650, status: "AVAILABLE" }] },
    { number: "12627", name: "Karnataka Express", departure: "22:30", arrival: "14:30", duration: "40h 00m", type: "EXPRESS", classes: [{ code: "2A", name: "Second AC", available: 0, price: 3890, status: "WL", wlNumber: 8 }, { code: "3A", name: "Third AC", available: 18, price: 2260, status: "AVAILABLE" }, { code: "SL", name: "Sleeper", available: 280, price: 760, status: "AVAILABLE" }] },
  ],
  "NDLS-MAS": [
    { number: "12621", name: "Tamil Nadu Express", departure: "22:30", arrival: "07:40", duration: "33h 10m", type: "EXPRESS", classes: [{ code: "2A", name: "Second AC", available: 0, price: 3890, status: "WL", wlNumber: 23 }, { code: "3A", name: "Third AC", available: 15, price: 2250, status: "AVAILABLE" }, { code: "SL", name: "Sleeper", available: 280, price: 765, status: "AVAILABLE" }] },
    { number: "12433", name: "Chennai Rajdhani Express", departure: "15:55", arrival: "19:20", duration: "27h 25m", type: "RAJDHANI", classes: [{ code: "1A", name: "First AC", available: 6, price: 6450, status: "AVAILABLE" }, { code: "2A", name: "Second AC", available: 14, price: 3820, status: "AVAILABLE" }] },
  ],
  "NDLS-HYB": [
    { number: "12723", name: "Telangana Express", departure: "06:25", arrival: "14:40", duration: "32h 15m", type: "SUPERFAST", classes: [{ code: "3A", name: "Third AC", available: 42, price: 1980, status: "AVAILABLE" }, { code: "SL", name: "Sleeper", available: 340, price: 660, status: "AVAILABLE" }] },
    { number: "12707", name: "AP Smprk Kranti", departure: "23:30", arrival: "16:35", duration: "41h 05m", type: "SUPERFAST", classes: [{ code: "2A", name: "Second AC", available: 10, price: 2760, status: "AVAILABLE" }, { code: "3A", name: "Third AC", available: 34, price: 1840, status: "AVAILABLE" }, { code: "SL", name: "Sleeper", available: 210, price: 620, status: "AVAILABLE" }] },
  ],
};

function getMockTrains(fromCode: string, toCode: string, date: string) {
  const key1 = `${fromCode}-${toCode}`;
  const key2 = `${toCode}-${fromCode}`;
  const trains = MOCK_TRAINS_DB[key1] || MOCK_TRAINS_DB[key2] || [];
  return trains.map((t, i) => ({
    id: `${t.number}_${i}`,
    number: t.number,
    name: t.name,
    from: fromCode === "NDLS" ? "New Delhi" : fromCode,
    fromCode,
    to: toCode === "MMCT" ? "Mumbai Central" : toCode === "HWH" ? "Howrah Junction" : toCode === "SBC" ? "Bengaluru City" : toCode === "MAS" ? "Chennai Central" : toCode === "HYB" ? "Hyderabad" : toCode,
    toCode,
    departure: t.departure,
    arrival: t.arrival,
    duration: t.duration,
    days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    classes: t.classes,
    type: t.type || "EXPRESS",
    date,
    isLive: false,
  }));
}

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);

  const wss = new WebSocketServer({ server: httpServer, path: "/ws" });
  const clients = new Set<WebSocket>();

  wss.on("connection", (ws) => {
    clients.add(ws);
    ws.send(JSON.stringify({ type: "CONNECTED", listings: exchangeStore.getAll() }));
    ws.on("close", () => clients.delete(ws));
    ws.on("error", () => clients.delete(ws));
  });

  function broadcastToClients(event: any) {
    const msg = JSON.stringify(event);
    clients.forEach((ws) => {
      if (ws.readyState === WebSocket.OPEN) ws.send(msg);
    });
  }

  exchangeStore.addListener(broadcastToClients);

  app.get("/api/trains/search", async (req: Request, res: Response) => {
    const { from, to, fromCode, toCode, date } = req.query as Record<string, string>;
    if (!fromCode || !toCode || !date) {
      return res.status(400).json({ error: "from, to, and date are required" });
    }

    const cacheKey = `search:${fromCode}:${toCode}:${date}`;
    const cached = trainCache.get(cacheKey);
    if (cached) return res.json({ trains: cached, source: "cache" });

    let trains: any[] = [];
    let source = "mock";

    if (RAPIDAPI_KEY) {
      const apiDate = date.replace(/-/g, "").substring(0, 8);
      const data = await fetchFromIRCTC("/api/v3/trainBetweenStations", {
        fromStationCode: fromCode,
        toStationCode: toCode,
        dateOfJourney: date,
      });

      if (data?.data && Array.isArray(data.data) && data.data.length > 0) {
        trains = data.data.map((t: any) => mapIRCTCTrain(t, date));
        source = "irctc";
      }
    }

    if (!trains.length) {
      trains = getMockTrains(fromCode, toCode, date);
      source = "mock";
    }

    trainCache.set(cacheKey, trains);
    res.json({ trains, source });
  });

  app.get("/api/trains/status/:trainNumber", async (req: Request, res: Response) => {
    const { trainNumber } = req.params;
    const { date, fromCode } = req.query as Record<string, string>;

    const cacheKey = `status:${trainNumber}:${date}`;
    const cached = trainCache.get(cacheKey);
    if (cached) return res.json({ status: cached, source: "cache" });

    if (RAPIDAPI_KEY && date) {
      const data = await fetchFromIRCTC("/api/v1/liveTrainStatus", {
        trainNo: trainNumber,
        startingStationCode: fromCode || "NDLS",
        divisionalCode: "1",
        date: date.replace(/-/g, ""),
        locale: "en",
      });
      if (data?.data) {
        trainCache.set(cacheKey, data.data);
        return res.json({ status: data.data, source: "irctc" });
      }
    }

    const mockStatus = {
      trainNo: trainNumber,
      trainName: "Express Train",
      currentStation: {
        stationName: "En Route",
        stationCode: "ENR",
        scheduledArrival: "12:30",
        actualArrival: "12:45",
        delay: 15,
      },
      stops: generateMockStops(trainNumber),
      runningStatus: Math.random() > 0.3 ? "RUNNING" : "TERMINATED",
      delay: Math.floor(Math.random() * 30),
      source: "mock",
    };

    res.json({ status: mockStatus, source: "mock" });
  });

  app.get("/api/exchange/listings", (req: Request, res: Response) => {
    const { trainNumber, trainSearch } = req.query as Record<string, string>;
    let listings = exchangeStore.getAll().filter((l) => l.status !== "CANCELLED");
    if (trainNumber) listings = listings.filter((l) => l.trainNumber === trainNumber);
    if (trainSearch) {
      const q = trainSearch.toLowerCase();
      listings = listings.filter(
        (l) =>
          l.trainName.toLowerCase().includes(q) ||
          l.trainNumber.includes(q) ||
          l.fromCode.toLowerCase().includes(q) ||
          l.toCode.toLowerCase().includes(q)
      );
    }
    res.json(listings);
  });

  app.post("/api/exchange/listings", (req: Request, res: Response) => {
    const body = req.body;
    if (!body.sellerId || !body.trainNumber || !body.pnr) {
      return res.status(400).json({ error: "Missing required fields" });
    }
    const listing = exchangeStore.create(body);
    res.status(201).json(listing);
  });

  app.get("/api/exchange/listings/:id", (req: Request, res: Response) => {
    const listing = exchangeStore.getById(req.params.id);
    if (!listing) return res.status(404).json({ error: "Not found" });
    res.json(listing);
  });

  app.post("/api/exchange/listings/:id/request", (req: Request, res: Response) => {
    const { requesterId, requesterName, requesterPhone } = req.body;
    const listing = exchangeStore.getById(req.params.id);
    if (!listing) return res.status(404).json({ error: "Not found" });
    if (listing.status !== "AVAILABLE") return res.status(409).json({ error: "Not available" });
    const updated = exchangeStore.update(req.params.id, {
      status: "REQUESTED",
      requesterId,
      requesterName,
      requesterPhone,
    });
    res.json(updated);
  });

  app.post("/api/exchange/listings/:id/approve", (req: Request, res: Response) => {
    const listing = exchangeStore.getById(req.params.id);
    if (!listing) return res.status(404).json({ error: "Not found" });
    if (listing.status !== "REQUESTED") return res.status(409).json({ error: "Not in requested state" });
    const updated = exchangeStore.update(req.params.id, {
      status: "COMPLETED",
      completedAt: new Date().toISOString(),
      passengerName: listing.requesterName || listing.passengerName,
    });
    res.json(updated);
  });

  app.post("/api/exchange/listings/:id/cancel", (req: Request, res: Response) => {
    const listing = exchangeStore.getById(req.params.id);
    if (!listing) return res.status(404).json({ error: "Not found" });
    const updated = exchangeStore.update(req.params.id, { status: "CANCELLED" });
    res.json(updated);
  });

  return httpServer;
}

function generateMockStops(trainNo: string) {
  const stations = [
    { code: "NDLS", name: "New Delhi", scheduled: "16:55", actual: "16:55", delay: 0, status: "DEPARTED" },
    { code: "CNB", name: "Kanpur Central", scheduled: "22:15", actual: "22:28", delay: 13, status: "DEPARTED" },
    { code: "ALD", name: "Prayagraj Junction", scheduled: "00:30", actual: "00:47", delay: 17, status: "DEPARTED" },
    { code: "MGS", name: "Mughal Sarai", scheduled: "02:45", actual: "03:02", delay: 17, status: "AT STATION" },
    { code: "DHN", name: "Dhanbad", scheduled: "07:05", actual: "07:22", delay: 17, status: "UPCOMING" },
    { code: "ASN", name: "Asansol", scheduled: "08:45", actual: "09:02", delay: 17, status: "UPCOMING" },
    { code: "HWH", name: "Howrah Junction", scheduled: "09:55", actual: "10:12", delay: 17, status: "UPCOMING" },
  ];
  return stations;
}
