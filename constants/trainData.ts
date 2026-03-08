export interface TrainClass {
  code: string;
  name: string;
  available: number;
  price: number;
  status: "AVAILABLE" | "WL" | "REGRET";
  wlNumber?: number;
}

export interface Train {
  id: string;
  number: string;
  name: string;
  from: string;
  fromCode: string;
  to: string;
  toCode: string;
  departure: string;
  arrival: string;
  duration: string;
  days: string[];
  classes: TrainClass[];
  type: "RAJDHANI" | "SHATABDI" | "EXPRESS" | "SUPERFAST" | "INTERCITY";
}

export const STATIONS = [
  { name: "New Delhi", code: "NDLS", city: "Delhi" },
  { name: "Mumbai Central", code: "MMCT", city: "Mumbai" },
  { name: "Howrah Junction", code: "HWH", city: "Kolkata" },
  { name: "Chennai Central", code: "MAS", city: "Chennai" },
  { name: "Bengaluru City", code: "SBC", city: "Bengaluru" },
  { name: "Hyderabad", code: "HYB", city: "Hyderabad" },
  { name: "Ahmedabad Junction", code: "ADI", city: "Ahmedabad" },
  { name: "Pune Junction", code: "PUNE", city: "Pune" },
  { name: "Jaipur Junction", code: "JP", city: "Jaipur" },
  { name: "Lucknow Charbagh", code: "LKO", city: "Lucknow" },
  { name: "Patna Junction", code: "PNBE", city: "Patna" },
  { name: "Bhopal Junction", code: "BPL", city: "Bhopal" },
  { name: "Nagpur Junction", code: "NGP", city: "Nagpur" },
  { name: "Surat", code: "ST", city: "Surat" },
  { name: "Agra Cantt", code: "AGC", city: "Agra" },
  { name: "Varanasi Junction", code: "BSB", city: "Varanasi" },
  { name: "Amritsar Junction", code: "ASR", city: "Amritsar" },
  { name: "Chandigarh", code: "CDG", city: "Chandigarh" },
  { name: "Coimbatore Junction", code: "CBE", city: "Coimbatore" },
  { name: "Kochi Ernakulam", code: "ERS", city: "Kochi" },
];

export const SAMPLE_TRAINS: Train[] = [
  {
    id: "1",
    number: "12301",
    name: "Howrah Rajdhani",
    from: "New Delhi",
    fromCode: "NDLS",
    to: "Howrah Junction",
    toCode: "HWH",
    departure: "16:55",
    arrival: "09:55",
    duration: "17h 00m",
    days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    type: "RAJDHANI",
    classes: [
      { code: "1A", name: "First AC", available: 4, price: 4680, status: "AVAILABLE" },
      { code: "2A", name: "Second AC", available: 12, price: 2780, status: "AVAILABLE" },
      { code: "3A", name: "Third AC", available: 28, price: 1875, status: "AVAILABLE" },
    ],
  },
  {
    id: "2",
    number: "12951",
    name: "Mumbai Rajdhani",
    from: "New Delhi",
    fromCode: "NDLS",
    to: "Mumbai Central",
    toCode: "MMCT",
    departure: "16:25",
    arrival: "08:15",
    duration: "15h 50m",
    days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    type: "RAJDHANI",
    classes: [
      { code: "1A", name: "First AC", available: 0, price: 5180, status: "REGRET" },
      { code: "2A", name: "Second AC", available: 0, price: 3080, status: "WL", wlNumber: 12 },
      { code: "3A", name: "Third AC", available: 8, price: 2095, status: "AVAILABLE" },
    ],
  },
  {
    id: "3",
    number: "12259",
    name: "Sealdah Duronto",
    from: "New Delhi",
    fromCode: "NDLS",
    to: "Howrah Junction",
    toCode: "HWH",
    departure: "08:05",
    arrival: "00:10",
    duration: "16h 05m",
    days: ["Mon", "Wed", "Fri"],
    type: "SUPERFAST",
    classes: [
      { code: "2A", name: "Second AC", available: 22, price: 2460, status: "AVAILABLE" },
      { code: "3A", name: "Third AC", available: 45, price: 1640, status: "AVAILABLE" },
      { code: "SL", name: "Sleeper", available: 120, price: 580, status: "AVAILABLE" },
    ],
  },
  {
    id: "4",
    number: "22691",
    name: "Rajdhani Express",
    from: "New Delhi",
    fromCode: "NDLS",
    to: "Bengaluru City",
    toCode: "SBC",
    departure: "20:30",
    arrival: "06:45",
    duration: "34h 15m",
    days: ["Tue", "Thu", "Sun"],
    type: "RAJDHANI",
    classes: [
      { code: "1A", name: "First AC", available: 6, price: 7280, status: "AVAILABLE" },
      { code: "2A", name: "Second AC", available: 18, price: 4120, status: "AVAILABLE" },
      { code: "3A", name: "Third AC", available: 35, price: 2650, status: "AVAILABLE" },
    ],
  },
  {
    id: "5",
    number: "12002",
    name: "New Delhi Shatabdi",
    from: "New Delhi",
    fromCode: "NDLS",
    to: "Bhopal Junction",
    toCode: "BPL",
    departure: "06:00",
    arrival: "13:45",
    duration: "7h 45m",
    days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    type: "SHATABDI",
    classes: [
      { code: "CC", name: "Chair Car", available: 90, price: 1280, status: "AVAILABLE" },
      { code: "EC", name: "Executive Chair", available: 20, price: 2560, status: "AVAILABLE" },
    ],
  },
  {
    id: "6",
    number: "12621",
    name: "Tamil Nadu Express",
    from: "New Delhi",
    fromCode: "NDLS",
    to: "Chennai Central",
    toCode: "MAS",
    departure: "22:30",
    arrival: "07:40",
    duration: "33h 10m",
    days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    type: "EXPRESS",
    classes: [
      { code: "2A", name: "Second AC", available: 0, price: 3890, status: "WL", wlNumber: 23 },
      { code: "3A", name: "Third AC", available: 15, price: 2250, status: "AVAILABLE" },
      { code: "SL", name: "Sleeper", available: 280, price: 765, status: "AVAILABLE" },
    ],
  },
  {
    id: "7",
    number: "12723",
    name: "Telangana Express",
    from: "New Delhi",
    fromCode: "NDLS",
    to: "Hyderabad",
    toCode: "HYB",
    departure: "06:25",
    arrival: "14:40",
    duration: "32h 15m",
    days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    type: "SUPERFAST",
    classes: [
      { code: "3A", name: "Third AC", available: 42, price: 1980, status: "AVAILABLE" },
      { code: "SL", name: "Sleeper", available: 340, price: 660, status: "AVAILABLE" },
    ],
  },
];

export function getTrains(from: string, to: string): Train[] {
  return SAMPLE_TRAINS.filter(
    (t) =>
      (t.from.toLowerCase().includes(from.toLowerCase()) ||
        t.fromCode.toLowerCase().includes(from.toLowerCase())) &&
      (t.to.toLowerCase().includes(to.toLowerCase()) ||
        t.toCode.toLowerCase().includes(to.toLowerCase()))
  );
}

export function generatePNR(): string {
  return Math.floor(1000000000 + Math.random() * 9000000000).toString();
}

export function generateSeatNumber(classCode: string): string {
  const coaches: Record<string, string[]> = {
    "1A": ["A"],
    "2A": ["A", "B"],
    "3A": ["B", "C", "D"],
    SL: ["S1", "S2", "S3", "S4", "S5"],
    CC: ["C1", "C2", "C3"],
    EC: ["E1", "E2"],
  };
  const coachList = coaches[classCode] || ["G1"];
  const coach = coachList[Math.floor(Math.random() * coachList.length)];
  const seatNum = Math.floor(1 + Math.random() * 72);
  return `${coach}/${seatNum}`;
}

export const CLASS_NAMES: Record<string, string> = {
  "1A": "First AC",
  "2A": "Second AC",
  "3A": "Third AC",
  SL: "Sleeper",
  CC: "Chair Car",
  EC: "Exec Chair",
};

export const GST_RATE = 0.05;
export const PLATFORM_FEE = 35;
export const EXCHANGE_PLATFORM_FEE = 49;
export const EXCHANGE_GST_RATE = 0.18;
