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
