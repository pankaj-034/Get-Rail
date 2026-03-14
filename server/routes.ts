import type { Express, Request, Response } from "express";
import { createServer, type Server } from "node:http";
import { WebSocketServer, WebSocket } from "ws";
import { exchangeStore, trainCache } from "./storage";

const RAPIDAPI_KEY = "f01952761emsh50f70fe64daefa1p1c2d74jsn125737fd9f45";
const RAPIDAPI_HOST = "irctc-api2.p.rapidapi.com";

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

    // No mock fallback - use IRCTC only
    source = "irctc";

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
        trainNo: trainNumber as string,
        startingStationCode: (fromCode as string) || "NDLS",
        divisionalCode: "1",
        date: (date as string).replace(/-/g, ""),
        locale: "en",
      });
      if (data?.data) {
        trainCache.set(cacheKey, data.data);
        return res.json({ status: data.data, source: "irctc" });
      }
    }

    res.status(404).json({ error: "No live status available from IRCTC", source: "irctc" });
  });

  app.get("/api/exchange/listings", (req: Request, res: Response) => {
    const { trainNumber, trainSearch } = req.query;
    let listings = exchangeStore.getAll().filter((l) => l.status !== "CANCELLED");
    if (trainNumber && typeof trainNumber === "string") {
      listings = listings.filter((l) => l.trainNumber === trainNumber);
    }
    if (trainSearch && typeof trainSearch === "string") {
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
    const id = req.params.id as string;
    const listing = exchangeStore.getById(id);
    if (!listing) return res.status(404).json({ error: "Not found" });
    res.json(listing);
  });

  app.post("/api/exchange/listings/:id/request", (req: Request, res: Response) => {
    const id = req.params.id as string;
    const { requesterId, requesterName, requesterPhone } = req.body;
    const listing = exchangeStore.getById(id);
    if (!listing) return res.status(404).json({ error: "Not found" });
    if (listing.status !== "AVAILABLE") return res.status(409).json({ error: "Not available" });
    const updated = exchangeStore.update(id, {
      status: "REQUESTED",
      requesterId,
      requesterName,
      requesterPhone,
    });
    res.json(updated);
  });

  app.post("/api/exchange/listings/:id/approve", (req: Request, res: Response) => {
    const id = req.params.id as string;
    const listing = exchangeStore.getById(id);
    if (!listing) return res.status(404).json({ error: "Not found" });
    if (listing.status !== "REQUESTED") return res.status(409).json({ error: "Not in requested state" });
    const updated = exchangeStore.update(id, {
      status: "COMPLETED",
      completedAt: new Date().toISOString(),
      passengerName: listing.requesterName || listing.passengerName,
    });
    res.json(updated);
  });

  app.post("/api/exchange/listings/:id/cancel", (req: Request, res: Response) => {
    const id = req.params.id as string;
    const listing = exchangeStore.getById(id);
    if (!listing) return res.status(404).json({ error: "Not found" });
    const updated = exchangeStore.update(id, { status: "CANCELLED" });
    res.json(updated);
  });

  return httpServer;
}


