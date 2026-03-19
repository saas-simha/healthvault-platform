import { useState, useEffect, useCallback, useMemo } from "react";
import {
  Activity, AlertTriangle, Bell, CheckCircle, ChevronLeft, ChevronRight, Clock,
  Coffee, Database, Edit2, FileText, Filter, LogOut, Menu, Moon, Plus, Search,
  Server, Settings, Shield, Sun, Trash2, User, Users, X, Zap, ClipboardList,
  UserCheck, Radio, Play, RefreshCw, Eye, Save, TestTube, Table2, Stethoscope,
  CalendarCheck, Receipt, Pill
} from "lucide-react";

// ============================================================================
// TYPES
// ============================================================================
type Role = "nurse" | "dmo" | "doctor" | "senior_doctor" | "hod" | "admin";
type StaffStatus = "available" | "busy" | "break" | "offline";
type Priority = "emergency" | "icu" | "inpatient" | "op";
type TaskStatus = "pending" | "in_progress" | "completed" | "missed" | "escalated";
type AlertPriority = "critical" | "high" | "normal" | "low";
type ViewType = "dashboard" | "tasks" | "team" | "patients" | "doctors" | "appointments" | "pharmacy" | "billing" | "tables" | "config" | "testing" | "logs";

interface StaffMember {
  id: number; username: string; display_name: string;
  role: Role; department: string; status: StaffStatus;
  current_task?: string; active_tasks: number;
}
interface Task {
  task_id: number; title: string; description: string;
  priority: Priority; status: TaskStatus; assigned_user_id: number;
  patient_name: string; department: string;
  scheduled_time: string; duration_minutes: number;
}
interface Alert {
  alert_id: number; alert_type: string; title: string;
  message: string; priority: AlertPriority; status: string;
  created_at: string;
}
interface Emergency {
  emergency_id: number; description: string; location: string;
  status: string; patient_name: string; created_at: string;
}
interface PatientRecord {
  patient_id: number; name: string; age: number; gender: string;
  phone: string; blood_group: string; address: string;
  medical_history: string; priority: string; ward: string;
}
interface DoctorRecord {
  doctor_id: number; name: string; specialization: string;
  department: string; experience: number; phone: string; email: string;
}
interface AppointmentRecord {
  appointment_id: number; patient_id: number; doctor_id: number;
  appointment_date: string; time_slot: string; status: string; notes: string;
  patient_name?: string; doctor_name?: string;
}
interface BillRecord {
  bill_id: number; patient_id: number; amount: number;
  payment_method: string; status: string; patient_name?: string;
}
interface MedicineRecord {
  medicine_id: number; name: string; quantity: number;
  price: number; expiry_date: string; supplier: string;
}
interface TestCase {
  id: string; name: string; endpoint: string; method: string;
  headers: Record<string, string>; body?: any;
  expected_status: number; expected_fields: string[];
}

// ============================================================================
// DEMO DATA
// ============================================================================
const DEMO_STAFF: StaffMember[] = [
  { id: 2, username: "nurse1", display_name: "Nurse Priya", role: "nurse", department: "General", status: "available", active_tasks: 2 },
  { id: 3, username: "nurse2", display_name: "Nurse Anita", role: "nurse", department: "ICU", status: "busy", current_task: "Check vitals - ICU-1", active_tasks: 3 },
  { id: 4, username: "dmo1", display_name: "Dr. Sunil (DMO)", role: "dmo", department: "Emergency", status: "available", active_tasks: 1 },
  { id: 5, username: "doctor1", display_name: "Dr. Arun Mehta", role: "doctor", department: "Cardiology", status: "available", active_tasks: 2 },
  { id: 6, username: "doctor2", display_name: "Dr. Kavitha Rao", role: "doctor", department: "Dermatology", status: "busy", current_task: "Patient consultation", active_tasks: 4 },
  { id: 7, username: "senior1", display_name: "Dr. Sanjay Gupta", role: "senior_doctor", department: "Orthopedics", status: "available", active_tasks: 1 },
  { id: 8, username: "hod1", display_name: "Dr. Ramesh Babu", role: "hod", department: "General", status: "break", active_tasks: 0 },
];
const DEMO_TASKS: Task[] = [
  { task_id: 1, title: "Check vitals - Rajesh Kumar", description: "Routine BP and sugar check", priority: "inpatient", status: "in_progress", assigned_user_id: 2, patient_name: "Rajesh Kumar", department: "General", scheduled_time: "2026-03-19T09:00", duration_minutes: 15 },
  { task_id: 2, title: "ECG Report - Amit Patel", description: "Urgent ECG needed for ICU patient", priority: "icu", status: "pending", assigned_user_id: 5, patient_name: "Amit Patel", department: "Cardiology", scheduled_time: "2026-03-19T10:00", duration_minutes: 30 },
  { task_id: 3, title: "Administer medication - Ward B", description: "Evening medication round", priority: "inpatient", status: "pending", assigned_user_id: 2, patient_name: "Mohammed Ali", department: "General", scheduled_time: "2026-03-19T11:00", duration_minutes: 45 },
  { task_id: 4, title: "Post-op follow up", description: "Check surgical wound", priority: "inpatient", status: "completed", assigned_user_id: 7, patient_name: "Rajesh Kumar", department: "Orthopedics", scheduled_time: "2026-03-19T06:00", duration_minutes: 20 },
  { task_id: 5, title: "Discharge clearance - Sunita Devi", description: "Final check before discharge", priority: "op", status: "pending", assigned_user_id: 5, patient_name: "Sunita Devi", department: "General", scheduled_time: "2026-03-19T14:00", duration_minutes: 15 },
];
const DEMO_ALERTS: Alert[] = [
  { alert_id: 1, alert_type: "emergency", title: "🚨 Code Blue - ICU-1", message: "Patient Amit Patel showing cardiac distress", priority: "critical", status: "active", created_at: "2026-03-19T08:45:00" },
  { alert_id: 2, alert_type: "task_missed", title: "Missed: Vitals check overdue", message: "Vitals check for Rajesh Kumar is 30min overdue", priority: "high", status: "active", created_at: "2026-03-19T09:30:00" },
  { alert_id: 3, alert_type: "info", title: "Shift change at 20:00", message: "Evening shift handover starting", priority: "normal", status: "active", created_at: "2026-03-19T07:00:00" },
];
const DEMO_EMERGENCIES: Emergency[] = [
  { emergency_id: 1, description: "Cardiac arrest - immediate response needed", location: "ICU-1", status: "active", patient_name: "Amit Patel", created_at: "2026-03-19T08:45:00" },
];
const DEMO_PATIENTS: PatientRecord[] = [
  { patient_id: 1, name: "Rajesh Kumar", age: 45, gender: "Male", phone: "+91-9876543210", blood_group: "B+", address: "12 MG Road, Bangalore", medical_history: "Hypertension, Type-2 Diabetes", priority: "inpatient", ward: "Ward-A" },
  { patient_id: 2, name: "Priya Sharma", age: 32, gender: "Female", phone: "+91-9876543211", blood_group: "A+", address: "45 Park Street, Mumbai", medical_history: "Asthma", priority: "op", ward: "" },
  { patient_id: 3, name: "Amit Patel", age: 58, gender: "Male", phone: "+91-9876543212", blood_group: "O+", address: "78 Gandhi Nagar, Ahmedabad", medical_history: "Cardiac history, COPD", priority: "icu", ward: "ICU-1" },
  { patient_id: 4, name: "Sunita Devi", age: 27, gender: "Female", phone: "+91-9876543213", blood_group: "AB+", address: "23 Nehru Place, Delhi", medical_history: "None", priority: "op", ward: "" },
  { patient_id: 5, name: "Mohammed Ali", age: 40, gender: "Male", phone: "+91-9876543214", blood_group: "B-", address: "56 Tank Bund, Hyderabad", medical_history: "Kidney stones", priority: "inpatient", ward: "Ward-B" },
  { patient_id: 6, name: "Lakshmi Iyer", age: 65, gender: "Female", phone: "+91-9876543215", blood_group: "A-", address: "89 Marina Beach Rd, Chennai", medical_history: "Osteoarthritis", priority: "op", ward: "" },
  { patient_id: 7, name: "Vikram Singh", age: 35, gender: "Male", phone: "+91-9876543216", blood_group: "O-", address: "34 Civil Lines, Jaipur", medical_history: "None", priority: "op", ward: "" },
  { patient_id: 8, name: "Ananya Das", age: 29, gender: "Female", phone: "+91-9876543217", blood_group: "AB-", address: "67 Salt Lake, Kolkata", medical_history: "Migraine", priority: "op", ward: "" },
];
const DEMO_DOCTORS: DoctorRecord[] = [
  { doctor_id: 1, name: "Dr. Arun Mehta", specialization: "Cardiology", department: "Cardiology", experience: 18, phone: "+91-9800000001", email: "arun@medivault.com" },
  { doctor_id: 2, name: "Dr. Kavitha Rao", specialization: "Dermatology", department: "Dermatology", experience: 12, phone: "+91-9800000002", email: "kavitha@medivault.com" },
  { doctor_id: 3, name: "Dr. Sanjay Gupta", specialization: "Orthopedics", department: "Orthopedics", experience: 22, phone: "+91-9800000003", email: "sanjay@medivault.com" },
  { doctor_id: 4, name: "Dr. Meera Joshi", specialization: "Pediatrics", department: "Pediatrics", experience: 9, phone: "+91-9800000004", email: "meera@medivault.com" },
  { doctor_id: 5, name: "Dr. Ramesh Babu", specialization: "General Medicine", department: "General", experience: 15, phone: "+91-9800000005", email: "ramesh@medivault.com" },
];
const DEMO_APPOINTMENTS: AppointmentRecord[] = [
  { appointment_id: 1, patient_id: 1, doctor_id: 1, appointment_date: "2026-03-20", time_slot: "09:00-09:30", status: "scheduled", notes: "Follow-up BP check", patient_name: "Rajesh Kumar", doctor_name: "Dr. Arun Mehta" },
  { appointment_id: 2, patient_id: 2, doctor_id: 2, appointment_date: "2026-03-20", time_slot: "10:00-10:30", status: "scheduled", notes: "Skin rash evaluation", patient_name: "Priya Sharma", doctor_name: "Dr. Kavitha Rao" },
  { appointment_id: 3, patient_id: 3, doctor_id: 1, appointment_date: "2026-03-21", time_slot: "11:00-11:30", status: "scheduled", notes: "ECG review", patient_name: "Amit Patel", doctor_name: "Dr. Arun Mehta" },
  { appointment_id: 4, patient_id: 4, doctor_id: 4, appointment_date: "2026-03-18", time_slot: "14:00-14:30", status: "completed", notes: "Routine checkup", patient_name: "Sunita Devi", doctor_name: "Dr. Meera Joshi" },
];
const DEMO_BILLS: BillRecord[] = [
  { bill_id: 1, patient_id: 1, amount: 1500, payment_method: "card", status: "paid", patient_name: "Rajesh Kumar" },
  { bill_id: 2, patient_id: 2, amount: 800, payment_method: "cash", status: "paid", patient_name: "Priya Sharma" },
  { bill_id: 3, patient_id: 3, amount: 3200, payment_method: "insurance", status: "pending", patient_name: "Amit Patel" },
  { bill_id: 4, patient_id: 5, amount: 2100, payment_method: "bank_transfer", status: "pending", patient_name: "Mohammed Ali" },
  { bill_id: 5, patient_id: 6, amount: 4500, payment_method: "insurance", status: "pending", patient_name: "Lakshmi Iyer" },
];
const DEMO_MEDICINES: MedicineRecord[] = [
  { medicine_id: 1, name: "Paracetamol 500mg", quantity: 500, price: 2.5, expiry_date: "2027-06-15", supplier: "Sun Pharma" },
  { medicine_id: 2, name: "Amoxicillin 250mg", quantity: 200, price: 8.0, expiry_date: "2027-03-20", supplier: "Cipla" },
  { medicine_id: 3, name: "Omeprazole 20mg", quantity: 350, price: 5.5, expiry_date: "2027-09-10", supplier: "Dr. Reddy's" },
  { medicine_id: 4, name: "Metformin 500mg", quantity: 400, price: 3.0, expiry_date: "2027-12-01", supplier: "Lupin" },
  { medicine_id: 5, name: "Atorvastatin 10mg", quantity: 280, price: 7.0, expiry_date: "2027-08-25", supplier: "Zydus" },
  { medicine_id: 6, name: "Insulin Glargine", quantity: 50, price: 450.0, expiry_date: "2026-12-01", supplier: "Sanofi" },
];
const DEMO_TEST_CASES: TestCase[] = [
  { id: "t1", name: "Health Check", endpoint: "/api/health", method: "GET", headers: {}, expected_status: 200, expected_fields: ["status", "application", "database"] },
  { id: "t2", name: "List Patients (auth)", endpoint: "/api/patients", method: "GET", headers: { "x-api-key": "medivault_secret_123" }, expected_status: 200, expected_fields: ["status", "data"] },
  { id: "t3", name: "List Patients (no auth)", endpoint: "/api/patients", method: "GET", headers: {}, expected_status: 401, expected_fields: ["status", "message"] },
  { id: "t4", name: "List Doctors", endpoint: "/api/doctors", method: "GET", headers: { "x-api-key": "medivault_secret_123" }, expected_status: 200, expected_fields: ["status", "data"] },
  { id: "t5", name: "Create Patient (valid)", endpoint: "/api/patients", method: "POST", headers: { "x-api-key": "medivault_secret_123", "Content-Type": "application/json" }, body: { name: "Test Patient", age: 30, phone: "+91-9999999999", blood_group: "A+" }, expected_status: 200, expected_fields: ["status", "data"] },
  { id: "t6", name: "Create Patient (missing fields)", endpoint: "/api/patients", method: "POST", headers: { "x-api-key": "medivault_secret_123", "Content-Type": "application/json" }, body: { name: "" }, expected_status: 400, expected_fields: ["status", "message"] },
  { id: "t7", name: "List Appointments", endpoint: "/api/appointments", method: "GET", headers: { "x-api-key": "medivault_secret_123" }, expected_status: 200, expected_fields: ["status", "data"] },
  { id: "t8", name: "List Bills", endpoint: "/api/bills", method: "GET", headers: { "x-api-key": "medivault_secret_123" }, expected_status: 200, expected_fields: ["status", "data"] },
  { id: "t9", name: "HOS Alerts", endpoint: "/api/hos/alerts", method: "GET", headers: {}, expected_status: 200, expected_fields: ["status", "data"] },
  { id: "t10", name: "HOS Staff", endpoint: "/api/hos/staff", method: "GET", headers: {}, expected_status: 200, expected_fields: ["status", "data"] },
];

const ROLE_LABELS: Record<Role, string> = { nurse: "Nurse", dmo: "DMO", doctor: "Doctor", senior_doctor: "Senior Doctor", hod: "HOD", admin: "Admin" };
const PRIORITY_COLORS: Record<string, string> = { emergency: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300", icu: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300", inpatient: "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300", op: "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300" };
const STATUS_COLORS: Record<string, string> = { available: "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300", busy: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300", break: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300", offline: "bg-muted text-muted-foreground" };
const TASK_STATUS_COLORS: Record<string, string> = { pending: "bg-amber-100 text-amber-800", in_progress: "bg-blue-100 text-blue-800", completed: "bg-green-100 text-green-800", missed: "bg-red-100 text-red-800", escalated: "bg-pink-100 text-pink-800" };
const BILL_STATUS: Record<string, string> = { paid: "bg-green-100 text-green-800", pending: "bg-amber-100 text-amber-800", overdue: "bg-red-100 text-red-800" };

// ============================================================================
// MAIN COMPONENT
// ============================================================================
const HOSDashboard = () => {
  const [currentUser, setCurrentUser] = useState<StaffMember | null>(null);
  const [currentRole, setCurrentRole] = useState<Role>("admin");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  const [activeView, setActiveView] = useState<ViewType>("dashboard");

  const [staff, setStaff] = useState<StaffMember[]>(DEMO_STAFF);
  const [tasks, setTasks] = useState<Task[]>(DEMO_TASKS);
  const [alerts, setAlerts] = useState<Alert[]>(DEMO_ALERTS);
  const [emergencies, setEmergencies] = useState<Emergency[]>(DEMO_EMERGENCIES);
  const [patients, setPatients] = useState<PatientRecord[]>(DEMO_PATIENTS);
  const [doctors, setDoctors] = useState<DoctorRecord[]>(DEMO_DOCTORS);
  const [appointments, setAppointments] = useState<AppointmentRecord[]>(DEMO_APPOINTMENTS);
  const [bills, setBills] = useState<BillRecord[]>(DEMO_BILLS);
  const [medicines, setMedicines] = useState<MedicineRecord[]>(DEMO_MEDICINES);

  const [showEmergencyModal, setShowEmergencyModal] = useState(false);
  const [showAlertPopup, setShowAlertPopup] = useState<Alert | null>(null);
  const [showCreateTask, setShowCreateTask] = useState(false);

  useEffect(() => {
    if (darkMode) document.documentElement.classList.add("dark");
    else document.documentElement.classList.remove("dark");
  }, [darkMode]);

  useEffect(() => {
    if (isLoggedIn && alerts.length > 0) {
      const critical = alerts.find(a => a.priority === "critical" && a.status === "active");
      if (critical && !showAlertPopup) setTimeout(() => setShowAlertPopup(critical), 1000);
    }
  }, [isLoggedIn, alerts, showAlertPopup]);

  const handleLogin = (role: Role) => {
    const user = role === "admin"
      ? { id: 1, username: "admin", display_name: "Administrator", role: "admin" as Role, department: "Admin", status: "available" as StaffStatus, active_tasks: 0 }
      : DEMO_STAFF.find(s => s.role === role) || DEMO_STAFF[0];
    setCurrentUser(user);
    setCurrentRole(role);
    setIsLoggedIn(true);
  };

  const handleTaskAction = (taskId: number, newStatus: TaskStatus) => {
    setTasks(prev => prev.map(t => t.task_id === taskId ? { ...t, status: newStatus } : t));
  };

  const handleAcknowledgeAlert = (alertId: number) => {
    setAlerts(prev => prev.map(a => a.alert_id === alertId ? { ...a, status: "acknowledged" } : a));
    if (showAlertPopup?.alert_id === alertId) setShowAlertPopup(null);
  };

  const handleTriggerEmergency = (desc: string, location: string) => {
    const ne: Emergency = { emergency_id: Date.now(), description: desc, location, status: "active", patient_name: "Unknown", created_at: new Date().toISOString() };
    setEmergencies(prev => [ne, ...prev]);
    const na: Alert = { alert_id: Date.now() + 1, alert_type: "emergency", title: `🚨 ${desc.slice(0, 50)}`, message: `Location: ${location}. All doctors notified.`, priority: "critical", status: "active", created_at: new Date().toISOString() };
    setAlerts(prev => [na, ...prev]);
    setShowEmergencyModal(false);
    setShowAlertPopup(na);
  };

  const activeAlerts = alerts.filter(a => a.status === "active");
  const myTasks = currentRole === "admin" ? tasks : tasks.filter(t => t.assigned_user_id === currentUser?.id);
  const pendingTasks = tasks.filter(t => ["pending", "in_progress"].includes(t.status));

  // LOGIN
  if (!isLoggedIn) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${darkMode ? "dark bg-background" : "bg-secondary"}`}>
        <div className="w-full max-w-md p-6">
          <div className="bg-card rounded-xl shadow-lg p-8 border">
            <div className="text-center mb-8">
              <Shield className="w-10 h-10 text-primary mx-auto mb-3" />
              <h1 className="text-2xl font-bold text-foreground">MediVault <span className="text-primary text-sm font-semibold">HOS</span></h1>
              <p className="text-muted-foreground text-sm mt-1">Hospital Operating System</p>
              <div className="mt-2 inline-flex items-center gap-1 px-2 py-1 bg-amber-100 text-amber-800 rounded text-xs font-semibold">🚧 DEMO MODE</div>
            </div>
            <p className="text-sm text-muted-foreground mb-4 text-center">Select role to login:</p>
            <div className="grid grid-cols-2 gap-3">
              {(["admin", "nurse", "dmo", "doctor", "senior_doctor", "hod"] as Role[]).map(role => (
                <button key={role} onClick={() => handleLogin(role)} className="p-3 rounded-lg border bg-card hover:bg-accent transition-colors text-left">
                  <div className="font-semibold text-sm text-foreground">{ROLE_LABELS[role]}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{role === "admin" ? "admin / admin123" : DEMO_STAFF.find(s => s.role === role)?.username || role}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const NAV_ITEMS: { section: string; items: { key: ViewType; icon: React.ReactNode; label: string; adminOnly?: boolean }[] }[] = [
    { section: "Hospital OS", items: [
      { key: "dashboard", icon: <Activity className="w-4 h-4" />, label: "HOS Dashboard" },
      { key: "tasks", icon: <ClipboardList className="w-4 h-4" />, label: "Tasks" },
      { key: "team", icon: <Users className="w-4 h-4" />, label: "Team" },
    ]},
    { section: "Management", items: [
      { key: "patients", icon: <User className="w-4 h-4" />, label: "Patients" },
      { key: "doctors", icon: <Stethoscope className="w-4 h-4" />, label: "Doctors" },
      { key: "appointments", icon: <CalendarCheck className="w-4 h-4" />, label: "Appointments" },
      { key: "billing", icon: <Receipt className="w-4 h-4" />, label: "Billing" },
      { key: "pharmacy", icon: <Pill className="w-4 h-4" />, label: "Pharmacy" },
    ]},
    { section: "Admin", items: [
      { key: "tables", icon: <Table2 className="w-4 h-4" />, label: "Tables", adminOnly: true },
      { key: "config", icon: <Settings className="w-4 h-4" />, label: "Config", adminOnly: true },
      { key: "testing", icon: <TestTube className="w-4 h-4" />, label: "API Testing", adminOnly: true },
      { key: "logs", icon: <FileText className="w-4 h-4" />, label: "Logs", adminOnly: true },
    ]},
  ];

  return (
    <div className={darkMode ? "dark" : ""}>
      <div className="flex min-h-screen bg-background text-foreground">
        {/* Sidebar */}
        <aside className={`fixed inset-y-0 left-0 z-40 w-60 bg-[hsl(222,47%,11%)] text-white flex flex-col transition-transform duration-200 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0`}>
          <div className="flex items-center gap-2.5 px-5 py-5 border-b border-white/10">
            <Shield className="w-5 h-5 text-blue-400" />
            <span className="font-bold text-lg tracking-tight">MediVault</span>
          </div>
          <nav className="flex-1 py-3 px-2 overflow-y-auto">
            {NAV_ITEMS.map(section => (
              <div key={section.section}>
                <div className="px-3 mb-1 mt-3"><span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">{section.section}</span></div>
                {section.items.filter(i => !i.adminOnly || currentRole === "admin").map(item => (
                  <button key={item.key} onClick={() => { setActiveView(item.key); setSidebarOpen(false); }}
                    className={`flex items-center gap-2.5 w-full px-3 py-2 rounded-md text-sm font-medium mb-0.5 transition-colors ${activeView === item.key ? "bg-white/10 text-white" : "text-slate-400 hover:bg-white/5 hover:text-white"}`}>
                    {item.icon}<span>{item.label}</span>
                  </button>
                ))}
                {section.section !== "Admin" && <div className="h-px bg-white/10 my-2 mx-3" />}
              </div>
            ))}
          </nav>
          <div className="border-t border-white/10 p-2">
            <button onClick={() => { setIsLoggedIn(false); setCurrentUser(null); }} className="flex items-center gap-2.5 w-full px-3 py-2.5 rounded-md text-slate-400 hover:bg-white/5 hover:text-white text-sm">
              <LogOut className="w-4 h-4" /><span>Logout</span>
            </button>
          </div>
        </aside>

        {/* Mobile overlay */}
        {sidebarOpen && <div className="fixed inset-0 bg-black/50 z-30 lg:hidden" onClick={() => setSidebarOpen(false)} />}

        {/* Main */}
        <main className="flex-1 lg:ml-60 flex flex-col min-h-screen">
          <header className="sticky top-0 z-20 flex items-center gap-4 px-4 sm:px-6 py-3 bg-card border-b shadow-sm">
            <button onClick={() => setSidebarOpen(!sidebarOpen)} className="lg:hidden"><Menu className="w-5 h-5" /></button>
            <h2 className="flex-1 font-semibold text-base text-foreground truncate">
              {NAV_ITEMS.flatMap(s => s.items).find(i => i.key === activeView)?.label || "Dashboard"}
            </h2>
            <div className="flex items-center gap-2 sm:gap-3">
              <button onClick={() => setDarkMode(!darkMode)} className="p-2 rounded-md border hover:bg-accent">
                {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
              {activeAlerts.length > 0 && (
                <button onClick={() => setShowAlertPopup(activeAlerts[0])} className="relative p-2 rounded-md border hover:bg-accent">
                  <Bell className="w-4 h-4" />
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-destructive text-destructive-foreground text-[10px] font-bold rounded-full flex items-center justify-center">{activeAlerts.length}</span>
                </button>
              )}
              <span className={`hidden sm:inline text-xs font-semibold px-2 py-1 rounded ${STATUS_COLORS[currentUser?.status || "available"]}`}>{(currentUser?.status || "available").toUpperCase()}</span>
              <span className="hidden sm:inline text-sm"><span className="font-medium text-foreground">{currentUser?.display_name}</span><span className="text-primary text-xs ml-1">({ROLE_LABELS[currentRole]})</span></span>
            </div>
          </header>

          {activeAlerts.length > 0 && (
            <div className="bg-amber-50 dark:bg-amber-900/20 border-b border-amber-200 dark:border-amber-800 px-4 sm:px-6 py-2 flex items-center gap-3 text-sm text-amber-800 dark:text-amber-300 flex-wrap">
              <Bell className="w-4 h-4" /><span className="font-medium">{activeAlerts.length} active alert(s)</span>
              {activeAlerts.slice(0, 2).map(a => (
                <span key={a.alert_id} className="text-xs font-semibold px-2 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">{a.title.slice(0, 35)}</span>
              ))}
            </div>
          )}

          <div className="flex-1 p-4 sm:p-6 overflow-auto">
            {activeView === "dashboard" && <DashboardView stats={{ active_emergencies: emergencies.filter(e => e.status === "active").length, pending_tasks: pendingTasks.length, available_staff: staff.filter(s => s.status === "available").length, active_alerts: activeAlerts.length }} myTasks={myTasks.filter(t => t.status !== "completed")} alerts={activeAlerts} emergencies={emergencies.filter(e => e.status === "active")} staff={staff} currentRole={currentRole} onTaskAction={handleTaskAction} onAcknowledgeAlert={handleAcknowledgeAlert} onTriggerEmergency={() => setShowEmergencyModal(true)} onAcceptEmergency={(eid: number) => setEmergencies(prev => prev.map(e => e.emergency_id === eid ? { ...e, status: "assigned" } : e))} />}
            {activeView === "tasks" && <TasksView tasks={currentRole === "admin" ? tasks : myTasks} staff={staff} onTaskAction={handleTaskAction} onShowCreate={() => setShowCreateTask(true)} />}
            {activeView === "team" && <TeamView staff={staff} />}
            {activeView === "patients" && <CrudTableView<PatientRecord> title="Patients" data={patients} setData={setPatients} columns={[{key:"patient_id",label:"ID",readonly:true},{key:"name",label:"Name"},{key:"age",label:"Age",type:"number"},{key:"gender",label:"Gender"},{key:"phone",label:"Phone"},{key:"blood_group",label:"Blood Group"},{key:"priority",label:"Priority"},{key:"ward",label:"Ward"}]} idKey="patient_id" />}
            {activeView === "doctors" && <CrudTableView<DoctorRecord> title="Doctors" data={doctors} setData={setDoctors} columns={[{key:"doctor_id",label:"ID",readonly:true},{key:"name",label:"Name"},{key:"specialization",label:"Specialization"},{key:"department",label:"Department"},{key:"experience",label:"Exp (yrs)",type:"number"},{key:"phone",label:"Phone"},{key:"email",label:"Email"}]} idKey="doctor_id" />}
            {activeView === "appointments" && <CrudTableView<AppointmentRecord> title="Appointments" data={appointments} setData={setAppointments} columns={[{key:"appointment_id",label:"ID",readonly:true},{key:"patient_name",label:"Patient",readonly:true},{key:"doctor_name",label:"Doctor",readonly:true},{key:"appointment_date",label:"Date",type:"date"},{key:"time_slot",label:"Time Slot"},{key:"status",label:"Status"},{key:"notes",label:"Notes"}]} idKey="appointment_id" />}
            {activeView === "billing" && <CrudTableView<BillRecord> title="Billing" data={bills} setData={setBills} columns={[{key:"bill_id",label:"ID",readonly:true},{key:"patient_name",label:"Patient",readonly:true},{key:"amount",label:"Amount (₹)",type:"number"},{key:"payment_method",label:"Method"},{key:"status",label:"Status"}]} idKey="bill_id" />}
            {activeView === "pharmacy" && <CrudTableView<MedicineRecord> title="Pharmacy" data={medicines} setData={setMedicines} columns={[{key:"medicine_id",label:"ID",readonly:true},{key:"name",label:"Medicine"},{key:"quantity",label:"Qty",type:"number"},{key:"price",label:"Price (₹)",type:"number"},{key:"expiry_date",label:"Expiry",type:"date"},{key:"supplier",label:"Supplier"}]} idKey="medicine_id" />}
            {activeView === "tables" && <AdminTablesView />}
            {activeView === "config" && <AdminConfigView />}
            {activeView === "testing" && <ApiTestingView />}
            {activeView === "logs" && <AdminLogsView />}
          </div>
        </main>

        {/* Emergency FAB */}
        <button onClick={() => setShowEmergencyModal(true)} className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-destructive text-destructive-foreground shadow-lg hover:scale-105 transition-transform flex items-center justify-center" title="Trigger Emergency">
          <Zap className="w-6 h-6" />
        </button>

        {showEmergencyModal && <EmergencyModal onClose={() => setShowEmergencyModal(false)} onSubmit={handleTriggerEmergency} />}
        {showAlertPopup && <AlertPopup alert={showAlertPopup} onAcknowledge={() => handleAcknowledgeAlert(showAlertPopup.alert_id)} />}
        {showCreateTask && <CreateTaskModal staff={staff} onClose={() => setShowCreateTask(false)} onSubmit={(t) => { setTasks(prev => [t, ...prev]); setShowCreateTask(false); }} />}
      </div>
    </div>
  );
};

// ============================================================================
// REUSABLE COMPONENTS
// ============================================================================
const Badge = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
  <span className={`inline-block px-2 py-0.5 text-[11px] font-semibold rounded uppercase tracking-wide ${className}`}>{children}</span>
);

const StatCard = ({ icon, value, label, color }: { icon: React.ReactNode; value: number | string; label: string; color?: string }) => (
  <div className="bg-card rounded-lg shadow-sm border p-4 sm:p-5 flex items-center gap-4">
    <div className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center shrink-0 ${color || "bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400"}`}>{icon}</div>
    <div><div className="text-xl sm:text-2xl font-bold text-foreground tabular-nums">{value}</div><div className="text-[10px] sm:text-xs text-muted-foreground uppercase tracking-wide">{label}</div></div>
  </div>
);

// ============================================================================
// GENERIC CRUD TABLE WITH SEARCH, PAGINATION, INLINE EDIT, ADD, DELETE
// ============================================================================
interface ColDef { key: string; label: string; type?: string; readonly?: boolean; }

function CrudTableView<T extends Record<string, any>>({ title, data, setData, columns, idKey }: { title: string; data: T[]; setData: React.Dispatch<React.SetStateAction<T[]>>; columns: ColDef[]; idKey: string }) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [editingId, setEditingId] = useState<any>(null);
  const [editRow, setEditRow] = useState<any>({});
  const [showAdd, setShowAdd] = useState(false);
  const [newRow, setNewRow] = useState<any>({});
  const perPage = 10;

  const filtered = useMemo(() => {
    if (!search) return data;
    const s = search.toLowerCase();
    return data.filter(row => columns.some(c => String(row[c.key] ?? "").toLowerCase().includes(s)));
  }, [data, search, columns]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const paged = filtered.slice((page - 1) * perPage, page * perPage);

  const startEdit = (row: T) => { setEditingId(row[idKey]); setEditRow({ ...row }); };
  const saveEdit = () => { setData(prev => prev.map(r => r[idKey] === editingId ? { ...r, ...editRow } : r)); setEditingId(null); };
  const deleteRow = (id: any) => { setData(prev => prev.filter(r => r[idKey] !== id)); };
  const addRow = () => {
    const maxId = data.reduce((max, r) => Math.max(max, r[idKey] || 0), 0);
    const row = { ...newRow, [idKey]: maxId + 1 } as T;
    setData(prev => [...prev, row]);
    setNewRow({});
    setShowAdd(false);
  };

  return (
    <>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-5">
        <h2 className="text-lg font-bold text-foreground">{title} <span className="text-sm font-normal text-muted-foreground">({filtered.length})</span></h2>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:flex-initial">
            <Search className="absolute left-2.5 top-2.5 w-4 h-4 text-muted-foreground" />
            <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Search..." className="w-full sm:w-60 pl-9 pr-3 py-2 rounded-md border bg-background text-sm" />
          </div>
          <button onClick={() => setShowAdd(true)} className="flex items-center gap-1.5 px-3 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 whitespace-nowrap">
            <Plus className="w-4 h-4" />Add
          </button>
        </div>
      </div>

      <div className="bg-card rounded-lg shadow-sm border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b bg-muted/50">
              {columns.map(c => <th key={c.key} className="text-left px-3 sm:px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase whitespace-nowrap">{c.label}</th>)}
              <th className="px-3 sm:px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase w-24">Actions</th>
            </tr></thead>
            <tbody>
              {paged.map(row => (
                <tr key={row[idKey]} className="border-b hover:bg-accent/50">
                  {columns.map(c => (
                    <td key={c.key} className="px-3 sm:px-4 py-2.5">
                      {editingId === row[idKey] && !c.readonly ? (
                        <input type={c.type || "text"} value={editRow[c.key] ?? ""} onChange={e => setEditRow((prev: any) => ({ ...prev, [c.key]: e.target.value }))}
                          className="w-full min-w-[80px] px-2 py-1 rounded border bg-background text-sm" />
                      ) : (
                        <span className={c.key === "status" ? `inline-block px-2 py-0.5 text-[11px] font-semibold rounded ${BILL_STATUS[row[c.key]] || TASK_STATUS_COLORS[row[c.key]] || PRIORITY_COLORS[row[c.key]] || ""}` : ""}>
                          {row[c.key] ?? "-"}
                        </span>
                      )}
                    </td>
                  ))}
                  <td className="px-3 sm:px-4 py-2.5">
                    <div className="flex gap-1">
                      {editingId === row[idKey] ? (
                        <>
                          <button onClick={saveEdit} className="p-1 rounded hover:bg-green-100 text-green-600"><Save className="w-3.5 h-3.5" /></button>
                          <button onClick={() => setEditingId(null)} className="p-1 rounded hover:bg-muted text-muted-foreground"><X className="w-3.5 h-3.5" /></button>
                        </>
                      ) : (
                        <>
                          <button onClick={() => startEdit(row)} className="p-1 rounded hover:bg-accent text-muted-foreground"><Edit2 className="w-3.5 h-3.5" /></button>
                          <button onClick={() => deleteRow(row[idKey])} className="p-1 rounded hover:bg-red-100 text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {paged.length === 0 && <tr><td colSpan={columns.length + 1} className="px-4 py-8 text-center text-muted-foreground">No records found</td></tr>}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t text-sm">
            <span className="text-muted-foreground">Page {page} of {totalPages}</span>
            <div className="flex gap-1">
              <button onClick={() => setPage(Math.max(1, page - 1))} disabled={page === 1} className="p-1.5 rounded border hover:bg-accent disabled:opacity-40"><ChevronLeft className="w-4 h-4" /></button>
              <button onClick={() => setPage(Math.min(totalPages, page + 1))} disabled={page === totalPages} className="p-1.5 rounded border hover:bg-accent disabled:opacity-40"><ChevronRight className="w-4 h-4" /></button>
            </div>
          </div>
        )}
      </div>

      {/* Add Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-card rounded-lg shadow-xl w-full max-w-lg p-6 max-h-[80vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-5"><h3 className="font-bold text-foreground">Add {title.slice(0, -1)}</h3><button onClick={() => setShowAdd(false)}><X className="w-5 h-5 text-muted-foreground" /></button></div>
            <div className="space-y-3">
              {columns.filter(c => !c.readonly).map(c => (
                <div key={c.key}><label className="text-xs font-medium text-muted-foreground uppercase block mb-1">{c.label}</label>
                  <input type={c.type || "text"} value={newRow[c.key] ?? ""} onChange={e => setNewRow((prev: any) => ({ ...prev, [c.key]: e.target.value }))} className="w-full rounded-md border bg-background px-3 py-2 text-sm" />
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <button onClick={() => setShowAdd(false)} className="px-4 py-2 rounded-md border text-sm">Cancel</button>
              <button onClick={addRow} className="px-4 py-2 rounded-md bg-primary text-primary-foreground text-sm font-medium">Add Record</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ============================================================================
// DASHBOARD VIEW
// ============================================================================
const DashboardView = ({ stats, myTasks, alerts, emergencies, staff, currentRole, onTaskAction, onAcknowledgeAlert, onTriggerEmergency, onAcceptEmergency }: any) => (
  <>
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
      <StatCard icon={<AlertTriangle className="w-5 h-5" />} value={stats.active_emergencies} label="Emergencies" color="bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400" />
      <StatCard icon={<ClipboardList className="w-5 h-5" />} value={stats.pending_tasks} label="Pending Tasks" color="bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400" />
      <StatCard icon={<UserCheck className="w-5 h-5" />} value={stats.available_staff} label="Available Staff" color="bg-green-50 text-green-600 dark:bg-green-900/30 dark:text-green-400" />
      <StatCard icon={<Bell className="w-5 h-5" />} value={stats.active_alerts} label="Active Alerts" color="bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400" />
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <div className="bg-card rounded-lg shadow-sm border overflow-hidden">
        <div className="px-5 py-4 border-b"><h3 className="font-semibold text-sm flex items-center gap-2"><ClipboardList className="w-4 h-4 text-primary" />My Tasks</h3></div>
        <div className="divide-y">
          {myTasks.slice(0, 5).map((t: Task) => (
            <div key={t.task_id} className="px-5 py-3 flex items-center justify-between gap-2">
              <div className="min-w-0"><div className="font-medium text-sm text-foreground truncate">{t.title}</div><div className="text-xs text-muted-foreground mt-0.5">{t.patient_name} · {t.department}</div></div>
              <div className="flex items-center gap-2 shrink-0">
                <Badge className={PRIORITY_COLORS[t.priority]}>{t.priority}</Badge>
                {t.status === "pending" && <button onClick={() => onTaskAction(t.task_id, "in_progress")} className="text-xs px-2 py-1 bg-primary text-primary-foreground rounded font-medium">Start</button>}
                {t.status === "in_progress" && <button onClick={() => onTaskAction(t.task_id, "completed")} className="text-xs px-2 py-1 bg-green-600 text-white rounded font-medium">Done</button>}
              </div>
            </div>
          ))}
          {myTasks.length === 0 && <div className="px-5 py-8 text-center text-muted-foreground text-sm">No active tasks</div>}
        </div>
      </div>
      <div className="bg-card rounded-lg shadow-sm border overflow-hidden">
        <div className="px-5 py-4 border-b"><h3 className="font-semibold text-sm flex items-center gap-2"><Bell className="w-4 h-4 text-amber-500" />Active Alerts</h3></div>
        <div className="p-4 space-y-3">
          {alerts.map((a: Alert) => (
            <div key={a.alert_id} className={`rounded-lg p-4 border-l-4 ${a.priority === "critical" ? "border-l-red-500 bg-red-50 dark:bg-red-900/20" : a.priority === "high" ? "border-l-amber-500 bg-amber-50 dark:bg-amber-900/20" : "border-l-blue-500 bg-blue-50 dark:bg-blue-900/20"}`}>
              <Badge className={a.priority === "critical" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"}>{a.priority}</Badge>
              <h4 className="font-semibold text-sm mt-2 text-foreground">{a.title}</h4>
              <p className="text-xs text-muted-foreground mt-1">{a.message.slice(0, 100)}</p>
              <button onClick={() => onAcknowledgeAlert(a.alert_id)} className="mt-3 text-xs px-3 py-1 bg-primary text-primary-foreground rounded font-medium">Acknowledge</button>
            </div>
          ))}
          {alerts.length === 0 && <div className="py-6 text-center text-muted-foreground text-sm">No active alerts</div>}
        </div>
      </div>
    </div>
    {emergencies.length > 0 && (
      <div className="mt-5 bg-card rounded-lg shadow-sm border-2 border-red-400 overflow-hidden">
        <div className="px-5 py-4 border-b bg-red-50 dark:bg-red-900/20 flex items-center gap-2"><Radio className="w-4 h-4 text-red-600" /><h3 className="font-semibold text-sm text-red-700 dark:text-red-400">Active Emergencies</h3></div>
        <div className="p-4 space-y-3">
          {emergencies.map((e: Emergency) => (
            <div key={e.emergency_id} className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4 border-l-4 border-l-red-500">
              <h4 className="font-semibold text-foreground">🚨 {e.description.slice(0, 80)}</h4>
              <p className="text-xs text-muted-foreground mt-1">Location: {e.location}</p>
              {["doctor", "senior_doctor", "hod"].includes(currentRole) && <button onClick={() => onAcceptEmergency(e.emergency_id)} className="mt-3 text-xs px-3 py-1.5 bg-red-600 text-white rounded font-semibold">Accept Emergency</button>}
            </div>
          ))}
        </div>
      </div>
    )}
  </>
);

// ============================================================================
// TASKS VIEW
// ============================================================================
const TasksView = ({ tasks, staff, onTaskAction, onShowCreate }: any) => {
  const [search, setSearch] = useState("");
  const filtered = tasks.filter((t: Task) => !search || t.title.toLowerCase().includes(search.toLowerCase()) || t.patient_name.toLowerCase().includes(search.toLowerCase()));
  return (
    <>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-5">
        <h2 className="text-lg font-bold text-foreground">Tasks</h2>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:flex-initial"><Search className="absolute left-2.5 top-2.5 w-4 h-4 text-muted-foreground" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search tasks..." className="w-full sm:w-60 pl-9 pr-3 py-2 rounded-md border bg-background text-sm" /></div>
          <button onClick={onShowCreate} className="flex items-center gap-1.5 px-3 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 whitespace-nowrap"><Plus className="w-4 h-4" />Create</button>
        </div>
      </div>
      <div className="bg-card rounded-lg shadow-sm border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b bg-muted/50">
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Task</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Priority</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase hidden sm:table-cell">Assigned</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Status</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Actions</th>
            </tr></thead>
            <tbody>
              {filtered.map((t: Task) => (
                <tr key={t.task_id} className="border-b hover:bg-accent/50">
                  <td className="px-4 py-3"><div className="font-medium">{t.title.slice(0, 40)}</div><div className="text-xs text-muted-foreground">{t.patient_name}</div></td>
                  <td className="px-4 py-3"><Badge className={PRIORITY_COLORS[t.priority]}>{t.priority}</Badge></td>
                  <td className="px-4 py-3 text-muted-foreground hidden sm:table-cell">{staff.find((s: StaffMember) => s.id === t.assigned_user_id)?.display_name || "-"}</td>
                  <td className="px-4 py-3"><Badge className={TASK_STATUS_COLORS[t.status]}>{t.status.replace("_", " ")}</Badge></td>
                  <td className="px-4 py-3">
                    {t.status === "pending" && <button onClick={() => onTaskAction(t.task_id, "in_progress")} className="text-xs px-2 py-1 bg-primary text-primary-foreground rounded">Start</button>}
                    {t.status === "in_progress" && <button onClick={() => onTaskAction(t.task_id, "completed")} className="text-xs px-2 py-1 bg-green-600 text-white rounded">Complete</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};

// ============================================================================
// TEAM VIEW
// ============================================================================
const TeamView = ({ staff }: { staff: StaffMember[] }) => {
  const counts = { available: staff.filter(s => s.status === "available").length, busy: staff.filter(s => s.status === "busy").length, break: staff.filter(s => s.status === "break").length, offline: staff.filter(s => s.status === "offline").length };
  return (
    <>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
        <StatCard icon={<CheckCircle className="w-5 h-5" />} value={counts.available} label="Available" color="bg-green-50 text-green-600 dark:bg-green-900/30 dark:text-green-400" />
        <StatCard icon={<X className="w-5 h-5" />} value={counts.busy} label="Busy" color="bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400" />
        <StatCard icon={<Coffee className="w-5 h-5" />} value={counts.break} label="On Break" color="bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400" />
        <StatCard icon={<User className="w-5 h-5" />} value={counts.offline} label="Offline" color="bg-muted text-muted-foreground" />
      </div>
      <div className="bg-card rounded-lg shadow-sm border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b bg-muted/50"><th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Name</th><th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Role</th><th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase hidden sm:table-cell">Dept</th><th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Status</th><th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase hidden sm:table-cell">Tasks</th><th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase hidden md:table-cell">Current</th></tr></thead>
            <tbody>
              {staff.map(s => (
                <tr key={s.id} className="border-b hover:bg-accent/50">
                  <td className="px-4 py-3 font-medium">{s.display_name}</td>
                  <td className="px-4 py-3 text-muted-foreground">{ROLE_LABELS[s.role]}</td>
                  <td className="px-4 py-3 text-muted-foreground hidden sm:table-cell">{s.department}</td>
                  <td className="px-4 py-3"><Badge className={STATUS_COLORS[s.status]}>{s.status}</Badge></td>
                  <td className="px-4 py-3 tabular-nums hidden sm:table-cell">{s.active_tasks}</td>
                  <td className="px-4 py-3 text-muted-foreground text-xs hidden md:table-cell">{s.current_task || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};

// ============================================================================
// ADMIN TABLES (raw table viewer)
// ============================================================================
const AdminTablesView = () => {
  const tables = ["users", "patients", "doctors", "appointments", "prescriptions", "bills", "medicines", "hos_tasks", "hos_alerts", "hos_emergencies", "api_logs", "audit_logs"];
  const [selected, setSelected] = useState("");
  return (
    <div>
      <h2 className="text-lg font-bold mb-5 text-foreground">Database Tables</h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 mb-6">
        {tables.map(t => (
          <button key={t} onClick={() => setSelected(t)} className={`p-3 rounded-lg border text-left transition-colors ${selected === t ? "bg-primary text-primary-foreground" : "bg-card hover:bg-accent"}`}>
            <Table2 className="w-4 h-4 mb-1" /><div className="text-sm font-medium">{t}</div>
          </button>
        ))}
      </div>
      {selected && <div className="bg-card rounded-lg shadow-sm border p-6 text-center text-muted-foreground">
        <Database className="w-8 h-8 mx-auto mb-3 text-muted-foreground" />
        <p className="font-medium text-foreground mb-1">Table: {selected}</p>
        <p className="text-sm">Connect to production server to view live data.<br />This demo shows table structure only.</p>
      </div>}
    </div>
  );
};

// ============================================================================
// ADMIN CONFIG
// ============================================================================
const AdminConfigView = () => {
  const [config, setConfig] = useState({ db_host: "localhost", db_name: "medivault", db_user: "", db_password: "", mode: "fallback" });
  return (
    <div className="max-w-2xl">
      <h2 className="text-lg font-bold mb-5 text-foreground">System Configuration</h2>
      <div className="bg-card rounded-lg shadow-sm border p-6 space-y-5">
        <div className="flex items-center gap-3 p-3 rounded-lg bg-amber-50 dark:bg-amber-900/20 text-amber-800 dark:text-amber-300 text-sm"><Server className="w-5 h-5 shrink-0" />Current Mode: <strong>DEMO (Fallback)</strong></div>
        <div className="space-y-4">
          <div><label className="text-xs font-medium text-muted-foreground uppercase block mb-1">Database Host</label><input value={config.db_host} onChange={e => setConfig(p => ({ ...p, db_host: e.target.value }))} className="w-full rounded-md border bg-background px-3 py-2 text-sm" /></div>
          <div><label className="text-xs font-medium text-muted-foreground uppercase block mb-1">Database Name</label><input value={config.db_name} onChange={e => setConfig(p => ({ ...p, db_name: e.target.value }))} className="w-full rounded-md border bg-background px-3 py-2 text-sm" /></div>
          <div><label className="text-xs font-medium text-muted-foreground uppercase block mb-1">Database User</label><input value={config.db_user} onChange={e => setConfig(p => ({ ...p, db_user: e.target.value }))} className="w-full rounded-md border bg-background px-3 py-2 text-sm" /></div>
          <div><label className="text-xs font-medium text-muted-foreground uppercase block mb-1">Database Password</label><input type="password" value={config.db_password} onChange={e => setConfig(p => ({ ...p, db_password: e.target.value }))} className="w-full rounded-md border bg-background px-3 py-2 text-sm" /></div>
        </div>
        <div className="flex gap-3">
          <button className="flex items-center gap-1.5 px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90"><Save className="w-4 h-4" />Save Config</button>
          <button className="flex items-center gap-1.5 px-4 py-2 border rounded-md text-sm font-medium hover:bg-accent"><RefreshCw className="w-4 h-4" />Test Connection</button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// API TESTING DASHBOARD
// ============================================================================
const ApiTestingView = () => {
  const [results, setResults] = useState<Record<string, { passed: boolean; status: number; body: any; time: number } | null>>({});
  const [running, setRunning] = useState<string | null>(null);

  const runTest = async (tc: TestCase) => {
    setRunning(tc.id);
    const start = performance.now();
    // Demo simulation
    await new Promise(r => setTimeout(r, 300 + Math.random() * 500));
    const time = Math.round(performance.now() - start);
    const mockPass = tc.expected_status === 200;
    const mockBody = mockPass ? { status: "success", data: [], application: "MediVault HOS", database: "connected" } : { status: "error", message: tc.expected_status === 401 ? "API key missing or invalid" : "Error", code: tc.expected_status };
    const passed = tc.expected_fields.every(f => f in mockBody);
    setResults(prev => ({ ...prev, [tc.id]: { passed, status: tc.expected_status, body: mockBody, time } }));
    setRunning(null);
  };

  const runAll = async () => {
    for (const tc of DEMO_TEST_CASES) await runTest(tc);
  };

  const passCount = Object.values(results).filter(r => r?.passed).length;
  const failCount = Object.values(results).filter(r => r && !r.passed).length;

  return (
    <div>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-5">
        <h2 className="text-lg font-bold text-foreground">API Testing Dashboard</h2>
        <div className="flex items-center gap-3">
          {Object.keys(results).length > 0 && <div className="flex gap-2 text-sm"><span className="text-green-600 font-semibold">✅ {passCount} passed</span><span className="text-red-600 font-semibold">❌ {failCount} failed</span></div>}
          <button onClick={runAll} disabled={!!running} className="flex items-center gap-1.5 px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 disabled:opacity-50"><Play className="w-4 h-4" />Run All Tests</button>
        </div>
      </div>
      <div className="space-y-3">
        {DEMO_TEST_CASES.map(tc => {
          const r = results[tc.id];
          return (
            <div key={tc.id} className="bg-card rounded-lg shadow-sm border p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${!r ? "bg-muted text-muted-foreground" : r.passed ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>
                    {!r ? "?" : r.passed ? "✅" : "❌"}
                  </span>
                  <div className="min-w-0">
                    <div className="font-medium text-sm text-foreground">{tc.name}</div>
                    <div className="text-xs text-muted-foreground font-mono">{tc.method} {tc.endpoint}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {r && <span className="text-xs text-muted-foreground tabular-nums">{r.time}ms</span>}
                  <Badge className={`${tc.expected_status < 300 ? "bg-green-100 text-green-800" : tc.expected_status < 500 ? "bg-amber-100 text-amber-800" : "bg-red-100 text-red-800"}`}>Expected: {tc.expected_status}</Badge>
                  <button onClick={() => runTest(tc)} disabled={!!running} className="p-1.5 rounded border hover:bg-accent disabled:opacity-50"><Play className="w-3.5 h-3.5" /></button>
                </div>
              </div>
              {r && (
                <div className={`mt-3 p-3 rounded text-xs font-mono overflow-x-auto ${r.passed ? "bg-green-50 dark:bg-green-900/20" : "bg-red-50 dark:bg-red-900/20"}`}>
                  <pre className="whitespace-pre-wrap">{JSON.stringify(r.body, null, 2)}</pre>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// ADMIN LOGS
// ============================================================================
const AdminLogsView = () => {
  const logs = [
    "[2026-03-19 08:00:01] [INFO] System initialized — mode: fallback",
    "[2026-03-19 08:00:01] [WARN] MySQL credentials missing, using SQLite",
    "[2026-03-19 08:00:02] [INFO] Sample data seeded successfully",
    "[2026-03-19 08:00:02] [INFO] HOS demo data seeded",
    "[2026-03-19 08:00:03] [INFO] Admin user verified",
    "[2026-03-19 08:45:00] [ALERT] Emergency triggered: Cardiac arrest - ICU-1",
    "[2026-03-19 08:45:01] [INFO] Alert broadcast to all roles",
    "[2026-03-19 09:00:00] [INFO] Task created: Check vitals - Rajesh Kumar",
    "[2026-03-19 09:30:00] [WARN] Task overdue: vitals check (task_id=1)",
    "[2026-03-19 09:30:01] [INFO] Escalation alert created for nurse role",
  ];
  return (
    <div>
      <h2 className="text-lg font-bold mb-5 text-foreground">System Logs</h2>
      <div className="bg-card rounded-lg shadow-sm border overflow-hidden">
        <div className="bg-[hsl(222,47%,11%)] text-green-400 p-4 font-mono text-xs leading-relaxed max-h-[600px] overflow-y-auto">
          {logs.map((l, i) => <div key={i} className={l.includes("[WARN]") || l.includes("[ALERT]") ? "text-amber-400" : l.includes("[ERROR]") ? "text-red-400" : ""}>{l}</div>)}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// MODALS
// ============================================================================
const EmergencyModal = ({ onClose, onSubmit }: { onClose: () => void; onSubmit: (desc: string, loc: string) => void }) => {
  const [desc, setDesc] = useState("");
  const [loc, setLoc] = useState("");
  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div className="bg-card rounded-lg shadow-xl w-full max-w-md p-6">
        <div className="flex justify-between items-center mb-5"><h3 className="font-bold text-destructive flex items-center gap-2"><AlertTriangle className="w-5 h-5" />Trigger Emergency</h3><button onClick={onClose}><X className="w-5 h-5 text-muted-foreground" /></button></div>
        <div className="space-y-4">
          <div><label className="text-xs font-medium text-muted-foreground uppercase block mb-1">Description *</label><textarea value={desc} onChange={e => setDesc(e.target.value)} rows={3} className="w-full rounded-md border bg-background px-3 py-2 text-sm" placeholder="Describe the emergency..." /></div>
          <div><label className="text-xs font-medium text-muted-foreground uppercase block mb-1">Location</label><input value={loc} onChange={e => setLoc(e.target.value)} className="w-full rounded-md border bg-background px-3 py-2 text-sm" placeholder="e.g. ICU-1, Ward-A" /></div>
        </div>
        <div className="flex justify-end gap-2 mt-6">
          <button onClick={onClose} className="px-4 py-2 rounded-md border text-sm">Cancel</button>
          <button onClick={() => desc && onSubmit(desc, loc)} disabled={!desc} className="px-4 py-2 rounded-md bg-destructive text-destructive-foreground text-sm font-semibold disabled:opacity-50">🚨 Trigger Emergency</button>
        </div>
      </div>
    </div>
  );
};

const AlertPopup = ({ alert, onAcknowledge }: { alert: Alert; onAcknowledge: () => void }) => (
  <div className="fixed inset-0 z-[60] bg-black/70 flex items-center justify-center p-4">
    <div className={`bg-card rounded-lg shadow-2xl w-full max-w-sm p-6 border-t-4 ${alert.priority === "critical" ? "border-t-red-500" : "border-t-amber-500"}`}>
      <div className="text-center">
        <div className={`w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center ${alert.priority === "critical" ? "bg-red-100 dark:bg-red-900/30" : "bg-amber-100 dark:bg-amber-900/30"}`}>
          <AlertTriangle className={`w-8 h-8 ${alert.priority === "critical" ? "text-red-600" : "text-amber-600"}`} />
        </div>
        <Badge className={alert.priority === "critical" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"}>{alert.priority}</Badge>
        <h3 className="font-bold text-foreground mt-3 text-lg">{alert.title}</h3>
        <p className="text-sm text-muted-foreground mt-2">{alert.message}</p>
        <button onClick={onAcknowledge} className={`mt-6 w-full py-2.5 rounded-md text-sm font-semibold text-white ${alert.priority === "critical" ? "bg-red-600 hover:bg-red-700" : "bg-amber-600 hover:bg-amber-700"}`}>Acknowledge</button>
      </div>
    </div>
  </div>
);

const CreateTaskModal = ({ staff, onClose, onSubmit }: { staff: StaffMember[]; onClose: () => void; onSubmit: (t: Task) => void }) => {
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<Priority>("op");
  const [assignedTo, setAssignedTo] = useState(0);
  const submit = () => {
    if (!title) return;
    onSubmit({ task_id: Date.now(), title, description: "", priority, status: "pending", assigned_user_id: assignedTo || staff.find(s => s.status === "available")?.id || staff[0]?.id || 0, patient_name: "", department: "", scheduled_time: new Date().toISOString(), duration_minutes: 30 });
  };
  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div className="bg-card rounded-lg shadow-xl w-full max-w-md p-6">
        <div className="flex justify-between items-center mb-5"><h3 className="font-bold text-foreground">Create Task</h3><button onClick={onClose}><X className="w-5 h-5 text-muted-foreground" /></button></div>
        <div className="space-y-4">
          <div><label className="text-xs font-medium text-muted-foreground uppercase block mb-1">Title *</label><input value={title} onChange={e => setTitle(e.target.value)} className="w-full rounded-md border bg-background px-3 py-2 text-sm" /></div>
          <div><label className="text-xs font-medium text-muted-foreground uppercase block mb-1">Priority</label>
            <select value={priority} onChange={e => setPriority(e.target.value as Priority)} className="w-full rounded-md border bg-background px-3 py-2 text-sm">
              <option value="op">OP</option><option value="inpatient">Inpatient</option><option value="icu">ICU</option><option value="emergency">Emergency</option>
            </select>
          </div>
          <div><label className="text-xs font-medium text-muted-foreground uppercase block mb-1">Assign To</label>
            <select value={assignedTo} onChange={e => setAssignedTo(Number(e.target.value))} className="w-full rounded-md border bg-background px-3 py-2 text-sm">
              <option value={0}>Auto-assign</option>
              {staff.map(s => <option key={s.id} value={s.id}>{s.display_name} ({ROLE_LABELS[s.role]})</option>)}
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-6">
          <button onClick={onClose} className="px-4 py-2 rounded-md border text-sm">Cancel</button>
          <button onClick={submit} disabled={!title} className="px-4 py-2 rounded-md bg-primary text-primary-foreground text-sm font-medium disabled:opacity-50">Create</button>
        </div>
      </div>
    </div>
  );
};

export default HOSDashboard;
