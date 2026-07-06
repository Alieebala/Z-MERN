export interface Lga {
  name: string;
  type: string;
  lat: number;
  lng: number;
}

export const LGAS: Lga[] = [
  { name: "Gusau", type: "Capital", lat: 50, lng: 70 },
  { name: "Talata Mafara", type: "Hub", lat: 35, lng: 30 },
  { name: "Kaura Namoda", type: "Hub", lat: 20, lng: 75 },
  { name: "Anka", type: "Rural", lat: 65, lng: 35 },
  { name: "Bakura", type: "Rural", lat: 22, lng: 38 },
  { name: "Birnin Magaji", type: "Rural", lat: 15, lng: 85 },
  { name: "Bukkuyum", type: "Rural", lat: 70, lng: 20 },
  { name: "Bungudu", type: "Rural", lat: 48, lng: 60 },
  { name: "Gummi", type: "Rural", lat: 80, lng: 15 },
  { name: "Maradun", type: "Rural", lat: 30, lng: 50 },
  { name: "Maru", type: "Rural", lat: 75, lng: 55 },
  { name: "Shinkafi", type: "Rural", lat: 10, lng: 65 },
  { name: "Tsafe", type: "Rural", lat: 62, lng: 82 },
  { name: "Zurmi", type: "Rural", lat: 12, lng: 78 }
];
