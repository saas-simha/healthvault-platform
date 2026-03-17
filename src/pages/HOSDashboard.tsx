import { useState, useEffect, useCallback } from "react";
import {
  Activity, AlertTriangle, Bell, CheckCircle, ChevronRight, Clock,
  Coffee, LogOut, Menu, Moon, Plus, Shield, Sun, User, Users,
  X, Zap, ClipboardList, UserCheck, Radio
} from "lucide-react";

// ============================================================================
// TYPES
// ============================================================================
type Role = "nurse" | "dmo" | "doctor" | "senior_doctor" | "hod" | "admin";
type StaffStatus = "available" | "busy" | "break" | "offline";
type Priority = "emergency" | "icu" | "inpatient" | "op";
type TaskStatus = "pending" | "in_progress" | "completed" | "missed" | "escalated";
type AlertPriority = "critical" | "high" | "normal" | "low";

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
  { task_id: 1, title: "Check vitals - Rajesh Kumar", description: "Routine BP and sugar check", priority: "inpatient", status: "in_progress", assigned_user_id: 2, patient_name: "Rajesh Kumar", department: "General", scheduled_time: "2026-03-17T09:00", duration_minutes: 15 },
  { task_id: 2, title: "ECG Report - Amit Patel", description: "Urgent ECG needed for ICU patient", priority: "icu", status: "pending", assigned_user_id: 5, patient_name: "Amit Patel", department: "Cardiology", scheduled_time: "2026-03-17T10:00", duration_minutes: 30 },
  { task_id: 3, title: "Administer medication - Ward B", description: "Evening medication round", priority: "inpatient", status: "pending", assigned_user_id: 2, patient_name: "Mohammed Ali", department: "General", scheduled_time: "2026-03-17T11:00", duration_minutes: 45 },
  { task_id: 4, title: "Post-op follow up", description: "Check surgical wound", priority: "inpatient", status: "completed", assigned_user_id: 7, patient_name: "Rajesh Kumar", department: "Orthopedics", scheduled_time: "2026-03-17T06:00", duration_minutes: 20 },
  { task_id: 5, title: "Discharge clearance - Sunita Devi", description: "Final check before discharge", priority: "op", status: "pending", assigned_user_id: 5, patient_name: "Sunita Devi", department: "General", scheduled_time: "2026-03-17T14:00", duration_minutes: 15 },
];

const DEMO_ALERTS: Alert[] = [
  { alert_id: 1, alert_type: "emergency", title: "🚨 Code Blue - ICU-1", message: "Patient Amit Patel showing cardiac distress. Immediate response required.", priority: "critical", status: "active", created_at: "2026-03-17T08:45:00" },
  { alert_id: 2, alert_type: "task_missed", title: "Missed: Vitals check overdue", message: "Vitals check for Rajesh Kumar is 30min overdue", priority: "high", status: "active", created_at: "2026-03-17T09:30:00" },
  { alert_id: 3, alert_type: "info", title: "Shift change at 20:00", message: "Evening shift handover starting. Please prepare handover notes.", priority: "normal", status: "active", created_at: "2026-03-17T07:00:00" },
];

const DEMO_EMERGENCIES: Emergency[] = [
  { emergency_id: 1, description: "Cardiac arrest - immediate response needed", location: "ICU-1", status: "active", patient_name: "Amit Patel", created_at: "2026-03-17T08:45:00" },
];

const ROLE_LABELS: Record<Role, string> = {
  nurse: "Nurse", dmo: "DMO", doctor: "Doctor",
  senior_doctor: "Senior Doctor", hod: "HOD", admin: "Admin"
};

const PRIORITY_COLORS: Record<Priority, string> = {
  emergency: "bg-red-100 text-red-800",
  icu: "bg-amber-100 text-amber-800",
  inpatient: "bg-blue-100 text-blue-800",
  op: "bg-green-100 text-green-800"
};

const STATUS_COLORS: Record<StaffStatus, string> = {
  available: "bg-green-100 text-green-800",
  busy: "bg-red-100 text-red-800",
  break: "bg-amber-100 text-amber-800",
  offline: "bg-muted text-muted-foreground"
};

const TASK_STATUS_COLORS: Record<TaskStatus, string> = {
  pending: "bg-amber-100 text-amber-800",
  in_progress: "bg-blue-100 text-blue-800",
  completed: "bg-green-100 text-green-800",
  missed: "bg-red-100 text-red-800",
  escalated: "bg-pink-100 text-pink-800"
};

// ============================================================================
// COMPONENT
// ============================================================================
const HOSDashboard = () => {
  const [currentUser, setCurrentUser] = useState<StaffMember | null>(null);
  const [currentRole, setCurrentRole] = useState<Role>("admin");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  const [activeView, setActiveView] = useState("dashboard");

  // State
  const [staff, setStaff] = useState<StaffMember[]>(DEMO_STAFF);
  const [tasks, setTasks] = useState<Task[]>(DEMO_TASKS);
  const [alerts, setAlerts] = useState<Alert[]>(DEMO_ALERTS);
  const [emergencies, setEmergencies] = useState<Emergency[]>(DEMO_EMERGENCIES);

  // Modals
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);
  const [showAlertPopup, setShowAlertPopup] = useState<Alert | null>(null);
  const [showCreateTask, setShowCreateTask] = useState(false);

  // Auto-show critical alerts
  useEffect(() => {
    if (isLoggedIn && alerts.length > 0) {
      const critical = alerts.find(a => a.priority === "critical" && a.status === "active");
      if (critical && !showAlertPopup) {
        setTimeout(() => setShowAlertPopup(critical), 1000);
      }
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
    if (newStatus === "in_progress") {
      setStaff(prev => prev.map(s => s.id === tasks.find(t => t.task_id === taskId)?.assigned_user_id ? { ...s, status: "busy" as StaffStatus } : s));
    }
    if (newStatus === "completed") {
      setStaff(prev => prev.map(s => s.id === tasks.find(t => t.task_id === taskId)?.assigned_user_id ? { ...s, status: "available" as StaffStatus } : s));
    }
  };

  const handleAcknowledgeAlert = (alertId: number) => {
    setAlerts(prev => prev.map(a => a.alert_id === alertId ? { ...a, status: "acknowledged" } : a));
    if (showAlertPopup?.alert_id === alertId) setShowAlertPopup(null);
  };

  const handleTriggerEmergency = (desc: string, location: string) => {
    const newEmergency: Emergency = {
      emergency_id: emergencies.length + 2,
      description: desc, location, status: "active",
      patient_name: "Unknown", created_at: new Date().toISOString()
    };
    setEmergencies(prev => [newEmergency, ...prev]);
    const newAlert: Alert = {
      alert_id: alerts.length + 10,
      alert_type: "emergency",
      title: `🚨 EMERGENCY: ${desc.slice(0, 50)}`,
      message: `Location: ${location}. All doctors notified.`,
      priority: "critical", status: "active",
      created_at: new Date().toISOString()
    };
    setAlerts(prev => [newAlert, ...prev]);
    setShowEmergencyModal(false);
    setShowAlertPopup(newAlert);
  };

  const activeAlerts = alerts.filter(a => a.status === "active");
  const myTasks = currentRole === "admin" ? tasks : tasks.filter(t => t.assigned_user_id === currentUser?.id);
  const pendingTasks = tasks.filter(t => t.status === "pending" || t.status === "in_progress");

  // LOGIN SCREEN
  if (!isLoggedIn) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${darkMode ? "dark bg-[#0f172a]" : "bg-secondary"}`}>
        <div className="w-full max-w-md p-6">
          <div className="bg-card rounded-lg shadow-lg p-8 border">
            <div className="text-center mb-8">
              <Shield className="w-10 h-10 text-primary mx-auto mb-3" />
              <h1 className="text-2xl font-bold text-foreground">MediVault <span className="text-primary text-sm font-semibold">HOS</span></h1>
              <p className="text-muted-foreground text-sm mt-1">Hospital Operating System</p>
              <div className="mt-2 inline-flex items-center gap-1 px-2 py-1 bg-amber-100 text-amber-800 rounded text-xs font-semibold">
                🚧 DEMO MODE
              </div>
            </div>
            <p className="text-sm text-muted-foreground mb-4 text-center">Select role to login:</p>
            <div className="grid grid-cols-2 gap-3">
              {(["admin", "nurse", "dmo", "doctor", "senior_doctor", "hod"] as Role[]).map(role => (
                <button key={role} onClick={() => handleLogin(role)}
                  className="p-3 rounded-lg border bg-card hover:bg-accent transition-colors text-left">
                  <div className="font-semibold text-sm text-foreground">{ROLE_LABELS[role]}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    {role === "admin" ? "admin / admin123" :
                     DEMO_STAFF.find(s => s.role === role)?.username || role}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${darkMode ? "dark" : ""}`}>
      <div className="flex min-h-screen bg-background">
        {/* Sidebar */}
        <aside className={`fixed inset-y-0 left-0 z-40 w-60 bg-[#0f172a] text-white flex flex-col transition-transform duration-200 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0`}>
          <div className="flex items-center gap-2.5 px-5 py-5 border-b border-white/10">
            <Shield className="w-5 h-5 text-blue-400" />
            <span className="font-bold text-lg">MediVault</span>
          </div>
          <nav className="flex-1 py-3 px-2 overflow-y-auto">
            <div className="px-3 mb-1 mt-1"><span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Hospital OS</span></div>
            <SidebarItem icon={<Activity className="w-4 h-4" />} label="HOS Dashboard" active={activeView === "dashboard"} onClick={() => setActiveView("dashboard")} />
            <SidebarItem icon={<ClipboardList className="w-4 h-4" />} label="Tasks" active={activeView === "tasks"} onClick={() => setActiveView("tasks")} />
            <SidebarItem icon={<Users className="w-4 h-4" />} label="Team" active={activeView === "team"} onClick={() => setActiveView("team")} />
            <div className="h-px bg-white/10 my-3 mx-3" />
            <div className="px-3 mb-1"><span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Management</span></div>
            <SidebarItem icon={<User className="w-4 h-4" />} label="Patients" active={activeView === "patients"} onClick={() => setActiveView("patients")} />
            <SidebarItem icon={<UserCheck className="w-4 h-4" />} label="Doctors" active={activeView === "doctors"} onClick={() => setActiveView("doctors")} />
          </nav>
          <div className="border-t border-white/10 p-2">
            <button onClick={() => { setIsLoggedIn(false); setCurrentUser(null); }} className="flex items-center gap-2.5 w-full px-3 py-2.5 rounded-md text-slate-400 hover:bg-white/5 hover:text-white text-sm">
              <LogOut className="w-4 h-4" /><span>Logout</span>
            </button>
          </div>
        </aside>

        {/* Main */}
        <main className="flex-1 lg:ml-60 flex flex-col min-h-screen">
          {/* Top bar */}
          <header className="sticky top-0 z-30 flex items-center gap-4 px-6 py-3 bg-card border-b shadow-sm">
            <button onClick={() => setSidebarOpen(!sidebarOpen)} className="lg:hidden"><Menu className="w-5 h-5" /></button>
            <h2 className="flex-1 font-semibold text-base text-foreground">
              {activeView === "dashboard" && "HOS Dashboard"}
              {activeView === "tasks" && "Task Management"}
              {activeView === "team" && "Team Availability"}
              {activeView === "patients" && "Patients"}
              {activeView === "doctors" && "Doctors"}
            </h2>
            <div className="flex items-center gap-3">
              <button onClick={() => setDarkMode(!darkMode)} className="p-2 rounded-md border hover:bg-accent">
                {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
              {activeAlerts.length > 0 && (
                <button onClick={() => setShowAlertPopup(activeAlerts[0])} className="relative p-2 rounded-md border hover:bg-accent">
                  <Bell className="w-4 h-4" />
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-destructive text-destructive-foreground text-[10px] font-bold rounded-full flex items-center justify-center">
                    {activeAlerts.length}
                  </span>
                </button>
              )}
              <span className={`text-xs font-semibold px-2 py-1 rounded ${STATUS_COLORS[currentUser?.status || "available"]}`}>
                {(currentUser?.status || "available").toUpperCase()}
              </span>
              <span className="text-sm text-muted-foreground">
                <span className="font-medium text-foreground">{currentUser?.display_name}</span>
                <span className="text-primary text-xs ml-1">({ROLE_LABELS[currentRole]})</span>
              </span>
            </div>
          </header>

          {/* Alert bar */}
          {activeAlerts.length > 0 && (
            <div className="bg-amber-50 border-b border-amber-200 px-6 py-2 flex items-center gap-3 text-sm text-amber-800 flex-wrap">
              <Bell className="w-4 h-4 text-amber-600" />
              <span className="font-medium">{activeAlerts.length} active alert(s)</span>
              {activeAlerts.slice(0, 2).map(a => (
                <span key={a.alert_id} className={`text-xs font-semibold px-2 py-0.5 rounded ${a.priority === "critical" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"}`}>
                  {a.title.slice(0, 35)}
                </span>
              ))}
            </div>
          )}

          <div className="flex-1 p-6 overflow-auto">
            {activeView === "dashboard" && <DashboardView
              stats={{ active_emergencies: emergencies.filter(e => e.status === "active").length, pending_tasks: pendingTasks.length, available_staff: staff.filter(s => s.status === "available").length, active_alerts: activeAlerts.length, total_patients: 10 }}
              myTasks={myTasks.filter(t => t.status !== "completed")}
              alerts={activeAlerts} emergencies={emergencies.filter(e => e.status === "active")}
              staff={staff} currentRole={currentRole}
              onTaskAction={handleTaskAction} onAcknowledgeAlert={handleAcknowledgeAlert}
              onTriggerEmergency={() => setShowEmergencyModal(true)}
              onAcceptEmergency={(eid) => setEmergencies(prev => prev.map(e => e.emergency_id === eid ? { ...e, status: "assigned" } : e))}
            />}
            {activeView === "tasks" && <TasksView tasks={currentRole === "admin" ? tasks : myTasks} staff={staff} onTaskAction={handleTaskAction} onShowCreate={() => setShowCreateTask(true)} />}
            {activeView === "team" && <TeamView staff={staff} />}
            {activeView === "patients" && <PlaceholderView title="Patients" desc="Patient management available on production server." />}
            {activeView === "doctors" && <PlaceholderView title="Doctors" desc="Doctor management available on production server." />}
          </div>
        </main>

        {/* Emergency FAB */}
        <button onClick={() => setShowEmergencyModal(true)}
          className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-destructive text-destructive-foreground shadow-lg hover:scale-105 transition-transform flex items-center justify-center"
          title="Trigger Emergency">
          <Plus className="w-6 h-6" />
        </button>

        {/* Emergency Modal */}
        {showEmergencyModal && <EmergencyModal onClose={() => setShowEmergencyModal(false)} onSubmit={handleTriggerEmergency} />}

        {/* Alert Popup */}
        {showAlertPopup && <AlertPopup alert={showAlertPopup} onAcknowledge={() => handleAcknowledgeAlert(showAlertPopup.alert_id)} />}

        {/* Create Task Modal */}
        {showCreateTask && <CreateTaskModal staff={staff} onClose={() => setShowCreateTask(false)} onSubmit={(t) => { setTasks(prev => [t, ...prev]); setShowCreateTask(false); }} />}
      </div>
    </div>
  );
};

// ============================================================================
// SUB-COMPONENTS
// ============================================================================

const SidebarItem = ({ icon, label, active, onClick }: { icon: React.ReactNode; label: string; active: boolean; onClick: () => void }) => (
  <button onClick={onClick} className={`flex items-center gap-2.5 w-full px-3 py-2 rounded-md text-sm font-medium mb-0.5 transition-colors ${active ? "bg-white/10 text-white border-l-2 border-blue-400" : "text-slate-400 hover:bg-white/5 hover:text-white border-l-2 border-transparent"}`}>
    {icon}<span>{label}</span>
  </button>
);

const StatCard = ({ icon, value, label, color }: { icon: React.ReactNode; value: number; label: string; color?: string }) => (
  <div className="bg-card rounded-lg shadow-sm border p-5 flex items-center gap-4">
    <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${color || "bg-blue-50 text-blue-600"}`}>{icon}</div>
    <div><div className="text-2xl font-bold text-foreground tabular-nums">{value}</div><div className="text-xs text-muted-foreground uppercase tracking-wide">{label}</div></div>
  </div>
);

const Badge = ({ children, className }: { children: React.ReactNode; className: string }) => (
  <span className={`inline-block px-2 py-0.5 text-[11px] font-semibold rounded uppercase tracking-wide ${className}`}>{children}</span>
);

// ============================================================================
// VIEWS
// ============================================================================

const DashboardView = ({ stats, myTasks, alerts, emergencies, staff, currentRole, onTaskAction, onAcknowledgeAlert, onTriggerEmergency, onAcceptEmergency }: any) => (
  <>
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      <StatCard icon={<AlertTriangle className="w-5 h-5" />} value={stats.active_emergencies} label="Active Emergencies" color="bg-red-50 text-red-600" />
      <StatCard icon={<ClipboardList className="w-5 h-5" />} value={stats.pending_tasks} label="Pending Tasks" color="bg-blue-50 text-blue-600" />
      <StatCard icon={<UserCheck className="w-5 h-5" />} value={stats.available_staff} label="Available Staff" color="bg-green-50 text-green-600" />
      <StatCard icon={<Bell className="w-5 h-5" />} value={stats.active_alerts} label="Active Alerts" color="bg-amber-50 text-amber-600" />
    </div>

    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* My Tasks */}
      <div className="bg-card rounded-lg shadow-sm border overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b">
          <h3 className="font-semibold text-sm flex items-center gap-2"><ClipboardList className="w-4 h-4 text-primary" />My Tasks</h3>
        </div>
        <div className="divide-y">
          {myTasks.slice(0, 5).map((t: Task) => (
            <div key={t.task_id} className="px-5 py-3 flex items-center justify-between">
              <div>
                <div className="font-medium text-sm text-foreground">{t.title.slice(0, 40)}</div>
                <div className="text-xs text-muted-foreground mt-0.5">{t.patient_name} · {t.department}</div>
              </div>
              <div className="flex items-center gap-2">
                <Badge className={PRIORITY_COLORS[t.priority]}>{t.priority}</Badge>
                {t.status === "pending" && <button onClick={() => onTaskAction(t.task_id, "in_progress")} className="text-xs px-2 py-1 bg-primary text-primary-foreground rounded font-medium">Start</button>}
                {t.status === "in_progress" && <button onClick={() => onTaskAction(t.task_id, "completed")} className="text-xs px-2 py-1 bg-green-600 text-white rounded font-medium">Done</button>}
              </div>
            </div>
          ))}
          {myTasks.length === 0 && <div className="px-5 py-8 text-center text-muted-foreground text-sm">No active tasks</div>}
        </div>
      </div>

      {/* Alerts */}
      <div className="bg-card rounded-lg shadow-sm border overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b">
          <h3 className="font-semibold text-sm flex items-center gap-2"><Bell className="w-4 h-4 text-amber-500" />Active Alerts</h3>
        </div>
        <div className="p-4 space-y-3">
          {alerts.map((a: Alert) => (
            <div key={a.alert_id} className={`rounded-lg p-4 border-l-4 ${a.priority === "critical" ? "border-l-red-500 bg-red-50" : a.priority === "high" ? "border-l-amber-500 bg-amber-50" : "border-l-blue-500 bg-blue-50"}`}>
              <div className="flex justify-between items-start">
                <Badge className={a.priority === "critical" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"}>{a.priority}</Badge>
                <span className="text-[11px] text-muted-foreground">{a.created_at?.split("T")[1]?.slice(0, 5)}</span>
              </div>
              <h4 className="font-semibold text-sm mt-2 text-foreground">{a.title}</h4>
              <p className="text-xs text-muted-foreground mt-1">{a.message.slice(0, 100)}</p>
              <button onClick={() => onAcknowledgeAlert(a.alert_id)} className="mt-3 text-xs px-3 py-1 bg-primary text-primary-foreground rounded font-medium">Acknowledge</button>
            </div>
          ))}
          {alerts.length === 0 && <div className="py-6 text-center text-muted-foreground text-sm">No active alerts</div>}
        </div>
      </div>
    </div>

    {/* Emergencies */}
    {emergencies.length > 0 && (
      <div className="mt-5 bg-card rounded-lg shadow-sm border-2 border-red-400 overflow-hidden">
        <div className="px-5 py-4 border-b bg-red-50 flex items-center gap-2">
          <Radio className="w-4 h-4 text-red-600" />
          <h3 className="font-semibold text-sm text-red-700">Active Emergencies</h3>
        </div>
        <div className="p-4 space-y-3">
          {emergencies.map((e: Emergency) => (
            <div key={e.emergency_id} className="bg-red-50 rounded-lg p-4 border-l-4 border-l-red-500">
              <h4 className="font-semibold text-foreground">🚨 {e.description.slice(0, 80)}</h4>
              <p className="text-xs text-muted-foreground mt-1">Location: {e.location} · {e.created_at?.split("T")[1]?.slice(0, 5)}</p>
              {["doctor", "senior_doctor", "hod"].includes(currentRole) && (
                <button onClick={() => onAcceptEmergency(e.emergency_id)} className="mt-3 text-xs px-3 py-1.5 bg-red-600 text-white rounded font-semibold">Accept Emergency</button>
              )}
            </div>
          ))}
        </div>
      </div>
    )}

    {/* Team */}
    <div className="mt-5 bg-card rounded-lg shadow-sm border overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4 border-b">
        <h3 className="font-semibold text-sm flex items-center gap-2"><Users className="w-4 h-4 text-primary" />Team Availability</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="border-b bg-muted/50"><th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Name</th><th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Role</th><th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Dept</th><th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Status</th></tr></thead>
          <tbody>
            {staff.slice(0, 6).map((s: StaffMember) => (
              <tr key={s.id} className="border-b hover:bg-accent/50">
                <td className="px-4 py-2.5 font-medium">{s.display_name}</td>
                <td className="px-4 py-2.5 text-muted-foreground">{ROLE_LABELS[s.role]}</td>
                <td className="px-4 py-2.5 text-muted-foreground">{s.department}</td>
                <td className="px-4 py-2.5"><Badge className={STATUS_COLORS[s.status]}>{s.status}</Badge></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  </>
);

const TasksView = ({ tasks, staff, onTaskAction, onShowCreate }: any) => (
  <>
    <div className="flex items-center justify-between mb-5">
      <h2 className="text-lg font-bold text-foreground">Tasks</h2>
      <button onClick={onShowCreate} className="flex items-center gap-1.5 px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90">
        <Plus className="w-4 h-4" />Create Task
      </button>
    </div>
    <div className="bg-card rounded-lg shadow-sm border overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="border-b bg-muted/50">
            <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">ID</th>
            <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Task</th>
            <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Priority</th>
            <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Assigned</th>
            <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Status</th>
            <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Actions</th>
          </tr></thead>
          <tbody>
            {tasks.map((t: Task) => (
              <tr key={t.task_id} className="border-b hover:bg-accent/50">
                <td className="px-4 py-3 tabular-nums text-muted-foreground">{t.task_id}</td>
                <td className="px-4 py-3"><div className="font-medium">{t.title.slice(0, 45)}</div><div className="text-xs text-muted-foreground">{t.patient_name} · {t.department}</div></td>
                <td className="px-4 py-3"><Badge className={PRIORITY_COLORS[t.priority]}>{t.priority}</Badge></td>
                <td className="px-4 py-3 text-muted-foreground">{staff.find((s: StaffMember) => s.id === t.assigned_user_id)?.display_name || "-"}</td>
                <td className="px-4 py-3"><Badge className={TASK_STATUS_COLORS[t.status]}>{t.status.replace("_", " ")}</Badge></td>
                <td className="px-4 py-3">
                  <div className="flex gap-1.5">
                    {t.status === "pending" && <button onClick={() => onTaskAction(t.task_id, "in_progress")} className="text-xs px-2 py-1 bg-primary text-primary-foreground rounded">Start</button>}
                    {t.status === "in_progress" && <button onClick={() => onTaskAction(t.task_id, "completed")} className="text-xs px-2 py-1 bg-green-600 text-white rounded">Complete</button>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  </>
);

const TeamView = ({ staff }: { staff: StaffMember[] }) => {
  const counts = { available: staff.filter(s => s.status === "available").length, busy: staff.filter(s => s.status === "busy").length, break: staff.filter(s => s.status === "break").length, offline: staff.filter(s => s.status === "offline").length };
  return (
    <>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard icon={<CheckCircle className="w-5 h-5" />} value={counts.available} label="Available" color="bg-green-50 text-green-600" />
        <StatCard icon={<X className="w-5 h-5" />} value={counts.busy} label="Busy" color="bg-red-50 text-red-600" />
        <StatCard icon={<Coffee className="w-5 h-5" />} value={counts.break} label="On Break" color="bg-amber-50 text-amber-600" />
        <StatCard icon={<User className="w-5 h-5" />} value={counts.offline} label="Offline" color="bg-muted text-muted-foreground" />
      </div>
      <div className="bg-card rounded-lg shadow-sm border overflow-hidden">
        <table className="w-full text-sm">
          <thead><tr className="border-b bg-muted/50"><th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Name</th><th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Role</th><th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Dept</th><th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Status</th><th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Tasks</th><th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Current</th></tr></thead>
          <tbody>
            {staff.map(s => (
              <tr key={s.id} className="border-b hover:bg-accent/50">
                <td className="px-4 py-3 font-medium">{s.display_name}</td>
                <td className="px-4 py-3 text-muted-foreground">{ROLE_LABELS[s.role]}</td>
                <td className="px-4 py-3 text-muted-foreground">{s.department}</td>
                <td className="px-4 py-3"><Badge className={STATUS_COLORS[s.status]}>{s.status}</Badge></td>
                <td className="px-4 py-3 tabular-nums">{s.active_tasks}</td>
                <td className="px-4 py-3 text-muted-foreground text-xs">{s.current_task || "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
};

const PlaceholderView = ({ title, desc }: { title: string; desc: string }) => (
  <div className="flex flex-col items-center justify-center py-20 text-center">
    <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4"><Users className="w-8 h-8 text-muted-foreground" /></div>
    <h2 className="text-lg font-semibold text-foreground mb-2">{title}</h2>
    <p className="text-sm text-muted-foreground">{desc}</p>
  </div>
);

// MODALS
const EmergencyModal = ({ onClose, onSubmit }: { onClose: () => void; onSubmit: (desc: string, loc: string) => void }) => {
  const [desc, setDesc] = useState("");
  const [loc, setLoc] = useState("");
  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div className="bg-card rounded-lg shadow-xl w-full max-w-md p-6">
        <div className="flex justify-between items-center mb-5">
          <h3 className="font-bold text-destructive flex items-center gap-2"><AlertTriangle className="w-5 h-5" />Trigger Emergency</h3>
          <button onClick={onClose}><X className="w-5 h-5 text-muted-foreground" /></button>
        </div>
        <div className="space-y-4">
          <div><label className="text-xs font-medium text-muted-foreground uppercase block mb-1">Description *</label>
            <textarea value={desc} onChange={e => setDesc(e.target.value)} rows={3} className="w-full rounded-md border bg-background px-3 py-2 text-sm" placeholder="Describe the emergency..." /></div>
          <div><label className="text-xs font-medium text-muted-foreground uppercase block mb-1">Location</label>
            <input value={loc} onChange={e => setLoc(e.target.value)} className="w-full rounded-md border bg-background px-3 py-2 text-sm" placeholder="e.g. ICU-1, Ward-A" /></div>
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
    <div className={`bg-card rounded-lg shadow-2xl w-full max-w-sm p-6 border-t-4 ${alert.priority === "critical" ? "border-t-red-500" : "border-t-amber-500"} animate-in zoom-in-95`}>
      <div className="text-center">
        <div className={`w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center ${alert.priority === "critical" ? "bg-red-100" : "bg-amber-100"}`}>
          <AlertTriangle className={`w-8 h-8 ${alert.priority === "critical" ? "text-red-600" : "text-amber-600"}`} />
        </div>
        <Badge className={alert.priority === "critical" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"}>{alert.priority}</Badge>
        <h3 className="font-bold text-foreground mt-3 text-lg">{alert.title}</h3>
        <p className="text-sm text-muted-foreground mt-2">{alert.message}</p>
        <button onClick={onAcknowledge} className={`mt-6 w-full py-2.5 rounded-md text-sm font-semibold text-white ${alert.priority === "critical" ? "bg-red-600 hover:bg-red-700" : "bg-amber-600 hover:bg-amber-700"}`}>
          Acknowledge
        </button>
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
    onSubmit({
      task_id: Date.now(),
      title, description: "", priority,
      status: "pending",
      assigned_user_id: assignedTo || staff.find(s => s.status === "available")?.id || staff[0]?.id || 0,
      patient_name: "", department: "",
      scheduled_time: new Date().toISOString(),
      duration_minutes: 30
    });
  };
  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div className="bg-card rounded-lg shadow-xl w-full max-w-md p-6">
        <div className="flex justify-between items-center mb-5">
          <h3 className="font-bold text-foreground">Create Task</h3>
          <button onClick={onClose}><X className="w-5 h-5 text-muted-foreground" /></button>
        </div>
        <div className="space-y-4">
          <div><label className="text-xs font-medium text-muted-foreground uppercase block mb-1">Title *</label>
            <input value={title} onChange={e => setTitle(e.target.value)} className="w-full rounded-md border bg-background px-3 py-2 text-sm" /></div>
          <div><label className="text-xs font-medium text-muted-foreground uppercase block mb-1">Priority</label>
            <select value={priority} onChange={e => setPriority(e.target.value as Priority)} className="w-full rounded-md border bg-background px-3 py-2 text-sm">
              <option value="op">OP</option><option value="inpatient">Inpatient</option><option value="icu">ICU</option><option value="emergency">Emergency</option>
            </select></div>
          <div><label className="text-xs font-medium text-muted-foreground uppercase block mb-1">Assign To</label>
            <select value={assignedTo} onChange={e => setAssignedTo(Number(e.target.value))} className="w-full rounded-md border bg-background px-3 py-2 text-sm">
              <option value={0}>Auto-assign</option>
              {staff.map(s => <option key={s.id} value={s.id}>{s.display_name} ({s.status})</option>)}
            </select></div>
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