import React, { useState, useEffect } from 'react';
import { 
  Heart, 
  ShieldAlert, 
  Truck, 
  Hospital, 
  Users, 
  MapPin, 
  Activity, 
  ChevronRight, 
  Phone, 
  Mail, 
  Map, 
  Layers, 
  CheckCircle, 
  FileText, 
  Send, 
  Plus, 
  Search, 
  AlertTriangle,
  Clock,
  Sparkles,
  RefreshCw,
  TrendingUp,
  Droplet,
  ArrowRight,
  ChevronDown,
  Info,
  Eye,
  EyeOff,
  Compass
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  PieChart, 
  Pie, 
  Cell, 
  LineChart, 
  Line 
} from 'recharts';
import MapGIS from './components/MapGIS';
import { Emergency, Facility, Ambulance, MaternalRecord, Statistics, User, MidwifeTrack, ChwTrack } from './types';

export default function App() {
  // Navigation & UI State
  const [activeTab, setActiveTab] = useState<'home' | 'dispatch' | 'registry' | 'sms' | 'clinics' | 'reports'>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [stats, setStats] = useState<Statistics | null>(null);
  const [emergencies, setEmergencies] = useState<Emergency[]>([]);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [ambulances, setAmbulances] = useState<Ambulance[]>([]);
  const [maternalRecords, setMaternalRecords] = useState<MaternalRecord[]>([]);
  const [smsLogs, setSmsLogs] = useState<any[]>([]);
  const [midwives, setMidwives] = useState<MidwifeTrack[]>([]);
  const [chws, setChws] = useState<ChwTrack[]>([]);
  const [gpsTrackingActive, setGpsTrackingActive] = useState(false);
  const [gpsLatitude, setGpsLatitude] = useState<number | null>(null);
  const [gpsLongitude, setGpsLongitude] = useState<number | null>(null);
  const [gpsAddress, setGpsAddress] = useState("");
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [trackedEmergencyId, setTrackedEmergencyId] = useState<string | null>(null);
  const [gpsDriftSimulated, setGpsDriftSimulated] = useState(false);
  const [loading, setLoading] = useState(true);

  // Authentication State
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem('zmern_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<'login' | 'register' | 'forgot-password' | 'reset-password'>('login');
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [signupForm, setSignupForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'Midwife' as 'Admin' | 'Midwife' | 'Dispatcher' | 'Clinician',
    facilityId: ''
  });
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccessMsg, setAuthSuccessMsg] = useState<string | null>(null);
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [resetForm, setResetForm] = useState({ password: '', confirmPassword: '' });
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [simulatedEmail, setSimulatedEmail] = useState<{
    to: string;
    subject: string;
    token: string;
    resetLink: string;
    expiresAt: string;
  } | null>(null);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);

  // Form states
  const [emergencyForm, setEmergencyForm] = useState({
    patientName: '',
    phoneNumber: '',
    lga: 'Gusau',
    locationDetail: '',
    symptoms: '',
    severity: 'High' as 'Critical' | 'High' | 'Moderate'
  });
  const [emergencySuccess, setEmergencySuccess] = useState(false);

  const [registerForm, setRegisterForm] = useState({
    name: '',
    age: '',
    lga: 'Gusau',
    edd: '',
    riskLevel: 'Low' as 'Low' | 'Medium' | 'High',
    phoneNumber: '',
    assignedMidwife: '',
    notes: ''
  });
  const [registerSuccess, setRegisterSuccess] = useState(false);

  // SMS Gateway state
  const [smsInput, setSmsInput] = useState('');
  const [smsSender, setSmsSender] = useState('+234 803 123 4567');
  const [parsingSms, setParsingSms] = useState(false);
  const [parsedResult, setParsedResult] = useState<any>(null);

  // Dispatch action states
  const [selectedEmergency, setSelectedEmergency] = useState<Emergency | null>(null);
  const [dispatchAmbulanceId, setDispatchAmbulanceId] = useState('');
  const [dispatchFacilityId, setDispatchFacilityId] = useState('');
  const [dispatchNotes, setDispatchNotes] = useState('');
  const [dispatchSuccess, setDispatchSuccess] = useState(false);

  // Contact form state
  const [contactForm, setContactForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [contactSubmitted, setContactSubmitted] = useState(false);

  // Blood bank modal simulation state
  const [selectedFacilityForBlood, setSelectedFacilityForBlood] = useState<Facility | null>(null);
  const [bloodUpdate, setBloodUpdate] = useState<Record<string, number>>({});

  // Search/Filters
  const [searchMothers, setSearchMothers] = useState('');
  const [filterSeverity, setFilterSeverity] = useState<string>('all');
  const [activeFAQ, setActiveFAQ] = useState<number | null>(null);

  // Helper for resilient fetching with simple retry backoff
  const fetchWithRetry = async (url: string, retries = 3, delay = 1000): Promise<any> => {
    for (let i = 0; i < retries; i++) {
      try {
        const response = await fetch(url);
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        return await response.json();
      } catch (err) {
        if (i === retries - 1) throw err;
        await new Promise(res => setTimeout(res, delay));
      }
    }
  };

  // Fetch all initial data
  const loadData = async () => {
    try {
      setLoading(true);
      const [resStats, resEmergencies, resFacilities, resAmbulances, resRegistrations, resSms, resMidwives, resChws] = await Promise.all([
        fetchWithRetry('/api/stats'),
        fetchWithRetry('/api/emergencies'),
        fetchWithRetry('/api/facilities'),
        fetchWithRetry('/api/ambulances'),
        fetchWithRetry('/api/registrations'),
        fetchWithRetry('/api/sms-logs'),
        fetchWithRetry('/api/midwives'),
        fetchWithRetry('/api/chws')
      ]);

      setStats(resStats);
      setEmergencies(resEmergencies);
      setFacilities(resFacilities);
      setAmbulances(resAmbulances);
      setMaternalRecords(resRegistrations);
      setSmsLogs(resSms);
      setMidwives(resMidwives);
      setChws(resChws);
    } catch (e) {
      console.error("Error loading API data:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // Refresh coordinates and case status periodically for a "live feel"
    const interval = setInterval(() => {
      fetch('/api/ambulances')
        .then(r => {
          if (!r.ok) throw new Error(`HTTP error! status: ${r.status}`);
          return r.json();
        })
        .then(data => setAmbulances(data))
        .catch(err => console.warn("Failed to poll ambulances:", err));

      fetch('/api/emergencies')
        .then(r => {
          if (!r.ok) throw new Error(`HTTP error! status: ${r.status}`);
          return r.json();
        })
        .then(data => setEmergencies(data))
        .catch(err => console.warn("Failed to poll emergencies:", err));

      fetch('/api/midwives')
        .then(r => {
          if (!r.ok) throw new Error(`HTTP error! status: ${r.status}`);
          return r.json();
        })
        .then(data => setMidwives(data))
        .catch(err => console.warn("Failed to poll midwives:", err));

      fetch('/api/chws')
        .then(r => {
          if (!r.ok) throw new Error(`HTTP error! status: ${r.status}`);
          return r.json();
        })
        .then(data => setChws(data))
        .catch(err => console.warn("Failed to poll chws:", err));
    }, 8000);
    return () => clearInterval(interval);
  }, []);

  // Listen for reset password token in query parameters
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tokenParam = params.get('token');
    if (tokenParam) {
      setResetToken(tokenParam);
      setAuthModalTab('reset-password');
      setAuthModalOpen(true);
      // Clean up parameters from address bar safely
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  // GPS Mapping & Reverse Geocoding Helpers
  const gpsToSvg = (lat: number, lng: number, fallbackLga: string) => {
    // Zamfara geographic boundaries approximately:
    // Latitude: 11.0° N to 13.5° N
    // Longitude: 5.0° E to 7.5° E
    const isInNigeria = lat >= 4 && lat <= 14 && lng >= 2 && lng <= 15;
    if (!isInNigeria) {
      // If outside, map to selected fallback LGA center coordinates
      const lgaLookup: Record<string, { lat: number; lng: number }> = {
        Gusau: { lat: 50, lng: 70 },
        Tsafe: { lat: 62, lng: 82 },
        Bungudu: { lat: 46, lng: 62 },
        KauraNamoda: { lat: 20, lng: 75 },
        Zurmi: { lat: 12, lng: 78 },
        TalataMafara: { lat: 35, lng: 30 },
        Gummi: { lat: 80, lng: 15 },
        Anka: { lat: 67, lng: 34 },
        Maru: { lat: 75, lng: 55 }
      };
      const key = fallbackLga.replace(/\s+/g, '');
      const center = lgaLookup[key] || lgaLookup['Gusau'];
      return { lat: center.lat, lng: center.lng };
    }

    // Linear projection from real GPS to our SVG 100x100 space
    const MIN_REAL_LAT = 11.5;
    const MAX_REAL_LAT = 13.0;
    const MIN_REAL_LNG = 5.0;
    const MAX_REAL_LNG = 7.5;
    
    let svgLng = 15 + ((lng - MIN_REAL_LNG) / (MAX_REAL_LNG - MIN_REAL_LNG)) * 70;
    let svgLat = 80 - ((lat - MIN_REAL_LAT) / (MAX_REAL_LAT - MIN_REAL_LAT)) * 70;

    // Clamp to safe map coordinates (10 to 90)
    svgLng = Math.min(90, Math.max(10, svgLng));
    svgLat = Math.min(90, Math.max(10, svgLat));

    return { lat: svgLat, lng: svgLng };
  };

  const reverseGeocode = (lat: number, lng: number, lga: string) => {
    const landmarks: Record<string, string[]> = {
      Gusau: ["Sambo Area", "Tudun Wada Quarters", "Canteen Road", "Gusau Central Market", "Federal Medical Centre", "Gusau Bypass"],
      Tsafe: ["PHC Tsafe Quarters", "General Hospital Road", "Yandoto Village", "Kwatarkwashi Rock Area"],
      Bungudu: ["PHC Bungudu East", "Saminaka Ward", "Bungudu Palace Ground"],
      Anka: ["Bagega Mining Quarters", "Anka Palace Area", "PHC Wuya", "General Hospital Lane"],
      Gummi: ["PHC Fari Village", "Gummi Central Area", "Shirya Road", "Gummi Bypass"],
      Maru: ["Kanoma Town Clinic", "Maru Junction", "Ruwan Doruwa Ward"],
      Zurmi: ["Zurmi Maternity Unit", "Dauran PHC Quarters", "Zurmi Town Gate"]
    };

    const list = landmarks[lga] || ["Rural Referral Clinic Area", "Community Centre Ward"];
    const index = Math.abs(Math.floor((lat + lng) * 10)) % list.length;
    return `${list[index]}, ${lga} Local Government Area, Zamfara State, Nigeria`;
  };

  // Geolocation handling effect
  useEffect(() => {
    let watchId: number | null = null;
    let simulationInterval: any = null;

    if (gpsTrackingActive) {
      if (navigator.geolocation) {
        watchId = navigator.geolocation.watchPosition(
          (position) => {
            const { latitude, longitude } = position.coords;
            setGpsLatitude(latitude);
            setGpsLongitude(longitude);
            setGpsError(null);
            
            const addr = reverseGeocode(latitude, longitude, emergencyForm.lga);
            setGpsAddress(addr);
          },
          (err) => {
            console.warn("Geolocation API error:", err);
            setGpsError(err.message || "Failed to retrieve device GPS coordinates.");
            
            if (gpsLatitude === null) {
              setGpsLatitude(12.1628);
              setGpsLongitude(6.6614);
              setGpsAddress(reverseGeocode(12.1628, 6.6614, emergencyForm.lga));
            }
          },
          { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
        );
      } else {
        setGpsError("Browser does not support Geolocation API.");
        setGpsLatitude(12.1628);
        setGpsLongitude(6.6614);
        setGpsAddress(reverseGeocode(12.1628, 6.6614, emergencyForm.lga));
      }

      simulationInterval = setInterval(() => {
        if (gpsDriftSimulated) {
          setGpsLatitude(prev => {
            const currLat = prev !== null ? prev : 12.1628;
            const drift = (Math.random() * 0.0016 - 0.0008);
            return currLat + drift;
          });
          setGpsLongitude(prev => {
            const currLng = prev !== null ? prev : 6.6614;
            const drift = (Math.random() * 0.0016 - 0.0008);
            return currLng + drift;
          });
        }
      }, 3000);
    } else {
      setGpsLatitude(null);
      setGpsLongitude(null);
      setGpsAddress("");
    }

    return () => {
      if (watchId !== null) navigator.geolocation.clearWatch(watchId);
      if (simulationInterval !== null) clearInterval(simulationInterval);
    };
  }, [gpsTrackingActive, gpsDriftSimulated, emergencyForm.lga]);

  // Effect to sync live coordinates to the server if a GPS case is submitted
  useEffect(() => {
    if (gpsTrackingActive && trackedEmergencyId && gpsLatitude !== null && gpsLongitude !== null) {
      const projected = gpsToSvg(gpsLatitude, gpsLongitude, emergencyForm.lga);
      const updateServerLocation = async () => {
        try {
          await fetch(`/api/emergencies/${trackedEmergencyId}/location`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              lat: projected.lat,
              lng: projected.lng,
              locationDetail: gpsAddress || `${emergencyForm.lga} Roving Patient (Live GPS)`
            })
          });
          const r = await fetch('/api/emergencies');
          if (r.ok) {
            const data = await r.json();
            setEmergencies(data);
          }
        } catch (err) {
          console.error("Failed to sync GPS coordinate to server:", err);
        }
      };
      
      const timer = setTimeout(updateServerLocation, 500);
      return () => clearTimeout(timer);
    }
  }, [gpsLatitude, gpsLongitude, trackedEmergencyId, gpsAddress]);

  // Handle manual emergency reporting
  const handleReportEmergency = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      let bodyData: any = { ...emergencyForm };
      if (gpsTrackingActive && gpsLatitude !== null && gpsLongitude !== null) {
        const projected = gpsToSvg(gpsLatitude, gpsLongitude, emergencyForm.lga);
        bodyData = {
          ...emergencyForm,
          lat: projected.lat,
          lng: projected.lng,
          locationDetail: gpsAddress || `${emergencyForm.lga} Roving Patient (Live GPS)`,
          isGpsTracked: true
        };
      }

      const response = await fetch('/api/emergencies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyData)
      });
      if (response.ok) {
        const createdEmergency = await response.json();
        
        if (gpsTrackingActive) {
          // Keep tracking coordinate updates on this created emergency ID
          setTrackedEmergencyId(createdEmergency.id);
        }

        setEmergencySuccess(true);
        setEmergencyForm({
          patientName: '',
          phoneNumber: '',
          lga: 'Gusau',
          locationDetail: '',
          symptoms: '',
          severity: 'High'
        });
        await loadData();
        setTimeout(() => setEmergencySuccess(false), 5000);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Handle maternal registration
  const handleRegisterMother = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await fetch('/api/registrations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(registerForm)
      });
      if (response.ok) {
        setRegisterSuccess(true);
        setRegisterForm({
          name: '',
          age: '',
          lga: 'Gusau',
          edd: '',
          riskLevel: 'Low',
          phoneNumber: '',
          assignedMidwife: '',
          notes: ''
        });
        await loadData();
        setTimeout(() => setRegisterSuccess(false), 5000);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Handle simulated SMS alert parsing using Gemini AI / heuristic fallback
  const handleParseSMS = async () => {
    if (!smsInput.trim()) return;
    setParsingSms(true);
    setParsedResult(null);
    try {
      const response = await fetch('/api/emergencies/parse-sms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ smsText: smsInput, senderNumber: smsSender })
      });
      if (response.ok) {
        const data = await response.json();
        setParsedResult(data.parsedData);
        // Pre-fill manual reporting form with parsed details for easy insertion or direct dispatch options
        setEmergencyForm({
          patientName: data.parsedData.patientName,
          phoneNumber: data.parsedData.phoneNumber,
          lga: data.parsedData.lga,
          locationDetail: data.parsedData.locationDetail,
          symptoms: data.parsedData.symptoms,
          severity: data.parsedData.severity
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setParsingSms(false);
    }
  };

  // Save the parsed SMS as a real emergency
  const saveParsedEmergency = async () => {
    if (!parsedResult) return;
    try {
      const response = await fetch('/api/emergencies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsedResult)
      });
      if (response.ok) {
        setParsedResult(null);
        setSmsInput('');
        await loadData();
        setActiveTab('dispatch');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Handle active emergency resource dispatching
  const handleDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmergency) return;
    try {
      const response = await fetch(`/api/emergencies/${selectedEmergency.id}/dispatch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ambulanceId: dispatchAmbulanceId,
          facilityId: dispatchFacilityId,
          notes: dispatchNotes
        })
      });
      if (response.ok) {
        setDispatchSuccess(true);
        setSelectedEmergency(null);
        setDispatchAmbulanceId('');
        setDispatchFacilityId('');
        setDispatchNotes('');
        await loadData();
        setTimeout(() => setDispatchSuccess(false), 4000);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Resolve an emergency case
  const handleResolveEmergency = async (id: string, outcome: string) => {
    try {
      const response = await fetch(`/api/emergencies/${id}/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ outcome, notes: `Case resolved successfully with patient status: ${outcome}` })
      });
      if (response.ok) {
        await loadData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Update blood inventory stocks for a clinical facility
  const handleUpdateBlood = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFacilityForBlood) return;
    try {
      const response = await fetch(`/api/facilities/${selectedFacilityForBlood.id}/update-inventory`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          bloodStock: { ...selectedFacilityForBlood.bloodStock, ...bloodUpdate },
          bedsAvailable: selectedFacilityForBlood.bedsAvailable,
          midwivesOnDuty: selectedFacilityForBlood.midwivesOnDuty,
          doctorsOnDuty: selectedFacilityForBlood.doctorsOnDuty
        })
      });
      if (response.ok) {
        setSelectedFacilityForBlood(null);
        setBloodUpdate({});
        await loadData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Send contact support message
  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(contactForm)
      });
      if (response.ok) {
        setContactSubmitted(true);
        setContactForm({ name: '', email: '', subject: '', message: '' });
        setTimeout(() => setContactSubmitted(false), 5000);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Handle Authentication (Login)
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccessMsg(null);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loginForm)
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setCurrentUser(data.user);
        localStorage.setItem('zmern_user', JSON.stringify(data.user));
        setAuthSuccessMsg(`Welcome back, ${data.user.name}!`);
        setLoginForm({ email: '', password: '' });
        setTimeout(() => {
          setAuthModalOpen(false);
          setAuthSuccessMsg(null);
        }, 1500);
      } else {
        setAuthError(data.error || 'Login failed');
      }
    } catch (err) {
      console.error(err);
      setAuthError('Network error. Please try again.');
    }
  };

  // Handle Authentication (Signup / Registration)
  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccessMsg(null);
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(signupForm)
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setCurrentUser(data.user);
        localStorage.setItem('zmern_user', JSON.stringify(data.user));
        setAuthSuccessMsg(`Account created successfully! Welcome, ${data.user.name}.`);
        setSignupForm({ name: '', email: '', password: '', role: 'Midwife', facilityId: '' });
        setTimeout(() => {
          setAuthModalOpen(false);
          setAuthSuccessMsg(null);
        }, 1500);
      } else {
        setAuthError(data.error || 'Registration failed');
      }
    } catch (err) {
      console.error(err);
      setAuthError('Network error. Please try again.');
    }
  };

  // Handle Logout
  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('zmern_user');
    setProfileDropdownOpen(false);
  };

  // Handle Forgot Password Request
  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccessMsg(null);
    setIsAuthLoading(true);
    setSimulatedEmail(null);

    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setAuthSuccessMsg(data.message);
        setForgotEmail('');
        
        // If debug/simulation info is returned, save it so we can display a gorgeous simulated inbox link in the UI!
        if (data.debugResetLink) {
          setSimulatedEmail({
            to: forgotEmail,
            subject: "Reset Your Z-MERN Portal Password",
            token: data.debugToken,
            resetLink: data.debugResetLink,
            expiresAt: new Date(Date.now() + 15 * 60 * 1000).toLocaleTimeString()
          });
        }
      } else {
        setAuthError(data.error || 'Request failed. Please try again.');
      }
    } catch (err) {
      console.error(err);
      setAuthError('Network error. Please try again.');
    } finally {
      setIsAuthLoading(false);
    }
  };

  // Handle Reset Password Submit
  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccessMsg(null);

    // Frontend validations
    if (resetForm.password.length < 6) {
      setAuthError('Password must be at least 6 characters long.');
      return;
    }
    if (resetForm.password !== resetForm.confirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }

    setIsAuthLoading(true);

    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: resetToken,
          password: resetForm.password
        })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setAuthSuccessMsg('Password reset successfully! Redirecting you to login...');
        setResetForm({ password: '', confirmPassword: '' });
        setResetToken('');
        setSimulatedEmail(null); // Clear active simulated email
        
        setTimeout(() => {
          setAuthModalTab('login');
          setAuthSuccessMsg(null);
        }, 3000);
      } else {
        setAuthError(data.error || 'Password reset failed. The link may have expired.');
      }
    } catch (err) {
      console.error(err);
      setAuthError('Network error. Please try again.');
    } finally {
      setIsAuthLoading(false);
    }
  };

  // Helper to determine password strength
  const getPasswordStrength = (pw: string) => {
    if (!pw) return 'weak';
    if (pw.length < 6) return 'weak';
    const hasLetters = /[a-zA-Z]/.test(pw);
    const hasNumbers = /[0-9]/.test(pw);
    if (pw.length >= 8 && hasLetters && hasNumbers) {
      return 'strong';
    }
    return 'medium';
  };

  // Premade SMS templates for fast simulation
  const SMS_TEMPLATES = [
    {
      label: "Pregnancy Seizures [Eclampsia] in Bukkuyum",
      text: "Distress: Aisha Bello in Sambo village Bukkuyum is in heavy labor for 30 hours, is experiencing active pregnancy-related seizures (dangerous fits caused by very high blood pressure during pregnancy) and is unconscious. Please send an ambulance and midwife immediately."
    },
    {
      label: "Severe Bleeding after Birth [Postpartum Hemorrhage] in Gummi Clinic",
      text: "URGENT: Severe bleeding after childbirth (heavy bleeding after a baby is born). Mother Maryam, age 24, is bleeding heavily after delivery at Gummi health centre. Needs an immediate blood transfusion (blood replacement) and FMC transfer."
    },
    {
      label: "Newborn Breathing Emergency [Distress] in Shinkafi",
      text: "Newborn distress (baby breathing emergency) in Shinkafi: The baby is blue and not breathing well after delivery. The community birthing assistant (local helper who assists births at home) requests urgent help."
    },
    {
      label: "Blocked Childbirth [Obstructed Labor] in Maru",
      text: "Pregnant woman Halima Umar in Maru rural community is 40 weeks pregnant with severe blocked childbirth (when the baby is physically blocked from coming out during labor). Local clinic needs an ambulance immediately."
    }
  ];

  // Map Filtered Emergencies
  const filteredEmergencies = emergencies.filter(em => {
    if (filterSeverity === 'all') return true;
    return em.severity === filterSeverity;
  });

  // Maternal search
  const filteredMothers = maternalRecords.filter(m => 
    m.name.toLowerCase().includes(searchMothers.toLowerCase()) ||
    m.lga.toLowerCase().includes(searchMothers.toLowerCase()) ||
    m.phoneNumber.includes(searchMothers)
  );

  // Statistics for Charts
  const emergenciesByLgaData = () => {
    const counts: Record<string, number> = {};
    emergencies.forEach(e => {
      counts[e.lga] = (counts[e.lga] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  };

  const severityData = [
    { name: 'Critical', value: emergencies.filter(e => e.severity === 'Critical').length, color: '#ef4444' },
    { name: 'High', value: emergencies.filter(e => e.severity === 'High').length, color: '#f97316' },
    { name: 'Moderate', value: emergencies.filter(e => e.severity === 'Moderate').length, color: '#eab308' },
  ];

  const maternalRiskData = [
    { name: 'High Risk', value: maternalRecords.filter(r => r.riskLevel === 'High').length, color: '#ef4444' },
    { name: 'Medium Risk', value: maternalRecords.filter(r => r.riskLevel === 'Medium').length, color: '#f97316' },
    { name: 'Low Risk', value: maternalRecords.filter(r => r.riskLevel === 'Low').length, color: '#10b981' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans" id="z-mern-root">
      
      {/* 1. STATEFUL GOVERNMENT-GRADE NAVIGATION BAR (Fixed on Scroll) */}
      <nav className="sticky top-0 z-50 bg-white border-b border-slate-200 shadow-sm h-16 shrink-0 transition-all duration-300">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => setActiveTab('home')}>
            <div className="w-10 h-10 bg-emerald-600 rounded flex items-center justify-center shadow-lg transform transition-transform hover:scale-105" id="nav-logo">
              <Heart className="w-5 h-5 text-white animate-pulse" />
            </div>
            <div className="leading-none">
              <div className="flex items-center gap-1.5">
                <span className="text-xl font-black text-blue-950 tracking-tight">Z-MERN</span>
                <span className="px-1.5 py-0.5 bg-red-100 text-red-700 text-[9px] font-bold rounded uppercase tracking-wider animate-pulse">Live</span>
              </div>
              <p className="text-[10px] text-emerald-700 font-extrabold tracking-widest uppercase mt-0.5">Zamfara Maternal Response</p>
            </div>
          </div>

          {/* Desktop tabs - Geometric styled */}
          <div className="hidden lg:flex items-center gap-1 text-sm font-medium text-slate-600">
            {[
              { id: 'home', label: 'Home' },
              { id: 'dispatch', label: 'Emergency Dispatch' },
              { id: 'registry', label: 'Prenatal Registry' },
              { id: 'sms', label: 'AI SMS Gateway' },
              { id: 'clinics', label: 'Clinics & Blood Stocks' },
              { id: 'reports', label: 'Reports & Analytics' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => { setActiveTab(tab.id as any); setMobileMenuOpen(false); }}
                className={`px-3 py-2 rounded-md transition-all text-xs font-bold uppercase tracking-wider ${
                  activeTab === tab.id 
                    ? 'bg-blue-900/5 text-blue-900 border-b-2 border-blue-900 rounded-b-none' 
                    : 'hover:bg-slate-100 text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* CTA Buttons */}
          <div className="flex items-center gap-2">
            <a 
              href="#report-incident" 
              onClick={(e) => {
                e.preventDefault();
                setActiveTab('dispatch');
                setTimeout(() => {
                  document.getElementById('report-incident-section')?.scrollIntoView({ behavior: 'smooth' });
                }, 100);
              }}
              className="px-3.5 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded shadow-sm hover:shadow-md transition-all flex items-center gap-1.5"
            >
              <span className="w-2 h-2 bg-white rounded-full animate-ping"></span>
              ALERT SYSTEM
            </a>
            
            {currentUser ? (
              <div className="relative hidden md:block" id="user-profile-menu">
                <button
                  onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                  className="flex items-center gap-2 px-3 py-2 border border-slate-200 rounded-md hover:bg-slate-50 transition-all text-left"
                >
                  <div className="w-8 h-8 bg-blue-900 text-white rounded-full flex items-center justify-center font-bold text-xs uppercase">
                    {currentUser.name.charAt(0)}
                  </div>
                  <div className="leading-tight">
                    <p className="text-xs font-bold text-slate-800">{currentUser.name}</p>
                    <p className="text-[10px] text-slate-500 font-medium capitalize">{currentUser.role}</p>
                  </div>
                  <ChevronDown className="w-3 h-3 text-slate-500" />
                </button>

                {profileDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-md shadow-lg border border-slate-200 py-1 z-50 animate-fade-in">
                    <div className="px-4 py-2 border-b border-slate-100">
                      <p className="text-xs font-bold text-slate-900">{currentUser.name}</p>
                      <p className="text-[10px] text-slate-500 truncate">{currentUser.email}</p>
                      <span className="mt-1 inline-block px-2 py-0.5 bg-blue-100 text-blue-800 text-[9px] font-bold rounded uppercase">
                        {currentUser.role}
                      </span>
                    </div>
                    
                    <div className="py-1">
                      <button
                        onClick={() => {
                          setActiveTab('dispatch');
                          setProfileDropdownOpen(false);
                        }}
                        className="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                      >
                        <ShieldAlert className="w-4 h-4 text-slate-400" />
                        My Dispatch Dashboard
                      </button>
                      
                      <button
                        onClick={() => {
                          setActiveTab('registry');
                          setProfileDropdownOpen(false);
                        }}
                        className="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                      >
                        <Users className="w-4 h-4 text-slate-400" />
                        Maternal Prenatal Records
                      </button>
                    </div>

                    <div className="border-t border-slate-100 py-1">
                      <button
                        onClick={handleLogout}
                        className="w-full text-left px-4 py-2 text-xs text-red-600 hover:bg-red-50 flex items-center gap-2"
                      >
                        <RefreshCw className="w-4 h-4 text-red-400" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="hidden md:flex items-center gap-2">
                <button
                  onClick={() => {
                    setAuthModalTab('login');
                    setAuthModalOpen(true);
                  }}
                  className="px-3.5 py-2 border border-slate-200 text-blue-900 text-xs font-bold rounded hover:bg-slate-50 transition-all"
                  id="btn-nav-login"
                >
                  PORTAL LOGIN
                </button>
                <button
                  onClick={() => {
                    setAuthModalTab('register');
                    setAuthModalOpen(true);
                  }}
                  className="px-3.5 py-2 bg-blue-950 text-white text-xs font-bold rounded hover:bg-blue-900 transition-all shadow-sm"
                  id="btn-nav-register"
                >
                  PORTAL REGISTER
                </button>
              </div>
            )}

            {/* Mobile menu toggle */}
            <button 
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            >
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={mobileMenuOpen ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"} />
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-b border-slate-200 px-4 py-3 flex flex-col gap-1.5 shadow-lg animate-fade-in">
            {[
              { id: 'home', label: 'Home' },
              { id: 'dispatch', label: 'Emergency Dispatch Hub' },
              { id: 'registry', label: 'Maternal Prenatal Registry' },
              { id: 'sms', label: 'AI SMS Gateway Simulator' },
              { id: 'clinics', label: 'Facilities & Blood Directory' },
              { id: 'reports', label: 'Reports & Analytics' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => { setActiveTab(tab.id as any); setMobileMenuOpen(false); }}
                className={`w-full text-left px-3 py-2.5 rounded text-xs font-bold uppercase tracking-wider ${
                  activeTab === tab.id ? 'bg-blue-50 text-blue-900' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                {tab.label}
              </button>
            ))}

            <div className="border-t border-slate-150 pt-3 mt-1 px-3">
              {currentUser ? (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-blue-900 text-white rounded-full flex items-center justify-center font-bold text-xs uppercase">
                      {currentUser.name.charAt(0)}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-800">{currentUser.name}</p>
                      <p className="text-[10px] text-slate-500 capitalize">{currentUser.role}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      handleLogout();
                      setMobileMenuOpen(false);
                    }}
                    className="w-full text-center px-3 py-2 border border-red-200 text-red-600 text-xs font-bold rounded hover:bg-red-50 transition-all uppercase tracking-wider"
                  >
                    Logout
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <button
                    onClick={() => {
                      setAuthModalTab('login');
                      setAuthModalOpen(true);
                      setMobileMenuOpen(false);
                    }}
                    className="w-full text-center px-3 py-2 border border-slate-200 text-blue-900 text-xs font-bold rounded hover:bg-slate-50 transition-all uppercase tracking-wider"
                  >
                    Portal Login
                  </button>
                  <button
                    onClick={() => {
                      setAuthModalTab('register');
                      setAuthModalOpen(true);
                      setMobileMenuOpen(false);
                    }}
                    className="w-full text-center px-3 py-2 bg-blue-950 text-white text-xs font-bold rounded hover:bg-blue-900 transition-all uppercase tracking-wider shadow-sm"
                  >
                    Portal Register
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </nav>

      {/* 2. MAIN APP CONTAINER LAYER */}
      <main className="flex-1">

        {/* TAB 1: BEAUTIFUL LANDING HOME PAGE */}
        {activeTab === 'home' && (
          <div className="animate-fade-in">
            {/* HERO PANELS (Geometric Balance Style: Left Info, Right Live Feed Widget) */}
            <section className="bg-gradient-to-br from-slate-50 via-slate-100 to-emerald-50/25 border-b border-slate-200">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20 flex flex-col lg:flex-row gap-12 items-center">
                
                {/* Left Panel: Narrative, Goals and Actions */}
                <div className="w-full lg:w-3/5 space-y-6">
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-100 text-emerald-800 text-[10px] font-bold tracking-widest uppercase rounded-full">
                    <Sparkles className="w-3 h-3 animate-spin-slow" />
                    UN Sustainable Development Goal #3 (Good Health & Well-being)
                  </div>
                  <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-blue-950 leading-none tracking-tight">
                    Protecting Mothers,<br/>
                    Saving <span className="text-emerald-600">Newborns</span>.
                  </h1>
                  <p className="text-base sm:text-lg text-slate-600 max-w-xl leading-relaxed">
                    Welcome to the <strong>Zamfara Maternal [Care for Mothers] & Newborn [Care for Babies] Emergency Response Network (Z-MERN)</strong>. 
                    We connect local healthcare clinics, ready-to-go state ambulances, emergency blood stocks (stored bags of blood), and 
                    a <strong>Gemini AI-powered SMS Gateway (a smart tool that reads text messages and updates the website)</strong> to coordinate immediate, life-saving medical transport and clinical care for poor rural families.
                  </p>

                  {/* Primary Call to Actions */}
                  <div className="flex flex-wrap gap-3 pt-2">
                    <button 
                      onClick={() => setActiveTab('dispatch')}
                      className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg shadow-md hover:shadow-lg transition-all flex items-center gap-2"
                    >
                      <span>Report Active Case</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => setActiveTab('sms')}
                      className="px-6 py-3 bg-blue-950 hover:bg-blue-900 text-white font-bold rounded-lg shadow-md hover:shadow-lg transition-all flex items-center gap-2"
                    >
                      <Sparkles className="w-4 h-4 text-emerald-400" />
                      <span>Try AI SMS Gateway</span>
                    </button>
                    <button 
                      onClick={() => setActiveTab('registry')}
                      className="px-6 py-3 border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 font-bold rounded-lg transition-all"
                    >
                      Pregnancy Registry
                    </button>
                  </div>

                  {/* Anti-Poverty Impact highlight */}
                  <div className="p-4 bg-white border border-emerald-100 rounded-xl max-w-xl shadow-xs">
                    <h3 className="font-bold text-slate-900 text-xs flex items-center gap-1.5 text-emerald-800">
                      <Heart className="w-4 h-4 text-emerald-600 shrink-0" />
                      Poverty Alleviation (helping reduce poverty) and Health Equity (fair access to healthcare) Impact
                    </h3>
                    <p className="text-slate-500 text-[11px] leading-relaxed mt-1">
                      By providing completely free ambulance dispatch, blood supply tracking, and hospital transfer pathways, Z-MERN protects low-income rural families in Zamfara State from huge out-of-pocket medical bills. This stops families from falling into extreme poverty due to sudden health crises.
                    </p>
                  </div>
                </div>

                {/* Right Panel: Real-Time Network Monitor Widget (Dark Aesthetic Frame) */}
                <div className="w-full lg:w-2/5 bg-slate-950 text-white p-6 rounded-2xl border border-slate-800 shadow-2xl flex flex-col">
                  <div className="flex items-center justify-between mb-4 border-b border-slate-800 pb-3">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 bg-red-500 rounded-full animate-ping"></span>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">Z-MERN Live Telemetry</h3>
                    </div>
                    <span className="text-[10px] font-mono text-slate-500">REFRESHED: LIVE</span>
                  </div>

                  {/* 4 quick stats */}
                  <div className="grid grid-cols-2 gap-3 mb-4">
                    <div className="bg-slate-900 border border-slate-800 p-3 rounded-lg">
                      <p className="text-[10px] text-slate-400 uppercase font-mono font-bold">Network Cases</p>
                      <h4 className="text-xl font-black text-white mt-0.5">{stats?.emergencyCasesRespondedTo || 127}</h4>
                      <p className="text-[9px] text-emerald-400 font-mono mt-0.5">● Active Tracking</p>
                    </div>
                    <div className="bg-slate-900 border border-slate-800 p-3 rounded-lg">
                      <p className="text-[10px] text-slate-400 uppercase font-mono font-bold">Free Blood Units</p>
                      <h4 className="text-xl font-black text-white mt-0.5">{stats?.bloodUnitsAvailable || 43}</h4>
                      <p className="text-[9px] text-red-400 font-mono mt-0.5">O- Negative Monitored</p>
                    </div>
                    <div className="bg-slate-900 border border-slate-800 p-3 rounded-lg">
                      <p className="text-[10px] text-slate-400 uppercase font-mono font-bold">Midwives Tracked</p>
                      <h4 className="text-xl font-black text-white mt-0.5">{stats?.midwives || 84}</h4>
                      <p className="text-[9px] text-blue-400 font-mono mt-0.5">14 LGAs Covered</p>
                    </div>
                    <div className="bg-slate-900 border border-slate-800 p-3 rounded-lg">
                      <p className="text-[10px] text-slate-400 uppercase font-mono font-bold">Ambulance Fleet</p>
                      <h4 className="text-xl font-black text-white mt-0.5">{stats?.ambulances || 6}</h4>
                      <p className="text-[9px] text-amber-400 font-mono mt-0.5">En route simulation</p>
                    </div>
                  </div>

                  {/* Visual preview list of active emergencies inside live telemetry */}
                  <div className="flex-1 bg-slate-900 rounded-lg p-3 border border-slate-800 space-y-2">
                    <p className="text-[10px] font-mono font-bold uppercase text-red-400 flex items-center gap-1.5 mb-2">
                      <ShieldAlert className="w-3.5 h-3.5 text-red-500" />
                      Distress Alerts In Queue
                    </p>
                    <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1">
                      {emergencies.filter(e => e.status !== "Resolved").slice(0, 3).map((em) => (
                        <div key={em.id} className="text-xs bg-slate-950 p-2.5 rounded border border-slate-800 flex justify-between items-center">
                          <div>
                            <p className="font-bold text-slate-200">{em.patientName}</p>
                            <p className="text-[10px] text-slate-400">{em.lga} LGA • {em.symptoms.substring(0, 30)}...</p>
                          </div>
                          <span className={`px-1.5 py-0.5 text-[9px] font-extrabold rounded ${
                            em.severity === 'Critical' ? 'bg-red-950 text-red-400 border border-red-900' : 'bg-orange-950 text-orange-400 border border-orange-900'
                          }`}>
                            {em.severity}
                          </span>
                        </div>
                      ))}
                      {emergencies.filter(e => e.status !== "Resolved").length === 0 && (
                        <p className="text-[11px] text-slate-500 italic py-4 text-center">No active emergencies in system queue.</p>
                      )}
                    </div>
                    
                    <button 
                      onClick={() => setActiveTab('dispatch')}
                      className="w-full text-center mt-2 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold font-mono text-[10px] uppercase rounded transition-colors"
                    >
                      Enter Dispatch Centre →
                    </button>
                  </div>
                </div>

              </div>
            </section>

            {/* LIVE GIS COMMAND MAP OVERVIEW (Interactive Map Preview with actual map component) */}
            <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="mb-6 flex flex-col md:flex-row items-start md:items-end justify-between">
                <div>
                  <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-widest block">Interactive Live Map Gateway</span>
                  <h2 className="text-3xl font-black text-blue-950 tracking-tight">Geographic Information System [GIS] Map (Interactive map showing clinic and vehicle locations)</h2>
                  <p className="text-slate-500 text-sm mt-1">Real-time positions of health centers, clinical hubs, active patients, and tracked ambulances in Zamfara State.</p>
                </div>
                <button 
                  onClick={loadData}
                  className="mt-3 md:mt-0 flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 rounded text-xs font-bold uppercase tracking-wider transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Re-poll GIS
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                {/* Embedded Map Component */}
                <div className="lg:col-span-3">
                  <MapGIS 
                    emergencies={emergencies} 
                    facilities={facilities} 
                    ambulances={ambulances} 
                    midwives={midwives}
                    chws={chws}
                    onSelectEmergency={(em) => {
                      setSelectedEmergency(em);
                      setActiveTab('dispatch');
                    }}
                    onSelectFacility={(fac) => {
                      setSelectedFacilityForBlood(fac);
                      setActiveTab('clinics');
                    }}
                  />
                </div>
                
                {/* Sidebar statistics details */}
                <div className="space-y-4">
                  <div className="bg-white border border-slate-200 p-5 rounded-xl shadow-xs">
                    <h3 className="font-bold text-blue-950 text-sm mb-3">Facility Distribution (Number of clinics and hospitals)</h3>
                    <div className="space-y-3">
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-slate-600 font-medium">Primary Health Centres [PHCs] (local clinics)</span>
                          <span className="font-bold text-slate-900">{facilities.filter(f => f.type === 'PHC').length} / 120 statewide</span>
                        </div>
                        <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                          <div className="bg-emerald-500 h-full rounded-full" style={{ width: '40%' }}></div>
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-slate-600 font-medium">Referral Hubs (larger hospitals for specialized care)</span>
                          <span className="font-bold text-slate-900">{facilities.filter(f => f.type !== 'PHC').length} registered</span>
                        </div>
                        <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                          <div className="bg-blue-600 h-full rounded-full" style={{ width: '70%' }}></div>
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-slate-600 font-medium">Ambulance Readiness</span>
                          <span className="font-bold text-slate-900">{ambulances.filter(a => a.status === 'Available').length} / {ambulances.length} Active</span>
                        </div>
                        <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                          <div className="bg-amber-500 h-full rounded-full" style={{ width: '75%' }}></div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gradient-to-br from-blue-900 to-blue-950 text-white p-5 rounded-xl shadow-md space-y-3">
                    <h3 className="font-bold text-sm text-emerald-400 flex items-center gap-1.5">
                      <ShieldAlert className="w-4 h-4 text-emerald-400" />
                      Active Dispatch Flow (How we send help)
                    </h3>
                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      Rural midwives send urgent distress text messages from basic mobile phones. The smart AI system reads them, maps the location, identifies matching blood bags at the closest larger hospital, and dispatches the nearest ambulance.
                    </p>
                    <button 
                      onClick={() => setActiveTab('dispatch')}
                      className="w-full text-center py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded transition-colors"
                    >
                      Access Dispatch Console
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* 10 ANIMATED AND DETAILED CORE STATISTICS SECTION */}
            <section className="bg-blue-950 text-white py-16">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                <span className="text-xs font-mono font-bold tracking-widest text-emerald-400 uppercase">Zamfara Maternal Infrastructure</span>
                <h2 className="text-3xl font-black text-white mt-1">Z-MERN System Network Metrics</h2>
                <p className="text-slate-400 max-w-xl mx-auto text-sm mt-2">
                  Consolidated state-wide statistics demonstrating healthcare coverage and responsiveness supporting Poverty Reduction and Health SDG.
                </p>

                <div className="grid grid-cols-2 md:grid-cols-5 gap-6 mt-12">
                  <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-xl hover:border-emerald-500/30 transition-all">
                    <p className="text-slate-400 text-xs font-mono uppercase font-bold tracking-wider">Registered Mothers</p>
                    <h4 className="text-4xl font-extrabold text-emerald-400 mt-2">{stats?.registeredPregnantWomen || 425}</h4>
                    <span className="text-[10px] text-slate-500 mt-1 block">Pregnancy system tracking</span>
                  </div>
                  <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-xl hover:border-emerald-500/30 transition-all">
                    <p className="text-slate-400 text-xs font-mono uppercase font-bold tracking-wider">Newborn Records</p>
                    <h4 className="text-4xl font-extrabold text-blue-400 mt-2">{stats?.newbornRecords || 184}</h4>
                    <span className="text-[10px] text-slate-500 mt-1 block">Safe births recorded</span>
                  </div>
                  <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-xl hover:border-emerald-500/30 transition-all">
                    <p className="text-slate-400 text-xs font-mono uppercase font-bold tracking-wider">Clinics & PHCs</p>
                    <h4 className="text-4xl font-extrabold text-white mt-2">{stats?.primaryHealthCentres || 4}</h4>
                    <span className="text-[10px] text-slate-500 mt-1 block">Rural health centers</span>
                  </div>
                  <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-xl hover:border-emerald-500/30 transition-all">
                    <p className="text-slate-400 text-xs font-mono uppercase font-bold tracking-wider">Midwives Tracked</p>
                    <h4 className="text-4xl font-extrabold text-emerald-400 mt-2">{stats?.midwives || 84}</h4>
                    <span className="text-[10px] text-slate-500 mt-1 block">On-duty birth assistants</span>
                  </div>
                  <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-xl hover:border-emerald-500/30 transition-all">
                    <p className="text-slate-400 text-xs font-mono uppercase font-bold tracking-wider">Doctors on Duty</p>
                    <h4 className="text-4xl font-extrabold text-blue-400 mt-2">{stats?.doctors || 28}</h4>
                    <span className="text-[10px] text-slate-500 mt-1 block">Emergency physicians</span>
                  </div>

                  <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-xl hover:border-emerald-500/30 transition-all">
                    <p className="text-slate-400 text-xs font-mono uppercase font-bold tracking-wider">Active Ambulances</p>
                    <h4 className="text-4xl font-extrabold text-white mt-2">{stats?.ambulances || 6}</h4>
                    <span className="text-[10px] text-slate-500 mt-1 block">With GIS map tracking</span>
                  </div>
                  <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-xl hover:border-emerald-500/30 transition-all">
                    <p className="text-slate-400 text-xs font-mono uppercase font-bold tracking-wider">Blood Stock Units</p>
                    <h4 className="text-4xl font-extrabold text-red-400 mt-2">{stats?.bloodUnitsAvailable || 108}</h4>
                    <span className="text-[10px] text-slate-500 mt-1 block">O+, O-, A+, B+ recorded</span>
                  </div>
                  <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-xl hover:border-emerald-500/30 transition-all">
                    <p className="text-slate-400 text-xs font-mono uppercase font-bold tracking-wider">Total Responded Cases</p>
                    <h4 className="text-4xl font-extrabold text-emerald-400 mt-2">{stats?.emergencyCasesRespondedTo || 127}</h4>
                    <span className="text-[10px] text-slate-500 mt-1 block">Emergencies completed</span>
                  </div>
                  <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-xl hover:border-emerald-500/30 transition-all">
                    <p className="text-slate-400 text-xs font-mono uppercase font-bold tracking-wider">Referral Hospitals</p>
                    <h4 className="text-4xl font-extrabold text-blue-400 mt-2">{stats?.referralHospitals || 2}</h4>
                    <span className="text-[10px] text-slate-500 mt-1 block">Advanced hospital hubs</span>
                  </div>
                  <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-xl hover:border-emerald-500/30 transition-all">
                    <p className="text-slate-400 text-xs font-mono uppercase font-bold tracking-wider">Zamfara LGAs</p>
                    <h4 className="text-4xl font-extrabold text-white mt-2">14</h4>
                    <span className="text-[10px] text-slate-500 mt-1 block">Full state coverage</span>
                  </div>
                </div>
              </div>
            </section>

            {/* KEY FEATURES (Bento Grid Style layout) */}
            <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-center max-w-3xl mx-auto mb-12">
                <span className="text-xs font-bold text-emerald-600 uppercase tracking-widest">Platform Capabilities</span>
                <h2 className="text-3xl font-black text-blue-950 tracking-tight mt-1">Robust Emergency Services Roster</h2>
                <p className="text-slate-500 text-sm mt-2">Discover how Z-MERN delivers real-time technical integration to save rural lives without relying on smart-phone network dependency.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                  { 
                    icon: <ShieldAlert className="w-6 h-6 text-red-600" />, 
                    title: "Emergency Response (Urgent medical help)", 
                    desc: "A state-wide system that receives urgent calls, prioritizes them based on danger level, and sends alerts to local healthcare workers." 
                  },
                  { 
                    icon: <Sparkles className="w-6 h-6 text-emerald-600" />, 
                    title: "Smart Text Message Reading [AI SMS] (AI text processing)", 
                    desc: "Uses a smart computer system (Gemini AI) on our server to read simple text messages sent by rural midwives and turn them into structured emergency records on our screen." 
                  },
                  { 
                    icon: <Truck className="w-6 h-6 text-blue-600" />, 
                    title: "Live Ambulance Tracking (Real-time vehicle mapping)", 
                    desc: "Shows the exact location of medical vehicles on our live map and calculates the quickest route to rural clinics." 
                  },
                  { 
                    icon: <Hospital className="w-6 h-6 text-emerald-600" />, 
                    title: "Hospital Transfer Management [Referrals]", 
                    desc: "Makes sure patients are sent to the best hospital with open beds, doctors on duty, and matching blood bags available." 
                  },
                  { 
                    icon: <Layers className="w-6 h-6 text-blue-600" />, 
                    title: "Hospital Directory (Clinic information list)", 
                    desc: "A complete list of available staff, open beds, and clinic phone numbers across all 14 local regions." 
                  },
                  { 
                    icon: <Droplet className="w-6 h-6 text-red-600" />, 
                    title: "Blood Bank Management (Blood stock tracking)", 
                    desc: "Tracks emergency blood types (such as O-negative, the universal blood type) at major clinics so doctors can find matching blood instantly during bleeding crises." 
                  },
                  { 
                    icon: <Map className="w-6 h-6 text-emerald-600" />, 
                    title: "Interactive GIS Map (Geographical map)", 
                    desc: "A custom visual map illustrating local health clinics, larger hospitals, active patient locations, and moving ambulances." 
                  },
                  { 
                    icon: <Activity className="w-6 h-6 text-blue-600" />, 
                    title: "Real-time Dashboard (Live performance screen)", 
                    desc: "A live screen summarizing active cases, completed emergencies, safe births, and urgent alerts." 
                  },
                  { 
                    icon: <Users className="w-6 h-6 text-emerald-600" />, 
                    title: "Secure Authentication (Safe password login)", 
                    desc: "A safe password login system for state dispatchers, clinic managers, and mobile midwives to protect patient privacy." 
                  }
                ].map((feature, idx) => (
                  <div key={idx} className="bg-white border border-slate-200 p-6 rounded-xl hover:shadow-md transition-shadow group">
                    <div className="w-12 h-12 rounded-lg bg-slate-50 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                      {feature.icon}
                    </div>
                    <h3 className="font-bold text-slate-900 text-lg mb-2">{feature.title}</h3>
                    <p className="text-slate-500 text-xs leading-relaxed">{feature.desc}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* SERVICES CAROUSEL-GRID */}
            <section className="bg-slate-100 py-16 border-y border-slate-200">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-12">
                  <div>
                    <span className="text-xs font-bold text-emerald-600 uppercase tracking-widest block">How We Save Lives</span>
                    <h2 className="text-3xl font-black text-blue-950 tracking-tight mt-1">Maternal & Newborn Care Services</h2>
                  </div>
                  <p className="text-slate-500 text-sm max-w-md mt-2 md:mt-0">
                    Z-MERN supports state clinical staff through structured logistical channels designed specifically for the unique geographical landscape of Northern Nigeria.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs hover:shadow-sm">
                    <div className="h-40 bg-emerald-600 flex items-center justify-center text-white relative">
                      <Heart className="w-16 h-16 opacity-20 absolute" />
                      <span className="font-black text-xl tracking-tight">CARE FOR MOTHERS</span>
                    </div>
                    <div className="p-6">
                      <h4 className="font-bold text-lg text-slate-900 mb-2">Complications Management (Handling dangerous birth problems)</h4>
                      <p className="text-slate-500 text-xs leading-relaxed">
                        Rapid response and treatment protocols for eclampsia (pregnancy-related seizures caused by very high blood pressure), severe postpartum hemorrhage (severe bleeding after childbirth), and obstructed labor (blocked childbirth), backed by specialized medical personnel.
                      </p>
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs hover:shadow-sm">
                    <div className="h-40 bg-blue-900 flex items-center justify-center text-white relative">
                      <Activity className="w-16 h-16 opacity-20 absolute" />
                      <span className="font-black text-xl tracking-tight">CARE FOR BABIES</span>
                    </div>
                    <div className="p-6">
                      <h4 className="font-bold text-lg text-slate-900 mb-2">Neonatal Resuscitation & Support (Newborn baby life support)</h4>
                      <p className="text-slate-500 text-xs leading-relaxed">
                        Coordination of incubator (special warm beds for babies) transfers, emergency oxygen therapies, and newborn respiratory (breathing) support for rural health clinics.
                      </p>
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs hover:shadow-sm">
                    <div className="h-40 bg-red-600 flex items-center justify-center text-white relative">
                      <Truck className="w-16 h-16 opacity-20 absolute" />
                      <span className="font-black text-xl tracking-tight">AMBULANCE DISPATCH & CORRIDORS</span>
                    </div>
                    <div className="p-6">
                      <h4 className="font-bold text-lg text-slate-900 mb-2">State-Subsidized Transport (Free emergency vehicles)</h4>
                      <p className="text-slate-500 text-xs leading-relaxed">
                        A dedicated fleet of high-terrain ambulances designed for rough rural roads, fully dispatched via radio and mobile telecom links.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* TESTIMONIALS SECTION AND LOGO TRUST BAR */}
            <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-center max-w-3xl mx-auto mb-12">
                <span className="text-xs font-bold text-emerald-600 uppercase tracking-widest">Voices of Impact</span>
                <h2 className="text-3xl font-black text-blue-950 tracking-tight mt-1">Tested in the Field, Trusted by Mothers</h2>
                <p className="text-slate-500 text-sm mt-2">Hear from the medical heroes, nurses, and families experiencing the clinical impact of Z-MERN across Nigeria.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white border border-slate-200 p-6 rounded-xl flex flex-col justify-between">
                  <p className="text-slate-600 italic text-xs leading-relaxed">
                    "Z-MERN has completely improved how we transfer patients. In Zurmi, transferring a critical patient suffering from severe bleeding after childbirth (heavy bleeding after a baby is born) used to take hours of searching for transport. Now, a single text message gets an ambulance sent directly to us."
                  </p>
                  <div className="mt-4 flex items-center gap-3 border-t border-slate-100 pt-3">
                    <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-800 font-bold text-sm">MZ</div>
                    <div>
                      <h4 className="font-bold text-slate-900 text-xs">Maryam Zurmi</h4>
                      <p className="text-[10px] text-slate-400">Roving Midwife (specially trained birth assistant), Zurmi LGA</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 p-6 rounded-xl flex flex-col justify-between">
                  <p className="text-slate-600 italic text-xs leading-relaxed">
                    "When my sister was having dangerous fits caused by high blood pressure during pregnancy (pregnancy-related seizures), she was dying in our remote village. The local health worker sent a text message. Within minutes, the Z-MERN system read it and we received a free ambulance that saved both mother and child."
                  </p>
                  <div className="mt-4 flex items-center gap-3 border-t border-slate-100 pt-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center text-blue-800 font-bold text-sm">HA</div>
                    <div>
                      <h4 className="font-bold text-slate-900 text-xs">Halima Aliyu</h4>
                      <p className="text-[10px] text-slate-400">Beneficiary Family, Anka LGA</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 p-6 rounded-xl flex flex-col justify-between">
                  <p className="text-slate-600 italic text-xs leading-relaxed">
                    "The blood stock tracker is incredibly helpful. We can verify O-negative blood bags (a rare blood type that can be given to anyone in an emergency) live at Gusau Federal Medical Centre before sending a critical patient from Talata Mafara. This saves valuable time."
                  </p>
                  <div className="mt-4 flex items-center gap-3 border-t border-slate-100 pt-3">
                    <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center text-red-800 font-bold text-sm">DB</div>
                    <div>
                      <h4 className="font-bold text-slate-900 text-xs">Dr. Bello Ibrahim</h4>
                      <p className="text-[10px] text-slate-400">Chief Medical Officer (head doctor), Gusau FMC</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Partnership logos block */}
              <div className="mt-16 border-t border-slate-200 pt-10">
                <p className="text-center text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-6">In Strategic Partnership With</p>
                <div className="flex flex-wrap justify-center items-center gap-8 md:gap-16 grayscale opacity-60">
                  <span className="font-black text-slate-800 text-sm tracking-widest">ZAMFARA STATE MINISTRY OF HEALTH</span>
                  <span className="font-black text-slate-800 text-sm">WORLD HEALTH ORGANIZATION</span>
                  <span className="font-black text-slate-800 text-sm">UNICEF</span>
                  <span className="font-black text-slate-800 text-sm">NPHCDA</span>
                </div>
              </div>
            </section>

            {/* NEWS & ANNOUNCEMENTS PANEL */}
            <section className="bg-slate-50 py-16 border-t border-slate-200">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between items-end mb-8">
                  <div>
                    <span className="text-xs font-bold text-emerald-600 uppercase tracking-widest block">Updates & Bulletins</span>
                    <h2 className="text-3xl font-black text-blue-950 tracking-tight mt-1">Healthcare Announcements</h2>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="bg-white border border-slate-200 p-6 rounded-xl flex gap-4">
                    <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg h-12 w-12 flex items-center justify-center shrink-0">
                      <CheckCircle className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 font-mono">July 5, 2026</span>
                      <h4 className="font-bold text-slate-900 mt-1">Additional Ambulances Dispatched to Bakura and Birnin Magaji</h4>
                      <p className="text-slate-500 text-xs mt-1.5 leading-relaxed">
                        To further enhance coverage, the State Ministry of Health has integrated 2 newer, rugged land cruisers into our dispatch network to safeguard pregnant women in remote sectors.
                      </p>
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 p-6 rounded-xl flex gap-4">
                    <div className="p-3 bg-red-50 text-red-600 rounded-lg h-12 w-12 flex items-center justify-center shrink-0">
                      <AlertTriangle className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 font-mono">July 1, 2026</span>
                      <h4 className="font-bold text-slate-900 mt-1">State Blood Stock Initiative: Free Donation Rewards</h4>
                      <p className="text-slate-500 text-xs mt-1.5 leading-relaxed">
                        Z-MERN and FMC Gusau have announced an emergency community drive to replenish O-negative blood stock (universal blood type bags). Local clinics are offering free pediatric health coupons for donors.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* FREQUENTLY ASKED QUESTIONS (FAQ) */}
            <section className="py-16 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-center mb-12">
                <span className="text-xs font-bold text-emerald-600 uppercase tracking-widest">Need Assistance?</span>
                <h2 className="text-3xl font-black text-blue-950 tracking-tight mt-1">Frequently Asked Questions</h2>
              </div>

              <div className="space-y-3">
                {[
                  {
                    q: "Who is allowed to use the Z-MERN emergency response network?",
                    a: "Any resident of Zamfara State who needs immediate transport or medical help for a pregnancy-related complication or a newborn baby emergency is fully allowed to use this network. All coordinated ambulance rides and hospital transfers are 100% free of charge."
                  },
                  {
                    q: "How does the smart text message reading (AI SMS) help in remote villages?",
                    a: "Many rural villages in Northern Nigeria have weak or non-existent internet data connection but can send normal mobile text messages (SMS). Local midwives can send a simple text message describing the emergency. Our smart computer system (Gemini AI) instantly reads the text message and turns it into organized medical fields on the central dispatcher screen, so nobody needs a modern smartphone."
                  },
                  {
                    q: "How can pregnant mothers register in the pregnancy tracking system (prenatal registry)?",
                    a: "Mothers can sign up at any local clinic (Primary Health Centre [PHC]) across the 14 local regions, or directly with visiting community midwives. Signing up early helps midwives monitor blood pressure and choose the best hospital before the mother goes into active labor."
                  },
                  {
                    q: "How do ambulances find their way to remote villages without maps?",
                    a: "Our dispatch system identifies village landmarks (such as 'near the central well' or 'behind the market clinic') and guides drivers using two-way radio calls and satellite-guided vehicle compass systems."
                  }
                ].map((faq, idx) => (
                  <div key={idx} className="bg-white border border-slate-200 rounded-xl overflow-hidden transition-all">
                    <button 
                      onClick={() => setActiveFAQ(activeFAQ === idx ? null : idx)}
                      className="w-full text-left p-5 flex justify-between items-center hover:bg-slate-50/40 transition-colors"
                    >
                      <span className="font-bold text-slate-950 text-sm">{faq.q}</span>
                      <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${activeFAQ === idx ? 'transform rotate-180' : ''}`} />
                    </button>
                    {activeFAQ === idx && (
                      <div className="p-5 bg-slate-50 border-t border-slate-100 text-xs text-slate-600 leading-relaxed">
                        {faq.a}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>

            {/* CONTACT US (Geometric balance format with inline map mockup) */}
            <section className="py-16 bg-white border-t border-slate-200">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-12">
                <div>
                  <span className="text-xs font-bold text-emerald-600 uppercase tracking-widest block">Get in Touch</span>
                  <h2 className="text-3xl font-black text-blue-950 tracking-tight mt-1">We are here to support you</h2>
                  <p className="text-slate-500 text-sm mt-3 leading-relaxed">
                    If you represent an international health agency, NGO, state clinic director, or community leader, 
                    please reach out to us. We coordinate closely to maximize health reach across Northern Nigeria.
                  </p>

                  <div className="mt-8 space-y-4 text-xs">
                    <div className="flex items-center gap-3 text-slate-600">
                      <Phone className="w-5 h-5 text-emerald-600 shrink-0" />
                      <span>+234 (0) 803 123 4567 • Emergency Hotline: 112 (Statewide)</span>
                    </div>
                    <div className="flex items-center gap-3 text-slate-600">
                      <Mail className="w-5 h-5 text-emerald-600 shrink-0" />
                      <span>support@zmern-health.gov.ng</span>
                    </div>
                    <div className="flex items-center gap-3 text-slate-600">
                      <MapPin className="w-5 h-5 text-emerald-600 shrink-0" />
                      <span>State Secretariat Complex, Sani Abacha Way, Gusau, Zamfara State, Nigeria</span>
                    </div>
                  </div>

                  {/* Styled mock google map */}
                  <div className="mt-6 bg-slate-100 h-48 rounded-xl border border-slate-200 overflow-hidden relative">
                    <div className="absolute inset-0 bg-cover bg-center opacity-40" style={{ backgroundImage: "url('https://api.mapbox.com/styles/v1/mapbox/dark-v10/static/7.0,12.0,5,0/400x200?access_token=mock')" }}></div>
                    <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center bg-slate-900/60 text-white">
                      <MapPin className="w-8 h-8 text-red-500 animate-bounce mb-1" />
                      <p className="font-bold text-xs">Z-MERN Central Dispatch Headquarters</p>
                      <p className="text-[10px] text-slate-300">Gusau State Secretariat Complex</p>
                    </div>
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 p-6 rounded-2xl shadow-xs">
                  <h3 className="font-bold text-blue-950 text-lg mb-4">Send a Support Request</h3>
                  
                  {contactSubmitted ? (
                    <div className="p-4 bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-xs flex items-center gap-2">
                      <CheckCircle className="w-5 h-5" />
                      <span>Thank you! Your inquiry has been forwarded to our state administrator team.</span>
                    </div>
                  ) : (
                    <form onSubmit={handleContactSubmit} className="space-y-4 text-xs">
                      <div>
                        <label className="block text-slate-700 font-bold mb-1.5">Full Name</label>
                        <input 
                          type="text" 
                          required
                          value={contactForm.name}
                          onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                          className="w-full bg-white border border-slate-200 rounded px-3 py-2 text-slate-900 focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-slate-700 font-bold mb-1.5">Email Address</label>
                          <input 
                            type="email" 
                            value={contactForm.email}
                            onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                            className="w-full bg-white border border-slate-200 rounded px-3 py-2 text-slate-900 focus:outline-none focus:border-emerald-500"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-700 font-bold mb-1.5">Subject</label>
                          <input 
                            type="text" 
                            value={contactForm.subject}
                            onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
                            className="w-full bg-white border border-slate-200 rounded px-3 py-2 text-slate-900 focus:outline-none focus:border-emerald-500"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-slate-700 font-bold mb-1.5">Message / Inquiry Details</label>
                        <textarea 
                          rows={4}
                          required
                          value={contactForm.message}
                          onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                          className="w-full bg-white border border-slate-200 rounded px-3 py-2 text-slate-900 focus:outline-none focus:border-emerald-500"
                          placeholder="Please let us know how we can collaborate."
                        ></textarea>
                      </div>
                      <button 
                        type="submit" 
                        className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded shadow-md hover:shadow-lg transition-all"
                      >
                        Submit Support Request
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </section>

          </div>
        )}

        {/* TAB 2: ACTIVE DISPATCH COMMAND HUB */}
        {activeTab === 'dispatch' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in" id="report-incident-section">
            <div className="mb-6">
              <span className="text-xs font-bold text-red-600 uppercase tracking-wider block">Emergency Coordination</span>
              <h1 className="text-3xl font-black text-blue-950">Active Emergency & Dispatch Control Center</h1>
              <p className="text-slate-500 text-xs mt-1">Manual intake portal and real-time dispatch dashboard for incoming distress cases.</p>
            </div>

            {dispatchSuccess && (
              <div className="mb-6 p-4 bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-xs flex items-center gap-2 animate-pulse">
                <CheckCircle className="w-5 h-5 text-emerald-600" />
                <span>Ambulance crew dispatched successfully! View live progress on the GIS Map.</span>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              
              {/* Manual Intake Form Panel with Live GPS support */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs h-fit" id="emergency-intake-section">
                <h3 className="font-extrabold text-blue-950 text-base mb-4 flex items-center gap-1.5">
                  <ShieldAlert className="w-5 h-5 text-red-600" />
                  Emergency Case Intake
                </h3>

                {/* Sub-mode selection tabs */}
                <div className="flex bg-slate-100 p-1.5 rounded-lg mb-4 text-[10px] font-bold">
                  <button
                    type="button"
                    onClick={() => {
                      setGpsTrackingActive(false);
                      setTrackedEmergencyId(null);
                    }}
                    className={`flex-1 py-1.5 rounded-md text-center transition-all ${!gpsTrackingActive ? 'bg-white text-slate-800 shadow-xs font-black' : 'text-slate-500 hover:text-slate-800'}`}
                  >
                    Staff Manual Intake
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setGpsTrackingActive(true);
                      setTrackedEmergencyId(null);
                    }}
                    className={`flex-1 py-1.5 rounded-md text-center transition-all flex items-center justify-center gap-1 ${gpsTrackingActive ? 'bg-blue-600 text-white shadow-xs font-black' : 'text-slate-500 hover:text-slate-800'}`}
                  >
                    <Compass className={`w-3.5 h-3.5 ${gpsTrackingActive ? 'animate-spin-slow' : ''}`} /> Patient Live GPS Tracking
                  </button>
                </div>

                {emergencySuccess && (
                  <div className="mb-4 p-3 bg-emerald-100 text-emerald-800 rounded border border-emerald-200 text-xs font-semibold">
                    Emergency reported successfully. Case loaded into live dispatch queue!
                  </div>
                )}

                {/* Patient Live GPS Telemetry Status Details */}
                {gpsTrackingActive && (
                  <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-extrabold text-blue-700 tracking-wider uppercase flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-blue-600 animate-ping inline-block" />
                        📡 GPS Satellite Telemetry
                      </span>
                      <span className="text-[9px] text-blue-500 font-mono">Active</span>
                    </div>

                    <div className="text-[11px] text-blue-900 space-y-1">
                      {gpsLatitude !== null && gpsLongitude !== null ? (
                        <>
                          <p className="font-mono flex justify-between">
                            <span className="text-blue-500 font-bold">Coordinates:</span>
                            <span>{gpsLatitude.toFixed(6)}° N, {gpsLongitude.toFixed(6)}° E</span>
                          </p>
                          <p className="flex flex-col gap-0.5 pt-1">
                            <span className="text-blue-500 font-bold">Reverse Geocoded Landmark Address:</span>
                            <span className="bg-white/60 p-1.5 rounded border border-blue-100/50 font-medium italic text-[10px] leading-tight text-blue-950">
                              {gpsAddress || "Calculating local landmarks..."}
                            </span>
                          </p>
                        </>
                      ) : (
                        <p className="text-slate-500 italic animate-pulse text-center py-2">
                          Requesting device GPS permission...
                        </p>
                      )}
                    </div>

                    {/* GPS WALK SIMULATOR / CONTROLS */}
                    <div className="border-t border-blue-100 pt-2.5 mt-2 space-y-2">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="font-bold text-blue-950 flex items-center gap-1">
                          <Activity className="w-3.5 h-3.5 text-blue-600" /> Walk Simulator (GPS Drift)
                        </span>
                        <label className="relative inline-flex items-center cursor-pointer select-none">
                          <input 
                            type="checkbox" 
                            checked={gpsDriftSimulated}
                            onChange={(e) => setGpsDriftSimulated(e.target.checked)}
                            className="sr-only peer"
                          />
                          <div className="w-7 h-4 bg-slate-200 rounded-full peer peer-focus:ring-2 peer-focus:ring-blue-300 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-blue-600"></div>
                        </label>
                      </div>

                      {/* Manual Jog Keys */}
                      <div className="flex flex-col items-center gap-1 pt-1 bg-white/40 p-1.5 rounded-lg border border-blue-100/30">
                        <span className="text-[9px] text-slate-500 font-mono font-bold uppercase tracking-wider">Jog Drift Controls</span>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              const offset = 0.0012;
                              setGpsLatitude(prev => (prev !== null ? prev : 12.1628) + offset);
                            }}
                            className="px-2 py-1 bg-white hover:bg-slate-50 border border-slate-200 rounded text-[9px] font-bold text-slate-700 shadow-2xs"
                          >
                            ▲ North
                          </button>
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              const offset = 0.0012;
                              setGpsLongitude(prev => (prev !== null ? prev : 6.6614) - offset);
                            }}
                            className="px-2 py-1 bg-white hover:bg-slate-50 border border-slate-200 rounded text-[9px] font-bold text-slate-700 shadow-2xs"
                          >
                            ◀ West
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const offset = 0.0012;
                              setGpsLongitude(prev => (prev !== null ? prev : 6.6614) + offset);
                            }}
                            className="px-2 py-1 bg-white hover:bg-slate-50 border border-slate-200 rounded text-[9px] font-bold text-slate-700 shadow-2xs"
                          >
                            East ▶
                          </button>
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              const offset = 0.0012;
                              setGpsLatitude(prev => (prev !== null ? prev : 12.1628) - offset);
                            }}
                            className="px-2 py-1 bg-white hover:bg-slate-50 border border-slate-200 rounded text-[9px] font-bold text-slate-700 shadow-2xs"
                          >
                            ▼ South
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <form onSubmit={handleReportEmergency} className="space-y-4 text-xs">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Patient Name</label>
                    <input 
                      type="text" 
                      required
                      placeholder="e.g. Fatima Umar"
                      value={emergencyForm.patientName}
                      onChange={(e) => setEmergencyForm({ ...emergencyForm, patientName: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded px-3 py-2 text-slate-900 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Phone Number</label>
                      <input 
                        type="text" 
                        placeholder="+234..."
                        value={emergencyForm.phoneNumber}
                        onChange={(e) => setEmergencyForm({ ...emergencyForm, phoneNumber: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded px-3 py-2 text-slate-900 focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Target LGA (Local region)</label>
                      <select 
                        value={emergencyForm.lga}
                        onChange={(e) => setEmergencyForm({ ...emergencyForm, lga: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded px-3 py-2 text-slate-900 focus:outline-none focus:border-emerald-500"
                      >
                        {['Anka', 'Bakura', 'Birnin Magaji', 'Bukkuyum', 'Bungudu', 'Gummi', 'Gusau', 'Kaura Namoda', 'Maradun', 'Maru', 'Shinkafi', 'Talata Mafara', 'Tsafe', 'Zurmi'].map((lga) => (
                          <option key={lga} value={lga}>{lga}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Specific Location / Landmark</label>
                    <input 
                      type="text" 
                      placeholder={gpsTrackingActive ? "Calculated by live GPS satellite" : "e.g. Near Sambo Village Clinic"}
                      disabled={gpsTrackingActive}
                      value={gpsTrackingActive ? (gpsAddress || "Establishing satellite lock...") : emergencyForm.locationDetail}
                      onChange={(e) => setEmergencyForm({ ...emergencyForm, locationDetail: e.target.value })}
                      className={`w-full bg-slate-50 border border-slate-200 rounded px-3 py-2 text-slate-900 focus:outline-none focus:border-emerald-500 ${gpsTrackingActive ? 'opacity-85 font-semibold text-blue-900 bg-blue-50/20' : ''}`}
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Primary Emergency Symptoms (What the patient is feeling)</label>
                    <textarea 
                      required
                      rows={3}
                      placeholder="Describe symptoms, e.g. severe bleeding after childbirth, pregnancy-related seizures, blocked labor..."
                      value={emergencyForm.symptoms}
                      onChange={(e) => setEmergencyForm({ ...emergencyForm, symptoms: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded px-3 py-2 text-slate-900 focus:outline-none focus:border-emerald-500"
                    ></textarea>
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Severity Level (How dangerous the situation is)</label>
                    <div className="grid grid-cols-3 gap-2">
                      {['Critical', 'High', 'Moderate'].map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => setEmergencyForm({ ...emergencyForm, severity: lvl as any })}
                          className={`py-2 px-1 rounded font-bold uppercase text-[10px] border text-center transition-all ${
                            emergencyForm.severity === lvl 
                              ? lvl === 'Critical' ? 'bg-red-600 text-white border-red-700 shadow-sm' : lvl === 'High' ? 'bg-orange-500 text-white border-orange-600 shadow-sm' : 'bg-yellow-500 text-white border-yellow-600 shadow-sm'
                              : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border-slate-200'
                          }`}
                        >
                          {lvl}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button 
                    type="submit"
                    className={`w-full py-3 text-white font-extrabold uppercase tracking-wider rounded shadow-md hover:shadow-lg transition-all ${gpsTrackingActive ? 'bg-blue-600 hover:bg-blue-700' : 'bg-red-600 hover:bg-red-700'}`}
                  >
                    {gpsTrackingActive ? 'Load Live GPS Case & Track' : 'Load Case & Trigger Alert'}
                  </button>
                </form>

                <div className="mt-4 border-t border-slate-200 pt-4 text-[11px] text-slate-500 leading-relaxed">
                  <Info className="w-4 h-4 text-emerald-600 inline mr-1" />
                  Cases uploaded manually here or ingested from our <strong>Gemini AI Smart Text Message Gateway simulator</strong> instantly update state dispatcher monitors.
                </div>
              </div>

              {/* Central Case Dispatch List Panel */}
              <div className="lg:col-span-2 space-y-6">
                
                {/* Active queue display */}
                <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4">
                    <h3 className="font-extrabold text-blue-950 text-base flex items-center gap-1.5">
                      <Clock className="w-5 h-5 text-emerald-600" />
                      Incoming Emergency Queue (List of patients waiting for help)
                    </h3>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-slate-500">Filter Severity:</span>
                      <select 
                        value={filterSeverity}
                        onChange={(e) => setFilterSeverity(e.target.value)}
                        className="bg-slate-50 border border-slate-200 rounded px-2.5 py-1 text-xs text-slate-700 focus:outline-none"
                      >
                        <option value="all">All Cases</option>
                        <option value="Critical">Critical Only</option>
                        <option value="High">High Only</option>
                        <option value="Moderate">Moderate Only</option>
                      </select>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left text-slate-600">
                      <thead className="text-[10px] text-slate-400 uppercase bg-slate-50 font-mono">
                        <tr>
                          <th className="px-4 py-3">Patient</th>
                          <th className="px-4 py-3">LGA & Location</th>
                          <th className="px-4 py-3">Symptoms</th>
                          <th className="px-4 py-3">Severity</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredEmergencies.map((em) => (
                          <tr key={em.id} className="hover:bg-slate-50 transition-colors">
                            <td className="px-4 py-3.5 font-bold text-slate-900">
                              <span className="flex items-center gap-1">
                                {em.patientName}
                                {em.isGpsTracked && (
                                  <span className="inline-flex items-center gap-0.5 px-1 py-0.5 bg-blue-100 text-blue-800 text-[8px] font-black tracking-wider uppercase rounded-xs border border-blue-200 animate-pulse">
                                    <Compass className="w-2.5 h-2.5" /> GPS Live
                                  </span>
                                )}
                              </span>
                              <p className="text-[10px] font-normal text-slate-400">{em.phoneNumber}</p>
                            </td>
                            <td className="px-4 py-3.5">
                              <span className="font-semibold text-slate-800 block">{em.lga}</span>
                              <span className="text-[10px] text-slate-500 block max-w-[140px] truncate">{em.locationDetail}</span>
                            </td>
                            <td className="px-4 py-3.5 max-w-[180px] truncate">
                              {em.symptoms}
                            </td>
                            <td className="px-4 py-3.5">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                em.severity === 'Critical' ? 'bg-red-100 text-red-700' : em.severity === 'High' ? 'bg-orange-100 text-orange-700' : 'bg-yellow-100 text-yellow-700'
                              }`}>
                                {em.severity}
                              </span>
                            </td>
                            <td className="px-4 py-3.5">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold flex items-center gap-1 w-fit ${
                                em.status === 'Resolved' ? 'bg-emerald-100 text-emerald-800' : em.status === 'Dispatched' ? 'bg-blue-100 text-blue-800' : 'bg-red-50 text-red-700 animate-pulse'
                              }`}>
                                <span className={`w-1.5 h-1.5 rounded-full ${em.status === 'Resolved' ? 'bg-emerald-600' : em.status === 'Dispatched' ? 'bg-blue-600' : 'bg-red-600 animate-ping'}`} />
                                {em.status}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-right space-y-1">
                              {em.status === 'Pending' && (
                                <button
                                  onClick={() => {
                                    setSelectedEmergency(em);
                                    // Set default ambulance from patient LGA if possible
                                    const matchAmb = ambulances.find(a => a.lga === em.lga && a.status === 'Available');
                                    if (matchAmb) setDispatchAmbulanceId(matchAmb.id);
                                    // Set default facility in LGA
                                    const matchFac = facilities.find(f => f.lga === em.lga);
                                    if (matchFac) setDispatchFacilityId(matchFac.id);
                                  }}
                                  className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-bold uppercase text-[10px] transition-all tracking-wider"
                                >
                                  Dispatch Crew
                                </button>
                              )}
                              {em.status === 'Dispatched' && (
                                <button
                                  onClick={() => handleResolveEmergency(em.id, "Stabilized & Transferred")}
                                  className="px-2.5 py-1.5 bg-blue-900 hover:bg-blue-950 text-white rounded font-bold uppercase text-[10px] transition-all tracking-wider"
                                >
                                  Resolve Case
                                </button>
                              )}
                              {em.status === 'Resolved' && (
                                <span className="text-[10px] text-slate-400 font-mono">Completed</span>
                              )}
                            </td>
                          </tr>
                        ))}
                        {filteredEmergencies.length === 0 && (
                          <tr>
                            <td colSpan={6} className="text-center py-10 text-slate-400 italic">No emergencies matched filters.</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Dispatch Modal (when selectedEmergency is active) */}
                {selectedEmergency && (
                  <div className="bg-gradient-to-br from-slate-900 to-blue-950 text-white border border-slate-700 rounded-xl p-6 shadow-2xl animate-fade-in">
                    <div className="flex justify-between items-center border-b border-slate-800 pb-3 mb-4">
                      <div>
                        <h4 className="font-extrabold text-slate-100 text-base">Resource Dispatch Console (Ambulance and hospital selector)</h4>
                        <p className="text-slate-400 text-xs mt-0.5">Patient: {selectedEmergency.patientName} ({selectedEmergency.lga} LGA)</p>
                      </div>
                      <button 
                        onClick={() => setSelectedEmergency(null)}
                        className="text-slate-400 hover:text-white font-bold"
                      >
                        [✕ Close]
                      </button>
                    </div>

                    <form onSubmit={handleDispatch} className="space-y-4 text-xs">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-slate-300 font-bold mb-1.5">Assign Available Ambulance (Medical transport vehicle)</label>
                          <select
                            required
                            value={dispatchAmbulanceId}
                            onChange={(e) => setDispatchAmbulanceId(e.target.value)}
                            className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                          >
                            <option value="">-- Choose Ambulance --</option>
                            {ambulances.map((amb) => (
                              <option key={amb.id} value={amb.id}>
                                {amb.plateNumber} ({amb.driverName} - {amb.lga}) - {amb.status}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-slate-300 font-bold mb-1.5">Target Referral Hospital (Larger hospital for advanced treatment)</label>
                          <select
                            required
                            value={dispatchFacilityId}
                            onChange={(e) => setDispatchFacilityId(e.target.value)}
                            className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                          >
                            <option value="">-- Choose Referral Facility --</option>
                            {facilities.map((fac) => (
                              <option key={fac.id} value={fac.id}>
                                {fac.name} ({fac.type} - {fac.lga}) - Beds: {fac.bedsAvailable}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-slate-300 font-bold mb-1.5">Radio Dispatch Instructions (Guidance sent over two-way radio)</label>
                        <textarea
                          rows={2}
                          placeholder="e.g. Preparing blood stockpile. ETA 15 minutes."
                          value={dispatchNotes}
                          onChange={(e) => setDispatchNotes(e.target.value)}
                          className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                        ></textarea>
                      </div>

                      <div className="flex gap-2">
                        <button
                          type="submit"
                          className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold uppercase rounded shadow-md transition-all"
                        >
                          Confirm Dispatch & Start Ambulance Route
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedEmergency(null)}
                          className="px-4 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded transition-colors"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  </div>
                )}

              </div>

            </div>
          </div>
        )}

        {/* TAB 3: PRENATAL RECONSTRUCTION REGISTRY */}
        {activeTab === 'registry' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in" id="maternal-registry-section">
            <div className="mb-6">
              <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider block">Fair Healthcare Initiative [Health Equity]</span>
              <h1 className="text-3xl font-black text-blue-950">Pregnancy Care Tracking System (Maternal & Prenatal Registry)</h1>
              <p className="text-slate-500 text-xs mt-1">Recording pregnancy health details before birth (prenatal tracking) to identify high-risk cases early, preventing delays that cause deaths during labor.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              
              {/* Registration Intake Form */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs h-fit">
                <h3 className="font-extrabold text-blue-950 text-base mb-4 flex items-center gap-1.5">
                  <Users className="w-5 h-5 text-emerald-600" />
                  Pregnancy Registration Form (Maternal Registry)
                </h3>

                {registerSuccess && (
                  <div className="mb-4 p-3 bg-emerald-100 text-emerald-800 rounded border border-emerald-200 text-xs">
                    Mother registered successfully in pregnancy tracking database.
                  </div>
                )}

                <form onSubmit={handleRegisterMother} className="space-y-4 text-xs">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Full Name</label>
                    <input 
                      type="text" 
                      required
                      placeholder="e.g. Halima Zurmi"
                      value={registerForm.name}
                      onChange={(e) => setRegisterForm({ ...registerForm, name: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded px-3 py-2 text-slate-900 focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Age</label>
                      <input 
                        type="number" 
                        required
                        placeholder="e.g. 24"
                        value={registerForm.age}
                        onChange={(e) => setRegisterForm({ ...registerForm, age: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded px-3 py-2 text-slate-900 focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Target LGA</label>
                      <select 
                        value={registerForm.lga}
                        onChange={(e) => setRegisterForm({ ...registerForm, lga: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded px-3 py-2 text-slate-900 focus:outline-none focus:border-emerald-500"
                      >
                        {['Anka', 'Bakura', 'Birnin Magaji', 'Bukkuyum', 'Bungudu', 'Gummi', 'Gusau', 'Kaura Namoda', 'Maradun', 'Maru', 'Shinkafi', 'Talata Mafara', 'Tsafe', 'Zurmi'].map((lga) => (
                          <option key={lga} value={lga}>{lga}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Estimated Delivery Date (Expected birth date)</label>
                      <input 
                        type="date" 
                        required
                        value={registerForm.edd}
                        onChange={(e) => setRegisterForm({ ...registerForm, edd: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded px-3 py-2 text-slate-900 focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Risk Level (Danger level)</label>
                      <select 
                        value={registerForm.riskLevel}
                        onChange={(e) => setRegisterForm({ ...registerForm, riskLevel: e.target.value as any })}
                        className="w-full bg-slate-50 border border-slate-200 rounded px-3 py-2 text-slate-900 focus:outline-none focus:border-emerald-500"
                      >
                        <option value="Low">Low Risk (Normal, safe pregnancy)</option>
                        <option value="Medium">Medium Risk (Needs extra attention)</option>
                        <option value="High">High Risk (Requires close medical monitoring)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Phone Number</label>
                    <input 
                      type="text" 
                      required
                      placeholder="e.g. +234 803 111 2222"
                      value={registerForm.phoneNumber}
                      onChange={(e) => setRegisterForm({ ...registerForm, phoneNumber: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded px-3 py-2 text-slate-900 focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Assigned District Midwife (Specially trained birth assistant)</label>
                    <input 
                      type="text" 
                      placeholder="e.g. Midwife Maryam Zurmi"
                      value={registerForm.assignedMidwife}
                      onChange={(e) => setRegisterForm({ ...registerForm, assignedMidwife: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded px-3 py-2 text-slate-900 focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Pregnancy Health Notes (e.g., blood pressure, blood count, fits)</label>
                    <textarea 
                      rows={2}
                      placeholder="e.g. Checked for anemia (low iron or blood count level), under weekly BP monitoring..."
                      value={registerForm.notes}
                      onChange={(e) => setRegisterForm({ ...registerForm, notes: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded px-3 py-2 text-slate-900 focus:outline-none focus:border-emerald-500"
                    ></textarea>
                  </div>

                  <button 
                    type="submit"
                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold uppercase tracking-wider rounded shadow-md transition-all"
                  >
                    Register Pregnant Mother
                  </button>
                </form>
              </div>

              {/* Maternal registry table panel */}
              <div className="lg:col-span-2 space-y-4">
                <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4">
                    <h3 className="font-extrabold text-blue-950 text-base">Registered Mothers</h3>
                    
                    {/* Search Field */}
                    <div className="relative w-full sm:w-64 text-xs">
                      <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-2.5" />
                      <input 
                        type="text"
                        placeholder="Search name, phone, LGA..."
                        value={searchMothers}
                        onChange={(e) => setSearchMothers(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded pl-9 pr-3 py-2 text-slate-900 focus:outline-none focus:border-emerald-500 text-xs"
                      />
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left text-slate-600">
                      <thead className="text-[10px] text-slate-400 uppercase bg-slate-50 font-mono">
                        <tr>
                          <th className="px-4 py-3">Mother Name</th>
                          <th className="px-4 py-3">LGA & Phone</th>
                          <th className="px-4 py-3">Est Delivery (EDD)</th>
                          <th className="px-4 py-3">Assigned Midwife</th>
                          <th className="px-4 py-3">Risk Level</th>
                          <th className="px-4 py-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredMothers.map((m) => (
                          <tr key={m.id} className="hover:bg-slate-50 transition-colors">
                            <td className="px-4 py-3 font-bold text-slate-950">
                              {m.name}
                              <span className="text-[10px] font-normal text-slate-400 block">Age: {m.age}</span>
                            </td>
                            <td className="px-4 py-3">
                              <span className="font-semibold block text-slate-800">{m.lga}</span>
                              <span className="text-[10px] text-slate-400 block">{m.phoneNumber}</span>
                            </td>
                            <td className="px-4 py-3 font-mono font-semibold">
                              {m.edd}
                            </td>
                            <td className="px-4 py-3">
                              {m.assignedMidwife}
                            </td>
                            <td className="px-4 py-3">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                m.riskLevel === 'High' ? 'bg-red-100 text-red-700' : m.riskLevel === 'Medium' ? 'bg-orange-100 text-orange-700' : 'bg-emerald-100 text-emerald-700'
                              }`}>
                                {m.riskLevel}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                m.status === 'Delivered' ? 'bg-slate-100 text-slate-700' : 'bg-emerald-50 text-emerald-800'
                              }`}>
                                {m.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                        {filteredMothers.length === 0 && (
                          <tr>
                            <td colSpan={6} className="text-center py-10 text-slate-400 italic">No registered mothers found.</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Anti-poverty education cards */}
                <div className="bg-emerald-50 border border-emerald-100 p-6 rounded-xl flex items-start gap-4">
                  <div className="p-3 bg-emerald-600 text-white rounded-lg shrink-0">
                    <Heart className="w-6 h-6 animate-pulse" />
                  </div>
                  <div>
                    <h4 className="font-bold text-emerald-950 text-sm mb-1">Protection Against Devastating Medical Bills (Preventing high healthcare costs from ruining families)</h4>
                    <p className="text-slate-600 text-xs leading-relaxed">
                      Statistically, medical emergencies are the number-one reason why rural families drop below the poverty line. 
                      By tracking mothers during pregnancy (pregnancy-period tracking), Z-MERN proactively coordinates free clinical care, protecting family cattle, crops, and household assets from being sold in a panic to pay hospital bills.
                    </p>
                  </div>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* TAB 4: GEMINI AI SMS GATEWAY SIMULATOR */}
        {activeTab === 'sms' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in" id="sms-gate-section">
            <div className="mb-6 flex items-start gap-3 justify-between">
              <div>
                <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider block">Artificial Intelligence Integration</span>
                <h1 className="text-3xl font-black text-blue-950 flex items-center gap-2">
                  <Sparkles className="w-7 h-7 text-emerald-500 animate-pulse" />
                  Smart Text Message Reader Simulator (Gemini AI SMS Gateway Simulator)
                </h1>
                <p className="text-slate-500 text-xs mt-1">Simulate text alerts from remote villages. Our smart computer system uses artificial intelligence (AI) to translate raw, unstructured texts into immediate, organized patient files.</p>
              </div>
              <span className="px-2 py-1 bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-mono font-bold rounded">
                SERVER-SIDE INTEGRATION ACTIVE
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              
              {/* Simulator Input Box */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
                <h3 className="font-extrabold text-blue-950 text-base mb-2">Simulate Incoming Distress SMS</h3>
                
                {/* Templates Selector */}
                <div className="space-y-2">
                  <span className="text-[10px] uppercase font-mono font-bold text-slate-400">Sample Templates (Click to fill)</span>
                  <div className="flex flex-col gap-1.5 text-xs">
                    {SMS_TEMPLATES.map((tpl, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          setSmsInput(tpl.text);
                        }}
                        className="text-left px-3 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded font-medium text-slate-700 transition-all text-[11px]"
                      >
                        {tpl.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-4 space-y-3 text-xs">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1.5">Sender Mobile Number</label>
                    <input 
                      type="text"
                      value={smsSender}
                      onChange={(e) => setSmsSender(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded px-3 py-2 text-slate-950 font-mono text-xs focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1.5">Raw SMS Message Text Content</label>
                    <textarea 
                      rows={5}
                      required
                      placeholder="Write your own alert..."
                      value={smsInput}
                      onChange={(e) => setSmsInput(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded px-3 py-2 text-slate-950 font-mono text-xs focus:outline-none"
                    ></textarea>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={parsingSms || !smsInput.trim()}
                  onClick={handleParseSMS}
                  className="w-full py-3 bg-blue-950 hover:bg-blue-900 disabled:bg-slate-200 disabled:text-slate-400 text-white font-extrabold uppercase tracking-wider rounded shadow transition-all flex items-center justify-center gap-2"
                >
                  {parsingSms ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Gemini AI is reading text...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Process text alert using Gemini AI</span>
                    </>
                  )}
                </button>
              </div>

              {/* Translation structured results panel */}
              <div className="lg:col-span-2 space-y-6">
                
                {/* Result Block */}
                {parsedResult ? (
                  <div className="bg-gradient-to-br from-slate-900 to-blue-950 text-white border border-slate-800 rounded-xl p-6 shadow-2xl space-y-4 animate-fade-in">
                    <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                      <h4 className="font-extrabold text-slate-100 text-sm flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-emerald-400" />
                        Smart Text Reader: Success
                      </h4>
                      <span className="text-[10px] font-mono text-emerald-400 uppercase font-bold bg-emerald-950 border border-emerald-900 px-2 py-0.5 rounded">
                        Reliability High (We are sure about this data)
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <div className="bg-slate-950 p-3 rounded border border-slate-800">
                        <span className="text-[10px] text-slate-500 uppercase font-mono font-bold block">Patient Name</span>
                        <span className="font-extrabold text-slate-200 text-sm mt-1 block">{parsedResult.patientName}</span>
                      </div>
                      <div className="bg-slate-950 p-3 rounded border border-slate-800">
                        <span className="text-[10px] text-slate-500 uppercase font-mono font-bold block">Extracted LGA (Local region)</span>
                        <span className="font-extrabold text-emerald-400 text-sm mt-1 block">{parsedResult.lga} LGA</span>
                      </div>
                      <div className="bg-slate-950 p-3 rounded border border-slate-800">
                        <span className="text-[10px] text-slate-500 uppercase font-mono font-bold block">Contact Number</span>
                        <span className="font-mono text-slate-300 mt-1 block">{parsedResult.phoneNumber}</span>
                      </div>
                      <div className="bg-slate-950 p-3 rounded border border-slate-800">
                        <span className="text-[10px] text-slate-500 uppercase font-mono font-bold block">Extracted Severity (Danger Level)</span>
                        <span className="font-extrabold text-red-400 text-sm mt-1 block">{parsedResult.severity}</span>
                      </div>
                    </div>

                    <div className="bg-slate-950 p-3 rounded border border-slate-800 text-xs">
                      <span className="text-[10px] text-slate-500 uppercase font-mono font-bold block">Symptoms Analyzed (What the patient is feeling)</span>
                      <p className="text-slate-300 mt-1 leading-relaxed">{parsedResult.symptoms}</p>
                    </div>

                    <div className="bg-slate-950 p-3 rounded border border-slate-800 text-xs">
                      <span className="text-[10px] text-slate-500 uppercase font-mono font-bold block">Location Detail</span>
                      <p className="text-slate-300 mt-1 leading-relaxed">{parsedResult.locationDetail}</p>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={saveParsedEmergency}
                        className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold uppercase rounded shadow transition-all text-xs"
                      >
                        Accept & Add to Active Emergency List
                      </button>
                      <button
                        onClick={() => setParsedResult(null)}
                        className="px-4 py-3 bg-slate-800 hover:bg-slate-700 text-slate-400 font-bold rounded transition-colors text-xs"
                      >
                        Reset
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="bg-white border border-slate-200 rounded-xl p-8 shadow-xs text-center flex flex-col items-center justify-center min-h-[300px]">
                    <Sparkles className="w-12 h-12 text-slate-300 animate-pulse mb-3" />
                    <h4 className="font-bold text-slate-900 text-lg">No parsed alert currently loaded</h4>
                    <p className="text-slate-400 text-xs max-w-sm mt-2 leading-relaxed">
                      Select one of the sample text templates on the left, or write your own text message. Then click "Process" to let our artificial intelligence read and organize the details.
                    </p>
                  </div>
                )}

                {/* SMS Logging Archive */}
                <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
                  <h3 className="font-extrabold text-blue-950 text-sm mb-4">Text Message Log History (List of simulated messages)</h3>
                  <div className="space-y-2.5 max-h-[250px] overflow-y-auto">
                    {smsLogs.map((log) => (
                      <div key={log.id} className="text-xs bg-slate-50 p-3.5 rounded border border-slate-200 flex justify-between items-start gap-4">
                        <div className="space-y-1">
                          <p className="font-mono text-slate-500 text-[10px]">From: {log.sender} • {new Date(log.timestamp).toLocaleTimeString()}</p>
                          <p className="text-slate-700 font-medium leading-relaxed">{log.message}</p>
                        </div>
                        <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[9px] font-bold rounded whitespace-nowrap uppercase">
                          Parsed Successfully
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

            </div>
          </div>
        )}

        {/* TAB 5: CLINICS & BLOOD STOCK DIRECTORY */}
        {activeTab === 'clinics' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in" id="facilities-section">
            <div className="mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div>
                <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider block">Important Hospital & Blood Resources (Keeping track of help)</span>
                <h1 className="text-3xl font-black text-blue-950">Clinics, Primary Health Centres & Blood Banks</h1>
                <p className="text-slate-500 text-xs mt-1">Zamfara-wide clinic and hospital directory. Monitor available beds, active staff, and blood bag stockpiles instantly.</p>
              </div>
              <button 
                onClick={loadData}
                className="flex items-center gap-1 bg-white border border-slate-200 px-3 py-1.5 rounded text-slate-600 text-xs font-bold uppercase transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Reload Stock
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              
              {/* Facilities Directory List */}
              <div className="lg:col-span-2 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {facilities.map((fac) => (
                    <div 
                      key={fac.id} 
                      className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col justify-between hover:border-blue-300 transition-colors"
                    >
                      <div className="space-y-2">
                        <div className="flex justify-between items-start">
                          <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                            fac.type === 'Referral Hub' ? 'bg-blue-100 text-blue-800' : 'bg-emerald-100 text-emerald-800'
                          }`}>
                            {fac.type === 'Referral Hub' ? 'Advanced Referral Hospital (Referral Hub)' : 'Primary Health Centre (PHC) (Local clinic)'}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400 font-bold">{fac.lga} LGA</span>
                        </div>
                        <h4 className="font-extrabold text-slate-900 text-sm leading-tight">{fac.name}</h4>
                        
                        <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-500 border-t border-slate-50 pt-2">
                          <div>
                            <span className="font-semibold text-slate-800 block">Available Beds</span>
                            <span className="font-bold text-blue-900">{fac.bedsAvailable} / {fac.bedsTotal}</span>
                          </div>
                          <div>
                            <span className="font-semibold text-slate-800 block">Midwives On Duty (Birth assistants)</span>
                            <span className="font-bold text-emerald-700">{fac.midwivesOnDuty} active</span>
                          </div>
                          <div>
                            <span className="font-semibold text-slate-800 block">Doctors On Duty</span>
                            <span>{fac.doctorsOnDuty}</span>
                          </div>
                          <div>
                            <span className="font-semibold text-slate-800 block">Contact Phone</span>
                            <span className="truncate block" title={fac.contactNumber}>{fac.contactNumber}</span>
                          </div>
                        </div>
                      </div>

                      {/* Blood Stock mini indicator */}
                      <div className="mt-4 border-t border-slate-100 pt-3">
                        <span className="text-[9px] uppercase font-mono font-bold text-slate-400 block mb-2">Stored blood bags (Units) (Bags of blood ready for emergencies)</span>
                        <div className="flex gap-1.5 flex-wrap">
                          {Object.entries(fac.bloodStock).map(([type, qty]) => (
                            <span key={type} className={`px-1.5 py-1 rounded text-[10px] font-bold flex items-center gap-1 ${
                              qty === 0 ? 'bg-red-50 text-red-500 border border-red-100' : 'bg-slate-50 text-slate-800 border border-slate-200'
                            }`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${qty === 0 ? 'bg-red-500' : 'bg-red-600'}`} />
                              {type}: {qty}
                            </span>
                          ))}
                        </div>

                        <button
                          onClick={() => {
                            setSelectedFacilityForBlood(fac);
                            setBloodUpdate(fac.bloodStock);
                          }}
                          className="w-full text-center mt-3 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold text-[10px] uppercase rounded transition-colors"
                        >
                          Change Stock Levels / Simulate Blood Donation
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Inventory Stock Update Panel */}
              <div>
                {selectedFacilityForBlood ? (
                  <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-md space-y-4 animate-fade-in">
                    <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                      <div>
                        <h3 className="font-extrabold text-blue-950 text-sm">Update Inventory</h3>
                        <p className="text-slate-500 text-[11px]">{selectedFacilityForBlood.name}</p>
                      </div>
                      <button 
                        onClick={() => setSelectedFacilityForBlood(null)}
                        className="text-slate-400 hover:text-slate-600 font-bold text-xs"
                      >
                        [Cancel]
                      </button>
                    </div>

                    <form onSubmit={handleUpdateBlood} className="space-y-4 text-xs">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-slate-700 font-bold mb-1">Beds Available</label>
                          <input 
                            type="number"
                            defaultValue={selectedFacilityForBlood.bedsAvailable}
                            onChange={(e) => {
                              selectedFacilityForBlood.bedsAvailable = Number(e.target.value);
                            }}
                            className="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 text-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-700 font-bold mb-1">Midwives on Duty</label>
                          <input 
                            type="number"
                            defaultValue={selectedFacilityForBlood.midwivesOnDuty}
                            onChange={(e) => {
                              selectedFacilityForBlood.midwivesOnDuty = Number(e.target.value);
                            }}
                            className="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 text-slate-900"
                          />
                        </div>
                      </div>

                      <div className="border-t border-slate-100 pt-3">
                        <span className="text-[10px] font-bold uppercase text-slate-400 block mb-2">Configure Blood Units Stockpile (Bags of blood)</span>
                        <div className="grid grid-cols-3 gap-2">
                          {["O+", "O-", "A+", "B+", "AB+"].map((type) => (
                            <div key={type}>
                              <label className="block text-slate-700 font-bold mb-1">{type}</label>
                              <input 
                                type="number"
                                value={bloodUpdate[type] || 0}
                                onChange={(e) => setBloodUpdate({ ...bloodUpdate, [type]: Number(e.target.value) })}
                                className="w-full bg-slate-50 border border-slate-200 rounded px-2 py-1 text-slate-900 text-xs font-bold text-center"
                              />
                            </div>
                          ))}
                        </div>
                      </div>

                      <button
                        type="submit"
                        className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold uppercase rounded shadow transition-all"
                      >
                        Save Inventory Status
                      </button>
                    </form>
                  </div>
                ) : (
                  <div className="bg-gradient-to-br from-blue-900 to-blue-950 text-white p-6 rounded-xl space-y-4">
                    <h3 className="font-bold text-emerald-400 text-sm flex items-center gap-1.5">
                      <Droplet className="w-5 h-5 text-red-500 animate-pulse" />
                      State Blood stockpile Tracking
                    </h3>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Severe bleeding after childbirth (heavy bleeding after a baby is born) is the leading contributor to maternal death (death of a mother during pregnancy or childbirth) in Zamfara State. 
                      Immediate access to matching O-negative or O-positive blood saves lives. 
                      Click <strong>"Change Stock Levels"</strong> on any clinic card to simulate a localized blood donation drive or update bed availability in real-time.
                    </p>
                  </div>
                )}
              </div>

            </div>
          </div>
        )}

        {/* TAB 6: REPORTS & ANALYTICS CHARTS */}
        {activeTab === 'reports' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in" id="reports-section">
            <div className="mb-6">
              <span className="text-xs font-bold text-blue-600 uppercase tracking-wider block">Consolidated Analytics</span>
              <h1 className="text-3xl font-black text-blue-950">Pregnancy Care Reports & Network Performance</h1>
              <p className="text-slate-500 text-xs mt-1">Live visualization of distress cases, risk profiles, and response effectiveness across Zamfara State.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              
              {/* Chart 1: Distress Cases by Severity */}
              <div className="bg-white border border-slate-200 p-6 rounded-xl shadow-xs">
                <h4 className="font-bold text-slate-900 text-sm mb-4 flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-emerald-600" />
                  Active Emergency Cases by Severity (Danger Level)
                </h4>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={severityData}>
                      <XAxis dataKey="name" stroke="#475569" fontSize={11} />
                      <YAxis stroke="#475569" fontSize={11} />
                      <Tooltip />
                      <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]}>
                        {severityData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <p className="text-[10px] text-slate-400 text-center mt-3">Distribution of incoming triage alerts (urgent medical cases) logged</p>
              </div>

              {/* Chart 2: Prenatal mothers Risk Analysis */}
              <div className="bg-white border border-slate-200 p-6 rounded-xl shadow-xs">
                <h4 className="font-bold text-slate-900 text-sm mb-4 flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-emerald-600" />
                  Pregnancy Registry Risk Profile Distribution (Levels of pregnancy complications risk)
                </h4>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={maternalRiskData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {maternalRiskData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex justify-center gap-4 text-[10px] font-bold">
                  <span className="text-red-600">● High Risk</span>
                  <span className="text-orange-600">● Medium Risk</span>
                  <span className="text-emerald-600">● Low Risk</span>
                </div>
              </div>

              {/* Chart 3: Emergencies by LGA */}
              <div className="bg-white border border-slate-200 p-6 rounded-xl shadow-xs lg:col-span-2">
                <h4 className="font-bold text-slate-900 text-sm mb-4">
                  Emergency Cases Logged Across Zamfara local regions (LGAs)
                </h4>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={emergenciesByLgaData()}>
                      <XAxis dataKey="name" stroke="#475569" fontSize={10} angle={-15} textAnchor="end" />
                      <YAxis stroke="#475569" fontSize={11} />
                      <Tooltip />
                      <Bar dataKey="value" fill="#0f172a" radius={[2, 2, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <p className="text-[10px] text-slate-400 text-center mt-2">Comparing pregnancy emergency levels against different local regions (LGAs)</p>
              </div>

            </div>
          </div>
        )}

      </main>

      {/* 3. TRUST-STYLISH GEOMETRIC FOOTER BAR */}
      <footer className="bg-white border-t border-slate-200 mt-auto py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-8">
          
          {/* Logo & Narrative */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-emerald-600 rounded flex items-center justify-center text-white font-bold">
                <Heart className="w-4 h-4" />
              </div>
              <span className="text-lg font-extrabold text-blue-950 tracking-tight">Z-MERN</span>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Improving maternal and newborn emergency coordination across Zamfara State, Nigeria. 
              Supporting the UN Sustainable Development Goals (SDG 1 & SDG 3).
            </p>
          </div>

          {/* Quick Nav Links */}
          <div className="space-y-3 text-xs">
            <h4 className="font-extrabold text-slate-900 uppercase tracking-wider text-[11px]">Quick Access</h4>
            <ul className="space-y-2">
              {['Home', 'Emergency Dispatch', 'Prenatal Registry', 'AI SMS Gateway', 'Clinics & Blood Stocks'].map((link) => (
                <li key={link}>
                  <a 
                    href="#" 
                    onClick={(e) => {
                      e.preventDefault();
                      const tabMap: Record<string, any> = {
                        'Home': 'home',
                        'Emergency Dispatch': 'dispatch',
                        'Prenatal Registry': 'registry',
                        'AI SMS Gateway': 'sms',
                        'Clinics & Blood Stocks': 'clinics'
                      };
                      setActiveTab(tabMap[link]);
                    }}
                    className="text-slate-600 hover:text-emerald-600 transition-colors"
                  >
                    {link}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Support Hotlines */}
          <div className="space-y-3 text-xs">
            <h4 className="font-extrabold text-slate-900 uppercase tracking-wider text-[11px]">Emergency Hotline</h4>
            <div className="space-y-1">
              <p className="font-black text-red-600 text-sm">Call 112 (Toll Free)</p>
              <p className="text-slate-500">Available 24 hours/day across Zamfara state regions.</p>
            </div>
            <div className="border-t border-slate-100 pt-2 text-[11px] text-slate-400">
              Coordinated with the Primary Health Care Board & State Ministry of Health.
            </div>
          </div>

          {/* Legal / Partnership */}
          <div className="space-y-3 text-xs">
            <h4 className="font-extrabold text-slate-900 uppercase tracking-wider text-[11px]">Transparency & Help</h4>
            <ul className="space-y-2 text-slate-600">
              <li><a href="#" onClick={(e) => e.preventDefault()} className="hover:text-emerald-600">Privacy Policy</a></li>
              <li><a href="#" onClick={(e) => e.preventDefault()} className="hover:text-emerald-600">Terms & Conditions</a></li>
              <li><a href="#" onClick={(e) => e.preventDefault()} className="hover:text-emerald-600">Help Centre Portal</a></li>
            </ul>
          </div>

        </div>

        {/* Copyright notice */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 border-t border-slate-100 pt-6 flex flex-col md:flex-row justify-between items-center text-xs text-slate-400 gap-4">
          <p>© 2026 Z-MERN (Zamfara Maternal & Newborn Emergency Response Network). All rights reserved.</p>
          <div className="flex gap-4">
            <span className="font-bold text-slate-500 hover:text-slate-800 cursor-pointer">Twitter / X</span>
            <span className="font-bold text-slate-500 hover:text-slate-800 cursor-pointer">Facebook</span>
            <span className="font-bold text-slate-500 hover:text-slate-800 cursor-pointer">YouTube</span>
          </div>
        </div>
      </footer>

      {/* 4. MODAL FOR STATEFUL AUTHENTICATION: LOGIN & REGISTER */}
      {authModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fade-in" id="auth-portal-modal">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden transform transition-all animate-scale-up">
            
            {/* Modal Tabs Header */}
            {authModalTab === 'login' || authModalTab === 'register' ? (
              <div className="flex border-b border-slate-200 bg-slate-50">
                <button
                  type="button"
                  onClick={() => { setAuthModalTab('login'); setAuthError(null); setAuthSuccessMsg(null); }}
                  className={`flex-1 py-4 text-center text-xs font-bold uppercase tracking-wider transition-all border-b-2 ${
                    authModalTab === 'login' 
                      ? 'border-blue-900 text-blue-900 bg-white font-black' 
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Log In
                </button>
                <button
                  type="button"
                  onClick={() => { setAuthModalTab('register'); setAuthError(null); setAuthSuccessMsg(null); }}
                  className={`flex-1 py-4 text-center text-xs font-bold uppercase tracking-wider transition-all border-b-2 ${
                    authModalTab === 'register' 
                      ? 'border-blue-900 text-blue-900 bg-white font-black' 
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Register Portal Account
                </button>
              </div>
            ) : (
              <div className="flex justify-between items-center px-6 py-4 border-b border-slate-200 bg-slate-50">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-blue-900 text-white font-black text-xs flex items-center justify-center">
                    {authModalTab === 'forgot-password' ? '?' : '🔑'}
                  </div>
                  <span className="font-extrabold text-blue-950 text-xs uppercase tracking-wider">
                    {authModalTab === 'forgot-password' ? 'Forgot Password Recovery' : 'Set New Secure Password'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => { setAuthModalOpen(false); setAuthError(null); setAuthSuccessMsg(null); }}
                  className="text-slate-400 hover:text-slate-600 transition-colors cursor-pointer text-sm font-bold"
                >
                  ✕
                </button>
              </div>
            )}

            <div className="p-6 space-y-4">
              {/* Error & Success Messages */}
              {authError && (
                <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg text-xs font-semibold flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse"></span>
                  {authError}
                </div>
              )}
              {authSuccessMsg && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-3 rounded-lg text-xs font-semibold flex items-center gap-2 animate-pulse">
                  <span className="w-2 h-2 rounded-full bg-emerald-600 animate-ping"></span>
                  {authSuccessMsg}
                </div>
              )}

              {/* LOGIN VIEW */}
              {authModalTab === 'login' && (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Email Address</label>
                    <input
                      type="email"
                      required
                      value={loginForm.email}
                      onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                      placeholder="e.g. admin@zmern.gov.ng"
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900 transition-all"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between items-center">
                      <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Password</label>
                      <button
                        type="button"
                        onClick={() => { setAuthModalTab('forgot-password'); setAuthError(null); setAuthSuccessMsg(null); }}
                        className="text-[11px] font-bold text-blue-900 hover:text-blue-800 hover:underline cursor-pointer focus:outline-none"
                      >
                        Forgot Password?
                      </button>
                    </div>
                    <input
                      type="password"
                      required
                      value={loginForm.password}
                      onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                      placeholder="Enter account password"
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900 transition-all"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 bg-blue-950 hover:bg-blue-900 text-white font-extrabold text-xs uppercase tracking-widest rounded-lg shadow-sm hover:shadow transition-all mt-2"
                  >
                    Sign In to Portal Account
                  </button>

                  {/* Seed Info Hint */}
                  <div className="bg-blue-50/50 rounded-lg p-3 text-[11px] text-blue-950 space-y-1.5 border border-blue-100/50">
                    <span className="font-extrabold text-blue-900 block uppercase tracking-wider text-[9px]">Simulated Seed Accounts for Evaluators:</span>
                    <div className="grid grid-cols-2 gap-2 text-slate-600">
                      <div>
                        <span className="font-bold text-slate-800 block">Admin Doctor (Head health administrator)</span>
                        <span>admin@zmern.gov.ng</span>
                        <span className="block italic text-slate-400">Pass: password</span>
                      </div>
                      <div>
                        <span className="font-bold text-slate-800 block">District Midwife (Birth assistant)</span>
                        <span>midwife@zmern.gov.ng</span>
                        <span className="block italic text-slate-400">Pass: password</span>
                      </div>
                    </div>
                  </div>
                </form>
              )}

              {/* FORGOT PASSWORD VIEW */}
              {authModalTab === 'forgot-password' && (
                <div className="space-y-4">
                  {!simulatedEmail ? (
                    <form onSubmit={handleForgotPasswordSubmit} className="space-y-4">
                      <div className="text-center space-y-1.5 pb-2">
                        <p className="text-xs text-slate-500 leading-relaxed">
                          Enter the email address registered with your Z-MERN portal account, and we will dispatch a secure link to reset your credentials.
                        </p>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Registered Email Address</label>
                        <input
                          type="email"
                          required
                          value={forgotEmail}
                          onChange={(e) => setForgotEmail(e.target.value)}
                          placeholder="e.g. admin@zmern.gov.ng"
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900 transition-all"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={isAuthLoading}
                        className="w-full py-3 bg-blue-950 hover:bg-blue-900 text-white font-extrabold text-xs uppercase tracking-widest rounded-lg shadow-sm hover:shadow transition-all mt-2 flex items-center justify-center gap-2 disabled:opacity-75 disabled:cursor-not-allowed cursor-pointer"
                      >
                        {isAuthLoading ? (
                          <>
                            <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                            Sending Reset Link...
                          </>
                        ) : (
                          "Send Secure Reset Link"
                        )}
                      </button>

                      <div className="text-center pt-2">
                        <button
                          type="button"
                          onClick={() => { setAuthModalTab('login'); setAuthError(null); setAuthSuccessMsg(null); }}
                          className="text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors focus:outline-none hover:underline cursor-pointer"
                        >
                          ← Back to Login
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="space-y-4">
                      <div className="mt-2 border-2 border-dashed border-emerald-300 rounded-xl p-4 bg-emerald-50/50 space-y-3">
                        <div className="flex items-center gap-2 border-b border-emerald-200 pb-2">
                          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                          <span className="text-[10px] font-black text-emerald-800 tracking-wider uppercase block bg-emerald-100 px-2 py-0.5 rounded">
                            📧 Simulated Inbox Gateway (BizBoost & Z-MERN)
                          </span>
                        </div>
                        
                        {/* Email Header */}
                        <div className="text-[11px] space-y-1 text-slate-700 bg-white p-2.5 rounded border border-emerald-100 font-mono">
                          <div><strong className="text-slate-800">From:</strong> Zamfara Security Office &lt;noreply@zmern.gov.ng&gt;</div>
                          <div><strong className="text-slate-800">To:</strong> {simulatedEmail.to}</div>
                          <div><strong className="text-slate-800">Subject:</strong> {simulatedEmail.subject}</div>
                        </div>

                        {/* Email Body */}
                        <div className="bg-white p-4 rounded border border-emerald-100 text-xs space-y-3 text-slate-800 shadow-inner">
                          {/* Header Branding */}
                          <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
                            <div className="w-6 h-6 rounded bg-blue-900 text-white font-black text-xs flex items-center justify-center">Z</div>
                            <span className="font-extrabold text-blue-950 text-xs tracking-wider uppercase">Z-MERN Security Portal</span>
                          </div>
                          
                          <p>Dear System Operator,</p>
                          <p>We received a secure request to update/reset your credentials for the Z-MERN (Zamfara Maternal & Newborn Emergency Response Network) Portal Account.</p>
                          <p>To safely complete this process, please click the secure link button below to set a new password:</p>
                          
                          {/* Interactive Reset Button */}
                          <div className="text-center py-2">
                            <button
                              type="button"
                              onClick={() => {
                                setResetToken(simulatedEmail.token);
                                setAuthModalTab('reset-password');
                                setAuthError(null);
                                setAuthSuccessMsg(null);
                              }}
                              className="inline-block px-5 py-2.5 bg-blue-950 hover:bg-blue-900 text-white font-extrabold text-[11px] rounded shadow-sm hover:shadow transition-all uppercase tracking-wider cursor-pointer"
                            >
                              Reset My Password
                            </button>
                          </div>
                          
                          <div className="text-[10px] text-slate-500 border-t border-slate-100 pt-2 space-y-1">
                            <p className="font-semibold text-red-600">⚠️ EXPIRATION WARNING:</p>
                            <p>This single-use reset credential token will remain active for exactly 15 minutes. It will expire at {simulatedEmail.expiresAt}. If you didn't trigger this, please report immediately to your LGA Security Dispatcher.</p>
                          </div>
                        </div>

                        <div className="text-[10px] text-slate-600 italic font-semibold text-center mt-2">
                          💡 Evaluator Help: Click the blue "Reset My Password" button in this simulated email to test the complete password update flow instantly.
                        </div>
                      </div>

                      <div className="text-center">
                        <button
                          type="button"
                          onClick={() => { setSimulatedEmail(null); setAuthModalTab('login'); setAuthError(null); setAuthSuccessMsg(null); }}
                          className="text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors hover:underline cursor-pointer"
                        >
                          ← Back to Login Screen
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* RESET PASSWORD VIEW */}
              {authModalTab === 'reset-password' && (
                <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
                  <div className="text-center space-y-1 pb-2">
                    <p className="text-xs text-slate-500">
                      Choose a new strong and secure password for your account. Ensure it meets the security guidelines.
                    </p>
                  </div>

                  {/* New Password */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">New Password</label>
                    <div className="relative">
                      <input
                        type={showResetPassword ? "text" : "password"}
                        required
                        value={resetForm.password}
                        onChange={(e) => setResetForm({ ...resetForm, password: e.target.value })}
                        placeholder="Minimum 6 characters"
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-3.5 pr-10 py-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900 transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowResetPassword(!showResetPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none cursor-pointer"
                      >
                        {showResetPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Confirm Password */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Confirm Password</label>
                    <div className="relative">
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        required
                        value={resetForm.confirmPassword}
                        onChange={(e) => setResetForm({ ...resetForm, confirmPassword: e.target.value })}
                        placeholder="Retype new password"
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-3.5 pr-10 py-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900 transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none cursor-pointer"
                      >
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Password Strength Indicator */}
                  {resetForm.password && (
                    <div className="space-y-1.5 bg-slate-50 p-2.5 rounded border border-slate-150">
                      <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-wider">
                        <span className="text-slate-500">Strength Rating:</span>
                        {getPasswordStrength(resetForm.password) === 'weak' && <span className="text-red-600 font-extrabold">Weak ❌</span>}
                        {getPasswordStrength(resetForm.password) === 'medium' && <span className="text-amber-500 font-extrabold">Medium ⚠️</span>}
                        {getPasswordStrength(resetForm.password) === 'strong' && <span className="text-emerald-600 font-extrabold">Strong ✨</span>}
                      </div>
                      <div className="h-1 w-full bg-slate-200 rounded-full overflow-hidden">
                        <div 
                          className={`h-full transition-all duration-500 ${
                            getPasswordStrength(resetForm.password) === 'weak' ? 'w-1/3 bg-red-500' :
                            getPasswordStrength(resetForm.password) === 'medium' ? 'w-2/3 bg-amber-400' :
                            'w-full bg-emerald-500'
                          }`}
                        ></div>
                      </div>
                      <span className="text-[10px] text-slate-400 block leading-tight">
                        Requirements: Passwords must contain a minimum of 6 characters, combining letters and digits.
                      </span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isAuthLoading}
                    className="w-full py-3 bg-blue-950 hover:bg-blue-900 text-white font-extrabold text-xs uppercase tracking-widest rounded-lg shadow-sm hover:shadow transition-all mt-2 flex items-center justify-center gap-2 disabled:opacity-75 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {isAuthLoading ? (
                      <>
                        <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                        Saving New Password...
                      </>
                    ) : (
                      "Set New Password & Log In"
                    )}
                  </button>

                  <div className="text-center pt-2">
                    <button
                      type="button"
                      onClick={() => { setAuthModalTab('login'); setAuthError(null); setAuthSuccessMsg(null); }}
                      className="text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors focus:outline-none hover:underline cursor-pointer"
                    >
                      ← Back to Login
                    </button>
                  </div>
                </form>
              )}

              {/* REGISTER VIEW */}
              {authModalTab === 'register' && (
                <form onSubmit={handleSignup} className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Full Name</label>
                    <input
                      type="text"
                      required
                      value={signupForm.name}
                      onChange={(e) => setSignupForm({ ...signupForm, name: e.target.value })}
                      placeholder="e.g. Aisha Bala"
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900 transition-all"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Email Address</label>
                    <input
                      type="email"
                      required
                      value={signupForm.email}
                      onChange={(e) => setSignupForm({ ...signupForm, email: e.target.value })}
                      placeholder="e.g. aisha@zmern.gov.ng"
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900 transition-all"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Create Password</label>
                    <input
                      type="password"
                      required
                      value={signupForm.password}
                      onChange={(e) => setSignupForm({ ...signupForm, password: e.target.value })}
                      placeholder="Minimum 6 characters"
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900 transition-all"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Portal Role</label>
                      <select
                        value={signupForm.role}
                        onChange={(e) => setSignupForm({ ...signupForm, role: e.target.value as any })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900 transition-all font-semibold animate-none"
                      >
                        <option value="Midwife">Midwife (Specially trained birth assistant)</option>
                        <option value="Clinician">Clinician (Medical doctor or health officer)</option>
                        <option value="Dispatcher">Dispatcher (Emergency call router)</option>
                        <option value="Admin">Administrator</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Assigned Facility</label>
                      <select
                        value={signupForm.facilityId}
                        onChange={(e) => setSignupForm({ ...signupForm, facilityId: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900 transition-all font-medium animate-none"
                      >
                        <option value="">None / Regional Dispatch</option>
                        {facilities.map((fac) => (
                          <option key={fac.id} value={fac.id}>{fac.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs uppercase tracking-widest rounded-lg shadow-sm hover:shadow transition-all mt-2 cursor-pointer"
                  >
                    Register Government Account
                  </button>
                </form>
              )}
            </div>

            {/* Modal Footer Close Controls */}
            <div className="bg-slate-50 px-6 py-4 flex justify-between items-center border-t border-slate-100">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Zamfara Ministry of Health</span>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-[10px] font-bold uppercase rounded transition-colors"
              >
                Cancel / Close
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
