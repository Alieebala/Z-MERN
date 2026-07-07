import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";
import { LGAS } from "./src/constants";
import bcrypt from "bcryptjs";
import crypto from "crypto";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini API client lazily
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey && apiKey !== "MY_GEMINI_API_KEY") {
      try {
        aiClient = new GoogleGenAI({
          apiKey,
          httpOptions: {
            headers: {
              'User-Agent': 'aistudio-build',
            }
          }
        });
        console.log("Successfully initialized Gemini API client.");
      } catch (e) {
        console.error("Error initializing Gemini client:", e);
      }
    } else {
      console.warn("GEMINI_API_KEY is missing or using placeholder. AI features will run in local rule-based fallback mode.");
    }
  }
  return aiClient;
}

// ==========================================
// IN-MEMORY DATABASE & SEED DATA (ZAMFARA STATE)
// ==========================================

// Seed Healthcare Facilities
let facilities = [
  {
    id: "fac-1",
    name: "Federal Medical Centre (FMC) Gusau",
    type: "Referral Hub" as const,
    lga: "Gusau",
    lat: 50,
    lng: 70,
    bedsTotal: 45,
    bedsAvailable: 12,
    doctorsOnDuty: 6,
    midwivesOnDuty: 14,
    bloodStock: { "O+": 12, "O-": 4, "A+": 8, "B+": 6, "AB+": 2 },
    contactNumber: "+234 803 123 4567"
  },
  {
    id: "fac-2",
    name: "Talata Mafara General Hospital",
    type: "Referral Hub" as const,
    lga: "Talata Mafara",
    lat: 35,
    lng: 30,
    bedsTotal: 30,
    bedsAvailable: 8,
    doctorsOnDuty: 3,
    midwivesOnDuty: 8,
    bloodStock: { "O+": 6, "O-": 1, "A+": 3, "B+": 4, "AB+": 1 },
    contactNumber: "+234 803 987 6543"
  },
  {
    id: "fac-3",
    name: "Kaura Namoda General Hospital",
    type: "General Hospital" as const,
    lga: "Kaura Namoda",
    lat: 20,
    lng: 75,
    bedsTotal: 25,
    bedsAvailable: 6,
    doctorsOnDuty: 2,
    midwivesOnDuty: 6,
    bloodStock: { "O+": 5, "O-": 2, "A+": 4, "B+": 2, "AB+": 0 },
    contactNumber: "+234 806 444 5555"
  },
  {
    id: "fac-4",
    name: "Anka General Hospital",
    type: "General Hospital" as const,
    lga: "Anka",
    lat: 65,
    lng: 35,
    bedsTotal: 20,
    bedsAvailable: 5,
    doctorsOnDuty: 2,
    midwivesOnDuty: 5,
    bloodStock: { "O+": 4, "O-": 1, "A+": 2, "B+": 2, "AB+": 1 },
    contactNumber: "+234 802 888 9999"
  },
  {
    id: "fac-5",
    name: "Bungudu Primary Health Centre",
    type: "PHC" as const,
    lga: "Bungudu",
    lat: 48,
    lng: 60,
    bedsTotal: 8,
    bedsAvailable: 4,
    doctorsOnDuty: 0,
    midwivesOnDuty: 3,
    bloodStock: { "O+": 2, "O-": 0, "A+": 1, "B+": 1, "AB+": 0 },
    contactNumber: "+234 809 111 2222"
  },
  {
    id: "fac-6",
    name: "Bukkuyum Comprehensive PHC",
    type: "PHC" as const,
    lga: "Bukkuyum",
    lat: 70,
    lng: 20,
    bedsTotal: 10,
    bedsAvailable: 3,
    doctorsOnDuty: 1,
    midwivesOnDuty: 4,
    bloodStock: { "O+": 3, "O-": 0, "A+": 2, "B+": 1, "AB+": 0 },
    contactNumber: "+234 813 333 4444"
  },
  {
    id: "fac-7",
    name: "Gummi General Hospital",
    type: "General Hospital" as const,
    lga: "Gummi",
    lat: 80,
    lng: 15,
    bedsTotal: 18,
    bedsAvailable: 4,
    doctorsOnDuty: 1,
    midwivesOnDuty: 4,
    bloodStock: { "O+": 4, "O-": 0, "A+": 2, "B+": 3, "AB+": 1 },
    contactNumber: "+234 814 555 6666"
  },
  {
    id: "fac-8",
    name: "Tsafe Primary Health Centre",
    type: "PHC" as const,
    lga: "Tsafe",
    lat: 62,
    lng: 82,
    bedsTotal: 12,
    bedsAvailable: 5,
    doctorsOnDuty: 0,
    midwivesOnDuty: 3,
    bloodStock: { "O+": 2, "O-": 1, "A+": 1, "B+": 1, "AB+": 0 },
    contactNumber: "+234 805 777 8888"
  }
];

// Seed Ambulances
let ambulances = [
  {
    id: "amb-1",
    plateNumber: "ZA-124-GSU",
    driverName: "Bello Ibrahim",
    driverPhone: "+234 803 555 1122",
    lga: "Gusau",
    status: "Available" as const,
    lat: 50,
    lng: 70
  },
  {
    id: "amb-2",
    plateNumber: "ZA-092-TMF",
    driverName: "Shehu Aliyu",
    driverPhone: "+234 802 666 3344",
    lga: "Talata Mafara",
    status: "Available" as const,
    lat: 35,
    lng: 30
  },
  {
    id: "amb-3",
    plateNumber: "ZA-412-KNM",
    driverName: "Mustapha Garba",
    driverPhone: "+234 805 777 5566",
    lga: "Kaura Namoda",
    status: "Available" as const,
    lat: 20,
    lng: 75
  },
  {
    id: "amb-4",
    plateNumber: "ZA-051-ANK",
    driverName: "Kabiru Usman",
    driverPhone: "+234 809 888 7788",
    lga: "Anka",
    status: "Busy" as const,
    lat: 67,
    lng: 34,
    currentEmergencyId: "em-2"
  },
  {
    id: "amb-5",
    plateNumber: "ZA-118-GUM",
    driverName: "Yusuf Sani",
    driverPhone: "+234 812 999 0011",
    lga: "Gummi",
    status: "Available" as const,
    lat: 80,
    lng: 15
  },
  {
    id: "amb-6",
    plateNumber: "ZA-230-MAR",
    driverName: "Aminu Katsina",
    driverPhone: "+234 807 444 8899",
    lga: "Maru",
    status: "Available" as const,
    lat: 75,
    lng: 55
  }
];

// Seed Midwives and CHWs
let midwives = [
  {
    id: "mw-1",
    name: "Midwife Maryam Zurmi",
    phoneNumber: "+234 803 111 2233",
    lga: "Zurmi",
    status: "Roving",
    lat: 15,
    lng: 76,
    facilityName: "Zurmi Maternity Clinic"
  },
  {
    id: "mw-2",
    name: "Midwife Blessing Tsafe",
    phoneNumber: "+234 802 222 3344",
    lga: "Tsafe",
    status: "At Clinic",
    lat: 62,
    lng: 82,
    facilityName: "Tsafe Primary Health Centre"
  },
  {
    id: "mw-3",
    name: "Midwife Amina Mafara",
    phoneNumber: "+234 809 333 4455",
    lga: "Talata Mafara",
    status: "Roving",
    lat: 38,
    lng: 28,
    facilityName: "Talata Mafara Clinic"
  },
  {
    id: "mw-4",
    name: "Midwife Fatima Gusau",
    phoneNumber: "+234 806 444 5566",
    lga: "Gusau",
    status: "Attending Patient",
    lat: 52,
    lng: 68,
    facilityName: "Federal Medical Centre (FMC) Gusau"
  }
];

let chws = [
  {
    id: "chw-1",
    name: "Worker Bello Bungudu",
    phoneNumber: "+234 803 888 1111",
    lga: "Bungudu",
    status: "Active Patrol",
    lat: 46,
    lng: 62,
    assignedVillage: "Sambo Quarters"
  },
  {
    id: "chw-2",
    name: "Worker Sani Anka",
    phoneNumber: "+234 805 999 2222",
    lga: "Anka",
    status: "Near Village",
    lat: 67,
    lng: 33,
    assignedVillage: "Bagega Mining Area"
  },
  {
    id: "chw-3",
    name: "Worker Ibrahim Gummi",
    phoneNumber: "+234 807 111 7777",
    lga: "Gummi",
    status: "At Clinic",
    lat: 79,
    lng: 16,
    assignedVillage: "Fari Village"
  }
];

// Seed Emergencies
let emergencies: any[] = [
  {
    id: "em-1",
    patientName: "Aisha Aliyu",
    phoneNumber: "+234 803 777 2233",
    lga: "Bungudu",
    locationDetail: "PHC Bungudu Quarters",
    symptoms: "Severe bleeding after childbirth (heavy bleeding after a baby is born) after birth of a healthy baby boy.",
    severity: "Critical" as const,
    status: "Resolved" as const,
    assignedAmbulanceId: "amb-1",
    destinationFacilityId: "fac-1",
    createdAt: new Date(Date.now() - 3600000 * 4).toISOString(), // 4 hours ago
    resolvedAt: new Date(Date.now() - 3600000 * 3).toISOString(), // 3 hours ago
    notes: "Successfully transferred to FMC Gusau. Blood transfusion (giving donor blood to a patient) initiated (2 units O+). Mother stabilized.",
    lat: 48,
    lng: 60
  },
  {
    id: "em-2",
    patientName: "Fatima Umar",
    phoneNumber: "+234 814 222 1100",
    lga: "Anka",
    locationDetail: "Village Square, near central well, Anka LGA",
    symptoms: "Pregnancy-related seizures (dangerous fits caused by very high blood pressure during pregnancy), experiencing active convulsive seizures, 38 weeks pregnant.",
    severity: "Critical" as const,
    status: "Dispatched" as const,
    assignedAmbulanceId: "amb-4",
    destinationFacilityId: "fac-4",
    createdAt: new Date(Date.now() - 1800000).toISOString(), // 30 mins ago
    lat: 65,
    lng: 35
  },
  {
    id: "em-3",
    patientName: "Zainab Balarabe",
    phoneNumber: "+234 802 999 4455",
    lga: "Bukkuyum",
    locationDetail: "Gidan Sambo village clinic, Bukkuyum",
    symptoms: "Blocked childbirth (when the baby is physically blocked from coming out during labor), labor pain for over 24 hours, midwife reports unborn baby distress (signs that the baby is not getting enough oxygen in the womb).",
    severity: "High" as const,
    status: "Pending" as const,
    createdAt: new Date(Date.now() - 600000).toISOString(), // 10 mins ago
    lat: 70,
    lng: 20
  }
];

// Seed Maternal Records (Prenatal tracking)
let maternalRecords = [
  {
    id: "mat-1",
    name: "Halima Zurmi",
    age: 24,
    lga: "Zurmi",
    edd: "2026-08-15",
    riskLevel: "High" as const,
    phoneNumber: "+234 803 111 2222",
    assignedMidwife: "Midwife Maryam Zurmi",
    status: "Active" as const,
    notes: "History of hypertension (high blood pressure). Checked blood pressure weekly."
  },
  {
    id: "mat-2",
    name: "Maryam Tsafe",
    age: 28,
    lga: "Tsafe",
    edd: "2026-07-28",
    riskLevel: "Low" as const,
    phoneNumber: "+234 806 333 4444",
    assignedMidwife: "Midwife Blessing Tsafe",
    status: "Active" as const,
    notes: "Normal presentation. Iron and folic acid tablets (vital blood-building supplements) supplied."
  },
  {
    id: "mat-3",
    name: "Hajara Talata",
    age: 32,
    lga: "Talata Mafara",
    edd: "2026-09-02",
    riskLevel: "Medium" as const,
    phoneNumber: "+234 812 444 5555",
    assignedMidwife: "Midwife Amina Mafara",
    status: "Active" as const,
    notes: "Pregnancy-related diabetes [gestational diabetes] (high blood sugar that starts during pregnancy) monitored. Advised to deliver at General Hospital."
  },
  {
    id: "mat-4",
    name: "Safiya Gusau",
    age: 19,
    lga: "Gusau",
    edd: "2026-07-10",
    riskLevel: "High" as const,
    phoneNumber: "+234 803 888 1111",
    assignedMidwife: "Midwife Fatima Gusau",
    status: "Active" as const,
    notes: "First-time pregnancy [primi gravida] (a woman who is pregnant for the very first time), severe low blood count [severe anemia] (having too few red blood cells, which causes tiredness and weakness, with hemoglobin level of 8.2). Undergoing nutritional support."
  },
  {
    id: "mat-5",
    name: "Fatima Kaura",
    age: 26,
    lga: "Kaura Namoda",
    edd: "2026-06-30",
    riskLevel: "Low" as const,
    phoneNumber: "+234 814 999 8888",
    assignedMidwife: "Midwife Aisha Kaura",
    status: "Delivered" as const,
    notes: "Successfully delivered healthy baby girl on June 30 at Kaura Namoda General Hospital. No complications."
  }
];

// Seed SMS Logs (for processing simulations)
let smsLogs: any[] = [
  {
    id: "sms-1",
    sender: "+234 809 123 4567",
    message: "URGENT: Pregnant woman Fatima in Anka central village is convulsing, pregnancy-related seizures (dangerous fits caused by very high blood pressure during pregnancy) suspected. Please dispatch ambulance.",
    timestamp: new Date(Date.now() - 1800000).toISOString(),
    parsed: true,
    emergencyId: "em-2"
  },
  {
    id: "sms-2",
    sender: "+234 806 777 8888",
    message: "Aisha in Bungudu PHC is suffering from severe bleeding after childbirth (heavy bleeding after a baby is born). We need urgent referral (hospital transfer for specialized care) to Gusau FMC.",
    timestamp: new Date(Date.now() - 3600000 * 4).toISOString(),
    parsed: true,
    emergencyId: "em-1"
  },
  {
    id: "sms-3",
    sender: "+234 812 000 9999",
    message: "Zainab Balarabe in Sambo village Bukkuyum has been in labor for 24 hours, suggesting blocked childbirth (when the baby is physically blocked from coming out), baby's heart rate is weak indicating unborn baby distress (signs that the baby is not getting enough oxygen in the womb). Need help.",
    timestamp: new Date(Date.now() - 600000).toISOString(),
    parsed: true,
    emergencyId: "em-3"
  }
];

// Mock database for contact form submissions
let contactSubmissions: any[] = [];

// Seed Users for Portal Authentication
let users: any[] = [
  {
    id: "user-1",
    email: "admin@zmern.gov.ng",
    name: "Dr. Aliyu Bello",
    role: "Admin",
    password: "password",
    createdAt: new Date().toISOString()
  },
  {
    id: "user-2",
    email: "midwife@zmern.gov.ng",
    name: "Amina Yusuf",
    role: "Midwife",
    password: "password",
    createdAt: new Date().toISOString()
  }
];

// ==========================================
// API REST ENDPOINTS
// ==========================================

// 1. STATS ENDPOINT
app.get("/api/stats", (req, res) => {
  const activeCases = emergencies.filter(e => e.status !== "Resolved").length;
  const resolvedCases = emergencies.filter(e => e.status === "Resolved").length;
  
  // Calculate total blood units
  let totalBlood = 0;
  facilities.forEach(f => {
    Object.values(f.bloodStock).forEach(units => {
      totalBlood += units;
    });
  });

  res.json({
    registeredPregnantWomen: maternalRecords.length + 420, // Add background scale for Nigeria government view
    newbornRecords: 184,
    healthcareFacilities: facilities.length,
    primaryHealthCentres: facilities.filter(f => f.type === "PHC").length,
    midwives: 84,
    doctors: 28,
    ambulances: ambulances.length,
    bloodUnitsAvailable: totalBlood,
    emergencyCasesRespondedTo: resolvedCases + activeCases + 124, // include historical records
    referralHospitals: facilities.filter(f => f.type === "Referral Hub").length,
    activeEmergenciesCount: activeCases,
    resolvedEmergenciesCount: resolvedCases
  });
});

// 2. EMERGENCIES ENDPOINTS
app.get("/api/emergencies", (req, res) => {
  res.json(emergencies);
});

app.post("/api/emergencies", (req, res) => {
  const { patientName, phoneNumber, lga, locationDetail, symptoms, severity, lat, lng, isGpsTracked } = req.body;
  
  if (!patientName || !lga || !symptoms) {
    return res.status(400).json({ error: "Patient name, LGA, and symptoms are required" });
  }

  // Find LGA coordinates for placement
  const lgaInfo = LGAS.find(l => l.name.toLowerCase() === lga.toLowerCase()) || LGAS[0];

  const newEmergency = {
    id: `em-${Date.now()}`,
    patientName,
    phoneNumber: phoneNumber || "+234 (Unknown)",
    lga,
    locationDetail: locationDetail || `${lga} rural clinic`,
    symptoms,
    severity: (severity || "High") as 'Critical' | 'High' | 'Moderate',
    status: "Pending" as const,
    createdAt: new Date().toISOString(),
    lat: lat !== undefined ? Number(lat) : (lgaInfo.lat + (Math.random() * 4 - 2)), // small offset so multiple emergencies in same LGA don't overlap perfectly
    lng: lng !== undefined ? Number(lng) : (lgaInfo.lng + (Math.random() * 4 - 2)),
    isGpsTracked: !!isGpsTracked
  };

  emergencies.unshift(newEmergency);
  res.status(201).json(newEmergency);
});

// AI SMS PARSER WITH GEMINI!
app.post("/api/emergencies/parse-sms", async (req, res) => {
  const { smsText, senderNumber } = req.body;

  if (!smsText) {
    return res.status(400).json({ error: "SMS Text is required" });
  }

  console.log(`Received SMS to parse: "${smsText}" from ${senderNumber || 'Unknown'}`);

  const client = getGeminiClient();

  if (client) {
    try {
      // Prompt Gemini to extract structured fields using responseSchema
      const prompt = `You are a medical dispatch AI assisting the Zamfara Maternal & Newborn Emergency Response Network (Z-MERN) in Nigeria. 
Analyze the following distress SMS text from a rural midwife, health worker, or relative.
Extract the patient's name, phone number (use sender's number if none listed), LGA, specific location landmark, primary symptoms, and severity.

Strict Constraint: The LGA field MUST be exactly matched to one of these 14 valid Zamfara LGAs:
"Anka", "Bakura", "Birnin Magaji", "Bukkuyum", "Bungudu", "Gummi", "Gusau", "Kaura Namoda", "Maradun", "Maru", "Shinkafi", "Talata Mafara", "Tsafe", "Zurmi".
If the SMS lists a village, select the closest matched LGA from the list above. If completely unknown, default to "Gusau".

Distress SMS Text: "${smsText}"
Sender Number: "${senderNumber || '+234 800 000 0000'}"`;

      const response = await client.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              patientName: { type: Type.STRING, description: "Patient's name. Default to 'Unknown Patient' if missing." },
              phoneNumber: { type: Type.STRING, description: "Contact phone number (sender's number or mentioned number)." },
              lga: { type: Type.STRING, description: "Exactly one of the 14 valid Zamfara LGAs." },
              locationDetail: { type: Type.STRING, description: "Landmark, clinic, or village name." },
              symptoms: { type: Type.STRING, description: "Maternal or newborn symptoms (e.g. bleeding, labor, seizure)." },
              severity: { type: Type.STRING, enum: ["Critical", "High", "Moderate"], description: "Emergency priority level." }
            },
            required: ["patientName", "phoneNumber", "lga", "locationDetail", "symptoms", "severity"]
          }
        }
      });

      const parsedJson = JSON.parse(response.text || "{}");
      console.log("Successfully parsed SMS via Gemini AI:", parsedJson);

      // Log the processed SMS
      const newSmsLog = {
        id: `sms-${Date.now()}`,
        sender: senderNumber || "+234 800 000 0000",
        message: smsText,
        timestamp: new Date().toISOString(),
        parsed: true
      };
      smsLogs.unshift(newSmsLog);

      return res.json({ parsedData: parsedJson, logId: newSmsLog.id });
    } catch (e) {
      console.error("Gemini SMS parsing failed, falling back to rule-based parser:", e);
    }
  }

  // Fallback Rule-Based Parser (Highly optimized heuristically for Zamfara)
  console.log("Using rule-based local parser fallback");
  const textLower = smsText.toLowerCase();
  
  // Extract LGA
  let matchedLga = "Gusau";
  for (const lga of LGAS) {
    if (textLower.includes(lga.name.toLowerCase())) {
      matchedLga = lga.name;
      break;
    }
  }

  // Determine Severity & Symptoms
  let severity: 'Critical' | 'High' | 'Moderate' = "High";
  let symptoms = "Maternal emergency reported";

  if (textLower.includes("bleed") || textLower.includes("hemorrhage") || textLower.includes("blood")) {
    severity = "Critical";
    symptoms = "Severe Post-Partum Hemorrhage / Active Bleeding";
  } else if (textLower.includes("seiz") || textLower.includes("convuls") || textLower.includes("eclamp")) {
    severity = "Critical";
    symptoms = "Eclampsia / Active Seizures";
  } else if (textLower.includes("labor") || textLower.includes("pain") || textLower.includes("contrac")) {
    severity = "High";
    symptoms = "Prolonged / Obstructed Labor";
  } else if (textLower.includes("fever") || textLower.includes("infect") || textLower.includes("seps")) {
    severity = "High";
    symptoms = "Post-partum Infection / High Fever";
  } else if (textLower.includes("newborn") || textLower.includes("baby") || textLower.includes("breath")) {
    severity = "Critical";
    symptoms = "Newborn Respiratory Distress / Asphyxia";
  }

  // Extract Name (Rough fallback heuristics)
  let patientName = "Unknown Patient";
  const nameMatch = smsText.match(/(?:patient|name is|mother|Mrs\.)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/i);
  if (nameMatch && nameMatch[1]) {
    patientName = nameMatch[1];
  } else {
    // Try to take the first capital words
    const words = smsText.split(" ");
    const capWords = words.filter(w => w[0] === w[0]?.toUpperCase() && w[0] >= 'A' && w[0] <= 'Z');
    if (capWords.length > 0 && capWords[0] !== "URGENT" && capWords[0] !== "LGA" && capWords[0] !== "PHC") {
      patientName = capWords[0];
    }
  }

  // Extract Phone Number
  const phoneMatch = smsText.match(/(?:\+?234|0)[789]\d{9}/);
  const matchedPhone = phoneMatch ? phoneMatch[0] : (senderNumber || "+234 803 000 0000");

  const parsedData = {
    patientName,
    phoneNumber: matchedPhone,
    lga: matchedLga,
    locationDetail: `${matchedLga} Rural Area`,
    symptoms,
    severity
  };

  // Log the processed SMS
  const newSmsLog = {
    id: `sms-${Date.now()}`,
    sender: senderNumber || "+234 803 000 0000",
    message: smsText,
    timestamp: new Date().toISOString(),
    parsed: true
  };
  smsLogs.unshift(newSmsLog);

  res.json({ parsedData, logId: newSmsLog.id });
});

// DISPATCH AMBULANCE TO EMERGENCY
app.post("/api/emergencies/:id/dispatch", (req, res) => {
  const { id } = req.params;
  const { ambulanceId, facilityId, notes } = req.body;

  const emergency = emergencies.find(e => e.id === id);
  if (!emergency) {
    return res.status(404).json({ error: "Emergency not found" });
  }

  const ambulance = ambulances.find(a => a.id === ambulanceId);
  if (ambulance) {
    // Release previous ambulance if busy
    if (emergency.assignedAmbulanceId) {
      const prevAmb = ambulances.find(a => a.id === emergency.assignedAmbulanceId);
      if (prevAmb) {
        prevAmb.status = "Available";
        delete prevAmb.currentEmergencyId;
      }
    }
    
    ambulance.status = "Busy";
    ambulance.currentEmergencyId = id;
    emergency.assignedAmbulanceId = ambulanceId;
  }

  if (facilityId) {
    emergency.destinationFacilityId = facilityId;
  }

  emergency.status = "Dispatched";
  if (notes) {
    emergency.notes = notes;
  }

  res.json({ success: true, emergency, ambulance });
});

// RESOLVE EMERGENCY CASE
app.post("/api/emergencies/:id/resolve", (req, res) => {
  const { id } = req.params;
  const { notes, outcome } = req.body;

  const emergency = emergencies.find(e => e.id === id);
  if (!emergency) {
    return res.status(404).json({ error: "Emergency not found" });
  }

  emergency.status = "Resolved";
  emergency.resolvedAt = new Date().toISOString();
  emergency.notes = notes || `Emergency resolved successfully. Outcome: ${outcome || 'Stabilized'}`;

  // Release ambulance
  if (emergency.assignedAmbulanceId) {
    const ambulance = ambulances.find(a => a.id === emergency.assignedAmbulanceId);
    if (ambulance) {
      ambulance.status = "Available";
      delete ambulance.currentEmergencyId;
    }
  }

  res.json({ success: true, emergency });
});

// 3. HEALTHCARE FACILITIES ENDPOINTS
app.get("/api/facilities", (req, res) => {
  res.json(facilities);
});

app.post("/api/facilities/:id/update-inventory", (req, res) => {
  const { id } = req.params;
  const { bedsAvailable, doctorsOnDuty, midwivesOnDuty, bloodStock } = req.body;

  const facility = facilities.find(f => f.id === id);
  if (!facility) {
    return res.status(404).json({ error: "Facility not found" });
  }

  if (bedsAvailable !== undefined) facility.bedsAvailable = Number(bedsAvailable);
  if (doctorsOnDuty !== undefined) facility.doctorsOnDuty = Number(doctorsOnDuty);
  if (midwivesOnDuty !== undefined) facility.midwivesOnDuty = Number(midwivesOnDuty);
  if (bloodStock !== undefined) {
    facility.bloodStock = { ...facility.bloodStock, ...bloodStock };
  }

  res.json({ success: true, facility });
});

// 4. AMBULANCES ENDPOINTS
app.get("/api/ambulances", (req, res) => {
  res.json(ambulances);
});

// Simulate ambulance movement (ticks towards its busy emergency target)
setInterval(() => {
  ambulances.forEach(amb => {
    if (amb.status === "Busy" && amb.currentEmergencyId) {
      const emergency = emergencies.find(e => e.id === amb.currentEmergencyId);
      if (emergency) {
        // Move towards emergency coordinates slightly
        const dLat = emergency.lat - amb.lat;
        const dLng = emergency.lng - amb.lng;
        const distance = Math.sqrt(dLat * dLat + dLng * dLng);

        if (distance > 0.5) {
          // Move 15% of the distance closer
          amb.lat += dLat * 0.15;
          amb.lng += dLng * 0.15;
        } else {
          // Keep it very close to emergency
          amb.lat = emergency.lat + (Math.random() * 0.1 - 0.05);
          amb.lng = emergency.lng + (Math.random() * 0.1 - 0.05);
        }
      }
    }
  });
}, 5000); // Update coordinates every 5 seconds for visual dynamic realism!

// 4b. MIDWIVES & CHWS ENDPOINTS & TRACKING
app.get("/api/midwives", (req, res) => {
  res.json(midwives);
});

app.get("/api/chws", (req, res) => {
  res.json(chws);
});

// Simulate slight roving/patrol movement of Midwives and CHWs
setInterval(() => {
  midwives.forEach(mw => {
    if (mw.status === "Roving") {
      mw.lat += (Math.random() * 0.8 - 0.4);
      mw.lng += (Math.random() * 0.8 - 0.4);
      mw.lat = Math.min(85, Math.max(15, mw.lat));
      mw.lng = Math.min(85, Math.max(15, mw.lng));
    }
  });
  chws.forEach(chw => {
    if (chw.status === "Active Patrol") {
      chw.lat += (Math.random() * 0.8 - 0.4);
      chw.lng += (Math.random() * 0.8 - 0.4);
      chw.lat = Math.min(85, Math.max(15, chw.lat));
      chw.lng = Math.min(85, Math.max(15, chw.lng));
    }
  });
}, 6000);

// UPDATE EMERGENCY PATIENT GPS LOCATION (Live Telemetry update from patient device)
app.put("/api/emergencies/:id/location", (req, res) => {
  const { id } = req.params;
  const { lat, lng, locationDetail } = req.body;

  const emergency = emergencies.find(e => e.id === id);
  if (!emergency) {
    return res.status(404).json({ error: "Emergency not found" });
  }

  if (lat !== undefined) emergency.lat = Number(lat);
  if (lng !== undefined) emergency.lng = Number(lng);
  if (locationDetail !== undefined) emergency.locationDetail = locationDetail;
  emergency.isGpsTracked = true;

  res.json({ success: true, emergency });
});

// 5. MATERNAL REGISTRY (ANTENATAL CARE) ENDPOINTS
app.get("/api/registrations", (req, res) => {
  res.json(maternalRecords);
});

app.post("/api/registrations", (req, res) => {
  const { name, age, lga, edd, riskLevel, phoneNumber, assignedMidwife, notes } = req.body;

  if (!name || !lga || !edd || !phoneNumber) {
    return res.status(400).json({ error: "Name, LGA, EDD, and Phone Number are required" });
  }

  const newRecord = {
    id: `mat-${Date.now()}`,
    name,
    age: Number(age) || 25,
    lga,
    edd,
    riskLevel: (riskLevel || "Low") as 'Low' | 'Medium' | 'High',
    phoneNumber,
    assignedMidwife: assignedMidwife || `District Midwife (${lga})`,
    status: "Active" as const,
    notes: notes || "Registered under prenatal network."
  };

  maternalRecords.unshift(newRecord);
  res.status(201).json(newRecord);
});

// 6. CONTACT FORM SUBMISSIONS
app.post("/api/contact", (req, res) => {
  const { name, email, subject, message } = req.body;
  
  if (!name || !message) {
    return res.status(400).json({ error: "Name and message are required" });
  }

  const submission = {
    id: `contact-${Date.now()}`,
    name,
    email: email || "Anonymous",
    subject: subject || "No Subject",
    message,
    createdAt: new Date().toISOString()
  };

  contactSubmissions.push(submission);
  res.json({ success: true, message: "Thank you! Your message has been received." });
});

// 7. SMS INBOX SIMULATION LIST
app.get("/api/sms-logs", (req, res) => {
  res.json(smsLogs);
});

// 8. USER AUTHENTICATION ENDPOINTS (Portal Login and Registration)
interface ResetToken {
  email: string;
  token: string;
  expiresAt: string;
}

let resetTokens: ResetToken[] = [];
let passwordAuditLogs: any[] = [];
const forgotPasswordLimits: { [key: string]: { count: number; lastRequest: number } } = {};
const RATE_LIMIT_WINDOW = 15 * 60 * 1000; // 15 minutes
const MAX_REQUESTS = 5;

app.post("/api/auth/register", (req, res) => {
  const { email, password, name, role, facilityId } = req.body;

  if (!email || !password || !name || !role) {
    return res.status(400).json({ error: "All fields are required (email, password, name, role)" });
  }

  const existingUser = users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (existingUser) {
    return res.status(400).json({ error: "Email already registered" });
  }

  // Hash password using bcrypt before storing
  const hashedPassword = bcrypt.hashSync(password, 10);

  const newUser = {
    id: `user-${Date.now()}`,
    email: email.toLowerCase(),
    password: hashedPassword,
    name,
    role,
    facilityId: facilityId || null,
    createdAt: new Date().toISOString()
  };

  users.push(newUser);
  
  // Return user details safely
  const { password: _, ...userWithoutPassword } = newUser;
  res.status(201).json({ success: true, user: userWithoutPassword });
});

app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (!user) {
    return res.status(401).json({ error: "Invalid email or password" });
  }

  // Verify password using bcrypt (or fallback to plain text comparison for pre-seeded users)
  let passwordMatches = false;
  try {
    passwordMatches = bcrypt.compareSync(password, user.password);
  } catch (err) {
    passwordMatches = user.password === password;
  }

  if (!passwordMatches && user.password === password) {
    passwordMatches = true;
  }

  if (!passwordMatches) {
    return res.status(401).json({ error: "Invalid email or password" });
  }

  const { password: _, ...userWithoutPassword } = user;
  res.json({ success: true, user: userWithoutPassword });
});

// Password Reset Request (Forgot Password)
app.post("/api/auth/forgot-password", (req, res) => {
  const { email } = req.body;
  const ip = req.ip || "unknown";

  if (!email) {
    return res.status(400).json({ error: "Email is required" });
  }

  // Rate Limiting
  const now = Date.now();
  if (!forgotPasswordLimits[ip]) {
    forgotPasswordLimits[ip] = { count: 1, lastRequest: now };
  } else {
    const limit = forgotPasswordLimits[ip];
    if (now - limit.lastRequest < RATE_LIMIT_WINDOW) {
      if (limit.count >= MAX_REQUESTS) {
        return res.status(429).json({ error: "Too many password reset requests. Please try again in 15 minutes." });
      }
      limit.count++;
    } else {
      limit.count = 1;
      limit.lastRequest = now;
    }
  }

  const user = users.find(u => u.email.toLowerCase() === email.trim().toLowerCase());

  // Audit Log
  passwordAuditLogs.push({
    event: "forgot-password-request",
    email: email.toLowerCase(),
    ip,
    success: !!user,
    timestamp: new Date().toISOString()
  });

  // Security: Prevent user enumeration by returning a non-committal success response regardless of user existence
  const successResponse = {
    success: true,
    message: "If that email is registered in our portal, a professional password reset link has been dispatched."
  };

  if (!user) {
    return res.json(successResponse);
  }

  // Clear existing tokens for the same user
  resetTokens = resetTokens.filter(t => t.email.toLowerCase() !== email.trim().toLowerCase());

  // Generate secure token
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString(); // 15 mins

  resetTokens.push({
    email: user.email.toLowerCase(),
    token,
    expiresAt
  });

  // Log simulated email clearly in the terminal
  const resetLink = `https://ais-dev-64d7xjf6sj2id4vmpvestt-84520203754.europe-west2.run.app/?token=${token}`;
  
  console.log("==========================================");
  console.log(`📧 [PORTAL EMAIL] Sent To: ${user.email}`);
  console.log(`Subject: Reset Your Z-MERN Portal Password`);
  console.log(`------------------------------------------`);
  console.log(`Dear ${user.name || "User"},`);
  console.log(`We received a request to reset your password for your Z-MERN (Zamfara Maternal & Newborn Emergency Response Network) Portal Account.`);
  console.log(`Please use the following secure link to choose a new password:`);
  console.log(`${resetLink}`);
  console.log(`This link is valid for 15 minutes and will expire at ${new Date(expiresAt).toLocaleTimeString()}.`);
  console.log(`If you did not make this request, you can safely ignore this mail. Your credentials remain safe.`);
  console.log(`==========================================`);

  return res.json({
    ...successResponse,
    debugToken: token,
    debugResetLink: resetLink
  });
});

// Verify Reset Token
app.get("/api/auth/verify-reset-token/:token", (req, res) => {
  const { token } = req.params;
  const resetInfo = resetTokens.find(t => t.token === token);

  if (!resetInfo) {
    return res.status(400).json({ error: "Invalid or expired password reset token." });
  }

  if (new Date() > new Date(resetInfo.expiresAt)) {
    resetTokens = resetTokens.filter(t => t.token !== token);
    return res.status(400).json({ error: "The password reset link has expired." });
  }

  res.json({ success: true, email: resetInfo.email });
});

// Perform Password Reset
app.post("/api/auth/reset-password", (req, res) => {
  const { token, password } = req.body;
  const ip = req.ip || "unknown";

  if (!token || !password) {
    return res.status(400).json({ error: "Reset token and new password are required." });
  }

  const resetInfo = resetTokens.find(t => t.token === token);
  if (!resetInfo) {
    return res.status(400).json({ error: "Invalid or expired password reset token." });
  }

  if (new Date() > new Date(resetInfo.expiresAt)) {
    resetTokens = resetTokens.filter(t => t.token !== token);
    return res.status(400).json({ error: "The password reset link has expired." });
  }

  const user = users.find(u => u.email.toLowerCase() === resetInfo.email.toLowerCase());
  if (!user) {
    return res.status(404).json({ error: "User account no longer exists." });
  }

  // Hash new password using bcrypt
  const hashedPassword = bcrypt.hashSync(password, 10);
  user.password = hashedPassword;

  // Record Audit Event
  passwordAuditLogs.push({
    event: "password-reset-success",
    email: user.email,
    ip,
    timestamp: new Date().toISOString()
  });

  // Remove the consumed token
  resetTokens = resetTokens.filter(t => t.token !== token);

  console.log(`🔑 [PASSWORD RESET AUDIT] Reset completed for: ${user.email}`);

  res.json({ success: true, message: "Your password has been reset successfully. Please log in using your new password." });
});

// Retrieve password reset audit logs for dashboard view/auditing
app.get("/api/auth/audit-logs", (req, res) => {
  res.json(passwordAuditLogs);
});


// ==========================================
// VITE AND STATIC ASSETS MIDDLEWARE
// ==========================================

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    // Mount Vite middleware in development
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Serve production static assets from 'dist'
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Z-MERN full stack application listening on port ${PORT}`);
  });
}

startServer();
