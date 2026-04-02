import React, { useState, useEffect } from 'react'
import ReactDOM from 'react-dom/client'

/* ============================================================================
   MediVault HOS — React Preview (mirrors Flask production UI)
   ============================================================================ */

// Demo data matching Flask seed
const DEMO_PATIENTS = [
  { patient_id: 1, name: "Rajesh Kumar", age: 45, gender: "Male", phone: "+91-9876543210", blood_group: "B+", address: "12 MG Road, Bangalore", medical_history: "Hypertension, Type-2 Diabetes", priority: "inpatient", ward: "Ward-A", created_date: "2025-03-15" },
  { patient_id: 2, name: "Priya Sharma", age: 32, gender: "Female", phone: "+91-9876543211", blood_group: "A+", address: "45 Park Street, Mumbai", medical_history: "Asthma", priority: "op", ward: "", created_date: "2025-03-16" },
  { patient_id: 3, name: "Amit Patel", age: 58, gender: "Male", phone: "+91-9876543212", blood_group: "O+", address: "78 Gandhi Nagar, Ahmedabad", medical_history: "Cardiac history, COPD", priority: "icu", ward: "ICU-1", created_date: "2025-03-17" },
  { patient_id: 4, name: "Sunita Devi", age: 27, gender: "Female", phone: "+91-9876543213", blood_group: "AB+", address: "23 Nehru Place, Delhi", medical_history: "None", priority: "op", ward: "", created_date: "2025-03-18" },
  { patient_id: 5, name: "Mohammed Ali", age: 40, gender: "Male", phone: "+91-9876543214", blood_group: "B-", address: "56 Tank Bund, Hyderabad", medical_history: "Kidney stones", priority: "inpatient", ward: "Ward-B", created_date: "2025-03-19" },
  { patient_id: 6, name: "Lakshmi Iyer", age: 65, gender: "Female", phone: "+91-9876543215", blood_group: "A-", address: "89 Marina Beach Rd, Chennai", medical_history: "Osteoarthritis, Hypothyroidism", priority: "op", ward: "", created_date: "2025-03-20" },
  { patient_id: 7, name: "Vikram Singh", age: 35, gender: "Male", phone: "+91-9876543216", blood_group: "O-", address: "34 Civil Lines, Jaipur", medical_history: "None", priority: "op", ward: "", created_date: "2025-03-21" },
  { patient_id: 8, name: "Ananya Das", age: 29, gender: "Female", phone: "+91-9876543217", blood_group: "AB-", address: "67 Salt Lake, Kolkata", medical_history: "Migraine", priority: "op", ward: "", created_date: "2025-03-22" },
  { patient_id: 9, name: "Suresh Reddy", age: 52, gender: "Male", phone: "+91-9876543218", blood_group: "A+", address: "90 Jubilee Hills, Hyderabad", medical_history: "Type-1 Diabetes", priority: "inpatient", ward: "Ward-C", created_date: "2025-03-23" },
  { patient_id: 10, name: "Deepa Nair", age: 38, gender: "Female", phone: "+91-9876543219", blood_group: "B+", address: "12 MG Road, Kochi", medical_history: "Allergies", priority: "op", ward: "", created_date: "2025-03-24" },
]

const DEMO_DOCTORS = [
  { doctor_id: 1, name: "Dr. Arun Mehta", specialization: "Cardiology", department: "Cardiology", experience: 18, phone: "+91-9800000001", email: "arun.mehta@medivault.com" },
  { doctor_id: 2, name: "Dr. Kavitha Rao", specialization: "Dermatology", department: "Dermatology", experience: 12, phone: "+91-9800000002", email: "kavitha.rao@medivault.com" },
  { doctor_id: 3, name: "Dr. Sanjay Gupta", specialization: "Orthopedics", department: "Orthopedics", experience: 22, phone: "+91-9800000003", email: "sanjay.gupta@medivault.com" },
  { doctor_id: 4, name: "Dr. Meera Joshi", specialization: "Pediatrics", department: "Pediatrics", experience: 9, phone: "+91-9800000004", email: "meera.joshi@medivault.com" },
  { doctor_id: 5, name: "Dr. Ramesh Babu", specialization: "General Medicine", department: "General", experience: 15, phone: "+91-9800000005", email: "ramesh.babu@medivault.com" },
]

const DEMO_APPOINTMENTS = [
  { appointment_id: 1, patient_id: 1, doctor_id: 1, appointment_date: "2025-04-03", time_slot: "09:00-09:30", status: "scheduled", notes: "Follow-up BP check" },
  { appointment_id: 2, patient_id: 2, doctor_id: 2, appointment_date: "2025-04-03", time_slot: "10:00-10:30", status: "scheduled", notes: "Skin rash evaluation" },
  { appointment_id: 3, patient_id: 3, doctor_id: 1, appointment_date: "2025-04-04", time_slot: "11:00-11:30", status: "scheduled", notes: "ECG review" },
  { appointment_id: 4, patient_id: 4, doctor_id: 4, appointment_date: "2025-04-01", time_slot: "14:00-14:30", status: "completed", notes: "Routine checkup" },
  { appointment_id: 5, patient_id: 5, doctor_id: 5, appointment_date: "2025-03-31", time_slot: "15:00-15:30", status: "completed", notes: "Kidney pain" },
  { appointment_id: 6, patient_id: 6, doctor_id: 3, appointment_date: "2025-04-05", time_slot: "09:30-10:00", status: "scheduled", notes: "Knee pain assessment" },
]

const DEMO_BILLS = [
  { bill_id: 1, patient_id: 1, amount: 1500.00, payment_method: "card", status: "paid", created_date: "2025-03-15" },
  { bill_id: 2, patient_id: 2, amount: 800.00, payment_method: "cash", status: "paid", created_date: "2025-03-16" },
  { bill_id: 3, patient_id: 3, amount: 3200.00, payment_method: "insurance", status: "pending", created_date: "2025-03-17" },
  { bill_id: 4, patient_id: 4, amount: 500.00, payment_method: "cash", status: "paid", created_date: "2025-03-18" },
  { bill_id: 5, patient_id: 5, amount: 2100.00, payment_method: "bank_transfer", status: "pending", created_date: "2025-03-19" },
  { bill_id: 6, patient_id: 6, amount: 4500.00, payment_method: "insurance", status: "pending", created_date: "2025-03-20" },
]

const DEMO_MEDICINES = [
  { medicine_id: 1, name: "Paracetamol 500mg", quantity: 500, price: 2.50, expiry_date: "2027-06-15", supplier: "Sun Pharma" },
  { medicine_id: 2, name: "Amoxicillin 250mg", quantity: 200, price: 8.00, expiry_date: "2027-03-20", supplier: "Cipla" },
  { medicine_id: 3, name: "Omeprazole 20mg", quantity: 350, price: 5.50, expiry_date: "2027-09-10", supplier: "Dr. Reddy's" },
  { medicine_id: 4, name: "Metformin 500mg", quantity: 400, price: 3.00, expiry_date: "2027-12-01", supplier: "Lupin" },
  { medicine_id: 5, name: "Atorvastatin 10mg", quantity: 280, price: 7.00, expiry_date: "2027-08-25", supplier: "Zydus" },
  { medicine_id: 6, name: "Diclofenac 50mg", quantity: 150, price: 4.00, expiry_date: "2027-04-30", supplier: "Cipla" },
  { medicine_id: 7, name: "Cetirizine 10mg", quantity: 600, price: 1.50, expiry_date: "2028-01-15", supplier: "Sun Pharma" },
  { medicine_id: 8, name: "Azithromycin 500mg", quantity: 120, price: 15.00, expiry_date: "2027-07-20", supplier: "Alkem" },
  { medicine_id: 9, name: "Multivitamin Tablets", quantity: 300, price: 6.00, expiry_date: "2028-06-01", supplier: "Abbott" },
  { medicine_id: 10, name: "Insulin Glargine", quantity: 50, price: 450.00, expiry_date: "2026-12-01", supplier: "Sanofi" },
]

const DEMO_STAFF = [
  { id: 1, username: "admin", display_name: "Administrator", role: "admin", department: "Admin", status: "available" },
  { id: 2, username: "nurse1", display_name: "Nurse Priya", role: "nurse", department: "General", status: "available" },
  { id: 3, username: "nurse2", display_name: "Nurse Anita", role: "nurse", department: "ICU", status: "available" },
  { id: 4, username: "dmo1", display_name: "Dr. Sunil (DMO)", role: "dmo", department: "Emergency", status: "available" },
  { id: 5, username: "doctor1", display_name: "Dr. Arun Mehta", role: "doctor", department: "Cardiology", status: "available" },
  { id: 6, username: "doctor2", display_name: "Dr. Kavitha Rao", role: "doctor", department: "Dermatology", status: "busy" },
  { id: 7, username: "senior1", display_name: "Dr. Sanjay Gupta", role: "senior_doctor", department: "Orthopedics", status: "available" },
  { id: 8, username: "hod1", display_name: "Dr. Ramesh Babu", role: "hod", department: "General", status: "available" },
]

const DEMO_TASKS = [
  { task_id: 1, title: "Check vitals - Rajesh Kumar", priority: "inpatient", status: "in_progress", department: "General", assigned_user_id: 2 },
  { task_id: 2, title: "ECG Report - Amit Patel", priority: "icu", status: "pending", department: "Cardiology", assigned_user_id: 5 },
  { task_id: 3, title: "Administer medication - Ward B", priority: "inpatient", status: "pending", department: "General", assigned_user_id: 2 },
  { task_id: 4, title: "Post-op follow up", priority: "inpatient", status: "completed", department: "Orthopedics", assigned_user_id: 7 },
  { task_id: 5, title: "Discharge clearance - Sunita Devi", priority: "op", status: "pending", department: "General", assigned_user_id: 5 },
]

const DEMO_ALERTS = [
  { alert_id: 1, alert_type: "emergency", title: "Code Blue - ICU-1", message: "Patient Amit Patel showing cardiac distress", priority: "critical", target_role: "all", status: "active", created_at: "14:30" },
  { alert_id: 2, alert_type: "task_missed", title: "Missed: Vitals check overdue", message: "Vitals check for Rajesh Kumar is 30min overdue", priority: "high", target_role: "nurse", status: "active", created_at: "14:15" },
  { alert_id: 3, alert_type: "info", title: "Shift change at 20:00", message: "Evening shift handover starting", priority: "normal", target_role: "all", status: "active", created_at: "13:00" },
]

const DEMO_ACCOUNTS = [
  { username: "admin", password: "admin123", role: "Administrator" },
  { username: "nurse1", password: "nurse123", role: "Nurse" },
  { username: "dmo1", password: "dmo123", role: "DMO" },
  { username: "doctor1", password: "doc123", role: "Doctor" },
  { username: "senior1", password: "senior123", role: "Senior Doctor" },
  { username: "hod1", password: "hod123", role: "HOD" },
]

// ============= CSS (embedded, matches static/css/style.css) =============
const STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
@import url('https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css');

:root {
  --bg-page: #f8fafc; --bg-surface: #ffffff; --bg-sidebar: #0f172a; --bg-sidebar-hover: #1e293b;
  --text-main: #1e293b; --text-muted: #64748b; --text-sidebar: #94a3b8; --text-sidebar-active: #ffffff;
  --primary: #3b82f6; --primary-hover: #2563eb; --primary-light: #eff6ff;
  --success: #22c55e; --warning: #f59e0b; --danger: #ef4444;
  --border: #e2e8f0; --border-light: #f1f5f9;
  --shadow-sm: 0 0 0 1px rgba(0,0,0,.05), 0 1px 2px rgba(0,0,0,.05);
  --shadow-lg: 0 0 0 1px rgba(0,0,0,.05), 0 4px 12px rgba(0,0,0,.08);
  --radius: 8px; --font-sans: 'Inter', -apple-system, sans-serif; --font-mono: 'SF Mono', 'Fira Code', monospace;
}
[data-theme="dark"] {
  --bg-page: #0f172a; --bg-surface: #1e293b; --bg-sidebar: #020617;
  --text-main: #e2e8f0; --text-muted: #94a3b8; --border: #334155; --border-light: #1e293b;
  --primary-light: #1e3a5f;
}
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: var(--font-sans); font-size: 14px; line-height: 1.5; color: var(--text-main); background: var(--bg-page); -webkit-font-smoothing: antialiased; }
h1,h2,h3,h4 { font-weight: 600; color: var(--text-main); }
a { color: var(--primary); text-decoration: none; }

.btn { display: inline-flex; align-items: center; gap: 6px; padding: 8px 16px; font-size: 13px; font-weight: 500; font-family: var(--font-sans); border: 1px solid var(--border); border-radius: var(--radius); background: var(--bg-surface); color: var(--text-main); cursor: pointer; transition: all 150ms; }
.btn:hover { background: var(--bg-page); }
.btn-primary { background: var(--primary); color: #fff; border-color: var(--primary); }
.btn-primary:hover { background: var(--primary-hover); }
.btn-danger { background: var(--danger); color: #fff; border-color: var(--danger); }
.btn-outline { background: transparent; }
.btn-lg { padding: 12px 24px; font-size: 15px; }
.btn-sm { padding: 4px 10px; font-size: 12px; }
.btn-block { width: 100%; justify-content: center; }

.badge { display: inline-block; padding: 2px 8px; font-size: 11px; font-weight: 600; border-radius: 4px; text-transform: uppercase; letter-spacing: 0.02em; }
.badge-scheduled { background: #dbeafe; color: #1d4ed8; }
.badge-completed { background: #dcfce7; color: #166534; }
.badge-pending { background: #fef3c7; color: #92400e; }
.badge-paid { background: #dcfce7; color: #166534; }
.badge-in_progress { background: #dbeafe; color: #1d4ed8; }
.badge-missed { background: #fee2e2; color: #991b1b; }
.badge-escalated { background: #fce7f3; color: #9d174d; }

/* Index / Landing */
.index-page { background: #0f172a; color: #e2e8f0; min-height: 100vh; }
.index-container { max-width: 1100px; margin: 0 auto; padding: 0 24px; }
.index-nav { display: flex; justify-content: space-between; align-items: center; padding: 20px 0; }
.index-nav-brand { display: flex; align-items: center; gap: 10px; font-size: 20px; font-weight: 700; color: #fff; }
.index-nav-brand i { color: var(--primary); }
.index-hero { text-align: center; padding: 80px 0 60px; }
.index-hero h1 { font-size: 3.5rem; font-weight: 800; color: #fff; margin-bottom: 16px; letter-spacing: -0.02em; }
.index-subtitle { font-size: 1.125rem; color: #94a3b8; max-width: 600px; margin: 0 auto 32px; }
.index-cta { display: flex; gap: 12px; justify-content: center; }
.index-cta .btn-outline { color: #94a3b8; border-color: #334155; }
.index-cta .btn-outline:hover { color: #fff; border-color: #fff; background: transparent; }
.index-features { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; padding: 40px 0; }
.feature-card { background: #1e293b; border-radius: var(--radius); padding: 24px; border: 1px solid #334155; }
.feature-card i { font-size: 24px; color: var(--primary); margin-bottom: 12px; display: block; }
.feature-card h3 { color: #fff; margin-bottom: 8px; font-size: 15px; }
.feature-card p { color: #94a3b8; font-size: 13px; line-height: 1.6; }
.index-api-section { text-align: center; padding: 60px 0; border-top: 1px solid #1e293b; }
.index-api-section h2 { color: #fff; margin-bottom: 12px; }
.index-api-section > p { color: #94a3b8; max-width: 600px; margin: 0 auto 32px; }
.api-example { max-width: 500px; margin: 0 auto; text-align: left; }
.api-code { background: #1e293b; border-radius: var(--radius); border: 1px solid #334155; overflow: hidden; }
.api-code-header { display: flex; align-items: center; gap: 10px; padding: 10px 16px; border-bottom: 1px solid #334155; font-family: var(--font-mono); font-size: 13px; color: #94a3b8; }
.api-method { background: #22c55e; color: #fff; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 700; }
.api-code pre { padding: 16px; font-family: var(--font-mono); font-size: 13px; color: #e2e8f0; white-space: pre; }
.index-footer { text-align: center; padding: 40px 0; border-top: 1px solid #1e293b; color: #475569; font-size: 13px; }

/* Login */
.login-page { background: var(--bg-page); display: flex; align-items: center; justify-content: center; min-height: 100vh; }
.login-container { width: 100%; max-width: 400px; padding: 20px; }
.login-card { background: var(--bg-surface); border-radius: var(--radius); box-shadow: var(--shadow-lg); padding: 40px; }
.login-header { text-align: center; margin-bottom: 32px; }
.login-header i { font-size: 32px; color: var(--primary); margin-bottom: 12px; display: block; }
.login-header h1 { font-size: 24px; margin-bottom: 4px; }
.login-header p { color: var(--text-muted); font-size: 14px; }
.form-group { margin-bottom: 16px; }
.form-group label { display: block; font-size: 13px; font-weight: 500; margin-bottom: 6px; color: var(--text-main); }
.form-group input, .form-group select, .form-group textarea { width: 100%; padding: 8px 12px; font-size: 14px; font-family: var(--font-sans); border: 1px solid var(--border); border-radius: var(--radius); background: var(--bg-surface); color: var(--text-main); outline: none; transition: border-color 150ms; }
.form-group input:focus, .form-group select:focus, .form-group textarea:focus { border-color: var(--primary); box-shadow: 0 0 0 3px rgba(59,130,246,0.1); }
.form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.form-actions { display: flex; gap: 8px; justify-content: flex-end; margin-top: 16px; }
.alert { padding: 10px 16px; border-radius: var(--radius); margin-bottom: 12px; font-size: 13px; }
.alert-error { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }
.alert-success { background: #f0fdf4; color: #166534; border: 1px solid #bbf7d0; }

/* Admin Layout */
.admin-layout { display: flex; min-height: 100vh; }
.sidebar { width: 240px; background: var(--bg-sidebar); color: var(--text-sidebar); display: flex; flex-direction: column; position: fixed; top: 0; left: 0; bottom: 0; z-index: 100; overflow-y: auto; }
.sidebar-header { display: flex; align-items: center; gap: 10px; padding: 20px 16px; border-bottom: 1px solid #1e293b; }
.sidebar-header i { color: var(--primary); font-size: 20px; }
.sidebar-brand { font-size: 18px; font-weight: 700; color: #fff; }
.sidebar-nav { flex: 1; padding: 8px 0; }
.nav-item { display: flex; align-items: center; gap: 10px; padding: 10px 16px; color: var(--text-sidebar); font-size: 13px; cursor: pointer; transition: all 150ms; border: none; background: none; width: 100%; text-align: left; font-family: var(--font-sans); text-decoration: none; }
.nav-item:hover { background: #1e293b; color: #fff; }
.nav-item.active { background: #1e293b; color: #fff; border-right: 3px solid var(--primary); }
.nav-item i { width: 18px; text-align: center; font-size: 14px; }
.nav-divider { height: 1px; background: #1e293b; margin: 8px 0; }
.sidebar-footer { border-top: 1px solid #1e293b; padding: 8px 0; }
.main-content { margin-left: 240px; flex: 1; }
.top-bar { display: flex; align-items: center; padding: 12px 24px; border-bottom: 1px solid var(--border); background: var(--bg-surface); position: sticky; top: 0; z-index: 50; }
.page-title { flex: 1; font-size: 16px; }
.top-bar-actions { display: flex; align-items: center; gap: 12px; }
.admin-badge { font-size: 13px; color: var(--text-muted); }
.content-area { padding: 24px; }
.content-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }

/* Stats & Panels */
.stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 24px; }
.stat-card { background: var(--bg-surface); border-radius: var(--radius); padding: 20px; box-shadow: var(--shadow-sm); display: flex; align-items: center; gap: 16px; }
.stat-icon { width: 48px; height: 48px; border-radius: var(--radius); background: var(--primary-light); color: var(--primary); display: flex; align-items: center; justify-content: center; font-size: 20px; flex-shrink: 0; }
.stat-value { font-size: 24px; font-weight: 700; display: block; }
.stat-label { font-size: 13px; color: var(--text-muted); }
.dashboard-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 24px; }
.panel { background: var(--bg-surface); border-radius: var(--radius); box-shadow: var(--shadow-sm); overflow: hidden; }
.panel-header { display: flex; justify-content: space-between; align-items: center; padding: 16px 20px; border-bottom: 1px solid var(--border-light); }
.panel-header h3 { font-size: 14px; }

/* Tables */
.data-table { width: 100%; border-collapse: collapse; }
.data-table th { text-align: left; padding: 10px 16px; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-muted); background: var(--bg-page); border-bottom: 1px solid var(--border); }
.data-table td { padding: 10px 16px; font-size: 13px; border-bottom: 1px solid var(--border-light); }
.data-table tr:hover { background: var(--primary-light); }
.empty-state { text-align: center; color: var(--text-muted); padding: 24px; }
.actions { display: flex; gap: 4px; }

/* HOS specific */
.hos-priority-emergency { background: #fee2e2; color: #991b1b; }
.hos-priority-icu { background: #fef3c7; color: #92400e; }
.hos-priority-inpatient { background: #dbeafe; color: #1d4ed8; }
.hos-priority-op { background: #f0fdf4; color: #166534; }
.hos-status-available { background: #dcfce7; color: #166534; }
.hos-status-busy { background: #fee2e2; color: #991b1b; }
.hos-status-break { background: #fef3c7; color: #92400e; }
.hos-status-offline { background: #f1f5f9; color: #64748b; }
.hos-alert-card { border-radius: var(--radius); padding: 16px; margin-bottom: 12px; border-left: 4px solid var(--border); background: var(--bg-page); }
.hos-alert-critical { border-left-color: #ef4444; background: #fef2f2; }
.hos-alert-high { border-left-color: #f59e0b; background: #fffbeb; }
.hos-alert-normal { border-left-color: #3b82f6; background: #eff6ff; }
.hos-alert-bar { background: #fef3c7; border-bottom: 1px solid #fde68a; padding: 8px 24px; display: flex; align-items: center; gap: 12px; font-size: 13px; color: #92400e; flex-wrap: wrap; }
.hos-emergency-fab { position: fixed; bottom: 24px; right: 24px; z-index: 150; }
.hos-emergency-fab button { box-shadow: 0 4px 20px rgba(239,68,68,0.4); border-radius: 50% !important; width: 60px !important; height: 60px !important; font-size: 24px !important; padding: 0 !important; }

/* Modal */
.modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 200; }
.modal { background: var(--bg-surface); border-radius: var(--radius); box-shadow: var(--shadow-lg); width: 90%; max-width: 500px; max-height: 90vh; overflow-y: auto; }
.modal-header { display: flex; justify-content: space-between; align-items: center; padding: 16px 20px; border-bottom: 1px solid var(--border-light); }
.modal-close { background: none; border: none; font-size: 24px; cursor: pointer; color: var(--text-muted); }
.modal-body { padding: 20px; }

/* Responsive */
@media (max-width: 1024px) { .stats-grid { grid-template-columns: repeat(2, 1fr); } .dashboard-grid { grid-template-columns: 1fr; } .index-features { grid-template-columns: repeat(2, 1fr); } }
@media (max-width: 768px) { .sidebar { transform: translateX(-100%); transition: transform 200ms; } .sidebar.open { transform: translateX(0); } .main-content { margin-left: 0; } .stats-grid { grid-template-columns: 1fr; } .form-row { grid-template-columns: 1fr; } .index-hero h1 { font-size: 2.5rem; } .index-features { grid-template-columns: 1fr; } .index-cta { flex-direction: column; align-items: center; } }
`

// ============= PAGES =============

function IndexPage({ onNavigate }: { onNavigate: (page: string) => void }) {
  return (
    <div className="index-page">
      <div className="index-container">
        <nav className="index-nav">
          <div className="index-nav-brand">
            <i className="fas fa-shield-alt"></i>
            <span>MediVault</span>
          </div>
          <button className="btn btn-primary" onClick={() => onNavigate('login')}>Admin Login</button>
        </nav>
        <section className="index-hero">
          <h1>Clinical Data Integrity.</h1>
          <p className="index-subtitle">Enterprise healthcare data platform for centralized patient lifecycle management with a developer-first API core.</p>
          <div className="index-cta">
            <button className="btn btn-primary btn-lg" onClick={() => onNavigate('login')}>Access Dashboard</button>
            <a href="https://medivault.gsrtechnologicals.com/api/health" target="_blank" rel="noopener" className="btn btn-outline btn-lg">API Health Check</a>
          </div>
        </section>
        <section className="index-features">
          {[
            { icon: "fas fa-users", title: "Patient Management", desc: "Complete patient lifecycle tracking with medical history, blood groups, and demographic data." },
            { icon: "fas fa-user-md", title: "Doctor & Scheduling", desc: "Manage doctor profiles, specializations, and appointment scheduling with conflict prevention." },
            { icon: "fas fa-calendar-check", title: "Appointments", desc: "Real-time appointment booking with double-booking prevention and status management." },
            { icon: "fas fa-file-invoice-dollar", title: "Billing System", desc: "Generate and track bills with multiple payment methods and status tracking." },
            { icon: "fas fa-pills", title: "Pharmacy Inventory", desc: "Track medicines, quantities, pricing, expiry dates, and supplier information." },
            { icon: "fas fa-code", title: "REST API", desc: "Full CRUD API with key-based authentication, request logging, and Postman collection." },
          ].map((f, i) => (
            <div className="feature-card" key={i}>
              <i className={f.icon}></i>
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
            </div>
          ))}
        </section>
        <section className="index-api-section">
          <h2>API-First Architecture</h2>
          <p>Every operation available through the admin UI is also accessible via REST API. Integrate MediVault with any external system using standard HTTP requests.</p>
          <div className="api-example">
            <div className="api-code">
              <div className="api-code-header">
                <span className="api-method">GET</span>
                <span>/api/health</span>
              </div>
              <pre>{`{
  "status": "OK",
  "application": "MediVault",
  "database": "connected",
  "timestamp": "2025-01-01T00:00:00"
}`}</pre>
            </div>
          </div>
        </section>
        <footer className="index-footer">
          <p>&copy; 2025 MediVault. Clinical Data Integrity.</p>
        </footer>
      </div>
    </div>
  )
}

function LoginPage({ onNavigate, onLogin }: { onNavigate: (page: string) => void, onLogin: (user: any) => void }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const account = DEMO_ACCOUNTS.find(a => a.username === username && a.password === password)
    if (account) {
      const staff = DEMO_STAFF.find(s => s.username === username)
      onLogin({ ...account, ...(staff || {}), display_name: staff?.display_name || account.username })
    } else {
      setError('Invalid username or password')
    }
  }

  return (
    <div className="login-page">
      <div className="login-container">
        <div className="login-card">
          <div className="login-header">
            <i className="fas fa-shield-alt"></i>
            <h1>MediVault <span style={{ fontSize: 12, color: 'var(--primary)', fontWeight: 600 }}>HOS</span></h1>
            <p>Hospital Operating System</p>
          </div>
          {error && <div className="alert alert-error">{error}</div>}
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Username</label>
              <input type="text" value={username} onChange={e => setUsername(e.target.value)} placeholder="admin" required />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required />
            </div>
            <button type="submit" className="btn btn-primary btn-block">Sign In</button>
          </form>
          <div style={{ marginTop: 24, paddingTop: 16, borderTop: '1px solid var(--border-light)' }}>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>Demo Accounts:</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4, fontSize: 11, color: 'var(--text-muted)' }}>
              {DEMO_ACCOUNTS.map((a, i) => (
                <React.Fragment key={i}>
                  <span>{a.username} / {a.password}</span>
                  <span style={{ color: 'var(--primary)' }}>{a.role}</span>
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// ============= ADMIN PAGES =============

function DashboardPage() {
  const stats = {
    patients: DEMO_PATIENTS.length, doctors: DEMO_DOCTORS.length, appointments: DEMO_APPOINTMENTS.length,
    bills: DEMO_BILLS.length, medicines: DEMO_MEDICINES.length, prescriptions: 2,
    pending_appointments: DEMO_APPOINTMENTS.filter(a => a.status === 'scheduled').length,
    pending_bills: DEMO_BILLS.filter(b => b.status === 'pending').length,
  }
  return (
    <>
      <div className="stats-grid">
        {[
          { icon: "fas fa-users", value: stats.patients, label: "Patients" },
          { icon: "fas fa-user-md", value: stats.doctors, label: "Doctors" },
          { icon: "fas fa-calendar-check", value: stats.appointments, label: "Appointments" },
          { icon: "fas fa-file-invoice-dollar", value: stats.bills, label: "Bills" },
          { icon: "fas fa-pills", value: stats.medicines, label: "Medicines" },
          { icon: "fas fa-prescription", value: stats.prescriptions, label: "Prescriptions" },
          { icon: "fas fa-clock", value: stats.pending_appointments, label: "Pending Appts" },
          { icon: "fas fa-exclamation-circle", value: stats.pending_bills, label: "Pending Bills" },
        ].map((s, i) => (
          <div className="stat-card" key={i}>
            <div className="stat-icon"><i className={s.icon}></i></div>
            <div className="stat-info">
              <span className="stat-value">{s.value}</span>
              <span className="stat-label">{s.label}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="dashboard-grid">
        <div className="panel">
          <div className="panel-header"><h3>Recent Patients</h3></div>
          <table className="data-table">
            <thead><tr><th>ID</th><th>Name</th><th>Age</th><th>Blood Group</th><th>Phone</th></tr></thead>
            <tbody>
              {DEMO_PATIENTS.slice(0, 5).map(p => (
                <tr key={p.patient_id}><td>{p.patient_id}</td><td>{p.name}</td><td>{p.age}</td><td>{p.blood_group}</td><td>{p.phone}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="panel">
          <div className="panel-header"><h3>Recent Appointments</h3></div>
          <table className="data-table">
            <thead><tr><th>ID</th><th>Date</th><th>Time</th><th>Status</th></tr></thead>
            <tbody>
              {DEMO_APPOINTMENTS.slice(0, 5).map(a => (
                <tr key={a.appointment_id}><td>{a.appointment_id}</td><td>{a.appointment_date}</td><td>{a.time_slot}</td><td><span className={`badge badge-${a.status}`}>{a.status}</span></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}

function PatientsPage() {
  return (
    <>
      <div className="content-header"><h3>Patient Records</h3><button className="btn btn-primary"><i className="fas fa-plus"></i> Add Patient</button></div>
      <table className="data-table">
        <thead><tr><th>ID</th><th>Name</th><th>Age</th><th>Gender</th><th>Phone</th><th>Blood Group</th><th>Created</th><th>Actions</th></tr></thead>
        <tbody>
          {DEMO_PATIENTS.map(p => (
            <tr key={p.patient_id}><td>{p.patient_id}</td><td>{p.name}</td><td>{p.age}</td><td>{p.gender}</td><td>{p.phone}</td><td>{p.blood_group}</td><td>{p.created_date}</td>
              <td className="actions"><button className="btn btn-sm btn-outline"><i className="fas fa-edit"></i></button><button className="btn btn-sm btn-danger"><i className="fas fa-trash"></i></button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

function DoctorsPage() {
  return (
    <>
      <div className="content-header"><h3>Doctor Directory</h3><button className="btn btn-primary"><i className="fas fa-plus"></i> Add Doctor</button></div>
      <table className="data-table">
        <thead><tr><th>ID</th><th>Name</th><th>Specialization</th><th>Department</th><th>Experience</th><th>Phone</th><th>Email</th><th>Actions</th></tr></thead>
        <tbody>
          {DEMO_DOCTORS.map(d => (
            <tr key={d.doctor_id}><td>{d.doctor_id}</td><td>{d.name}</td><td>{d.specialization}</td><td>{d.department}</td><td>{d.experience} yrs</td><td>{d.phone}</td><td>{d.email}</td>
              <td className="actions"><button className="btn btn-sm btn-outline"><i className="fas fa-edit"></i></button><button className="btn btn-sm btn-danger"><i className="fas fa-trash"></i></button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

function AppointmentsPage() {
  return (
    <>
      <div className="content-header"><h3>Appointments</h3><button className="btn btn-primary"><i className="fas fa-plus"></i> Book Appointment</button></div>
      <table className="data-table">
        <thead><tr><th>ID</th><th>Patient</th><th>Doctor</th><th>Date</th><th>Time</th><th>Status</th><th>Notes</th></tr></thead>
        <tbody>
          {DEMO_APPOINTMENTS.map(a => {
            const patient = DEMO_PATIENTS.find(p => p.patient_id === a.patient_id)
            const doctor = DEMO_DOCTORS.find(d => d.doctor_id === a.doctor_id)
            return (
              <tr key={a.appointment_id}><td>{a.appointment_id}</td><td>{patient?.name}</td><td>{doctor?.name}</td><td>{a.appointment_date}</td><td>{a.time_slot}</td>
                <td><span className={`badge badge-${a.status}`}>{a.status}</span></td><td>{a.notes}</td></tr>
            )
          })}
        </tbody>
      </table>
    </>
  )
}

function BillingPage() {
  return (
    <>
      <div className="content-header"><h3>Billing</h3><button className="btn btn-primary"><i className="fas fa-plus"></i> New Bill</button></div>
      <table className="data-table">
        <thead><tr><th>ID</th><th>Patient</th><th>Amount</th><th>Method</th><th>Status</th><th>Date</th></tr></thead>
        <tbody>
          {DEMO_BILLS.map(b => {
            const patient = DEMO_PATIENTS.find(p => p.patient_id === b.patient_id)
            return (
              <tr key={b.bill_id}><td>{b.bill_id}</td><td>{patient?.name}</td><td>₹{b.amount.toFixed(2)}</td><td>{b.payment_method}</td>
                <td><span className={`badge badge-${b.status}`}>{b.status}</span></td><td>{b.created_date}</td></tr>
            )
          })}
        </tbody>
      </table>
    </>
  )
}

function PharmacyPage() {
  return (
    <>
      <div className="content-header"><h3>Pharmacy Inventory</h3><button className="btn btn-primary"><i className="fas fa-plus"></i> Add Medicine</button></div>
      <table className="data-table">
        <thead><tr><th>ID</th><th>Name</th><th>Quantity</th><th>Price</th><th>Expiry</th><th>Supplier</th><th>Actions</th></tr></thead>
        <tbody>
          {DEMO_MEDICINES.map(m => (
            <tr key={m.medicine_id}><td>{m.medicine_id}</td><td>{m.name}</td><td>{m.quantity}</td><td>₹{m.price.toFixed(2)}</td><td>{m.expiry_date}</td><td>{m.supplier}</td>
              <td className="actions"><button className="btn btn-sm btn-outline"><i className="fas fa-edit"></i></button><button className="btn btn-sm btn-danger"><i className="fas fa-trash"></i></button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

function HOSDashboardPage({ user }: { user: any }) {
  const stats = {
    active_emergencies: 1, pending_tasks: DEMO_TASKS.filter(t => t.status === 'pending').length,
    available_staff: DEMO_STAFF.filter(s => s.status === 'available').length,
    active_alerts: DEMO_ALERTS.filter(a => a.status === 'active').length,
  }
  return (
    <>
      <div className="hos-alert-bar">
        <i className="fas fa-bell"></i>
        <span>{DEMO_ALERTS.length} active alert(s)</span>
        {DEMO_ALERTS.slice(0, 3).map((a, i) => (
          <span key={i} className={`badge ${a.priority === 'critical' ? 'badge-missed' : a.priority === 'high' ? 'badge-pending' : 'badge-scheduled'}`}>{a.title.slice(0, 40)}</span>
        ))}
      </div>
      <div className="stats-grid" style={{ marginTop: 20 }}>
        {[
          { icon: "fas fa-exclamation-triangle", value: stats.active_emergencies, label: "Active Emergencies", bg: "#fee2e2", color: "#dc2626" },
          { icon: "fas fa-tasks", value: stats.pending_tasks, label: "Pending Tasks" },
          { icon: "fas fa-user-check", value: stats.available_staff, label: "Available Staff", bg: "#dcfce7", color: "#16a34a" },
          { icon: "fas fa-bell", value: stats.active_alerts, label: "Active Alerts", bg: "#fef3c7", color: "#d97706" },
        ].map((s, i) => (
          <div className="stat-card" key={i}>
            <div className="stat-icon" style={s.bg ? { background: s.bg, color: s.color } : undefined}><i className={s.icon}></i></div>
            <div className="stat-info"><span className="stat-value">{s.value}</span><span className="stat-label">{s.label}</span></div>
          </div>
        ))}
      </div>
      <div className="dashboard-grid">
        <div className="panel">
          <div className="panel-header"><h3><i className="fas fa-tasks" style={{ marginRight: 8, color: 'var(--primary)' }}></i>My Tasks</h3></div>
          <table className="data-table">
            <thead><tr><th>Task</th><th>Priority</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {DEMO_TASKS.filter(t => t.status !== 'completed').map(t => (
                <tr key={t.task_id}>
                  <td>{t.title.slice(0, 40)}</td>
                  <td><span className={`badge hos-priority-${t.priority}`}>{t.priority.toUpperCase()}</span></td>
                  <td><span className={`badge badge-${t.status}`}>{t.status}</span></td>
                  <td>{t.status === 'pending' ? <button className="btn btn-sm btn-primary">Start</button> : t.status === 'in_progress' ? <button className="btn btn-sm" style={{ background: '#22c55e', color: '#fff', borderColor: '#22c55e' }}>Done</button> : null}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="panel">
          <div className="panel-header"><h3><i className="fas fa-bell" style={{ marginRight: 8, color: '#d97706' }}></i>Active Alerts</h3></div>
          <div style={{ padding: 12 }}>
            {DEMO_ALERTS.map(a => (
              <div key={a.alert_id} className={`hos-alert-card hos-alert-${a.priority}`}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className={`badge hos-priority-${a.priority === 'critical' ? 'emergency' : a.priority === 'high' ? 'inpatient' : 'op'}`}>{a.priority.toUpperCase()}</span>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{a.created_at}</span>
                </div>
                <h4 style={{ margin: '8px 0 4px' }}>{a.title}</h4>
                <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 12 }}>{a.message}</p>
                <button className="btn btn-sm btn-primary">Acknowledge</button>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="panel" style={{ borderWidth: 2, borderColor: '#ef4444', borderStyle: 'solid' }}>
        <div className="panel-header" style={{ background: '#fef2f2' }}>
          <h3 style={{ color: '#dc2626' }}><i className="fas fa-ambulance" style={{ marginRight: 8 }}></i>Active Emergencies</h3>
        </div>
        <div style={{ padding: 12 }}>
          <div className="hos-alert-card hos-alert-critical">
            <h4>🚨 Patient Amit Patel showing cardiac distress</h4>
            <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Location: ICU-1 | Created: 14:30</p>
            <button className="btn btn-danger btn-sm" style={{ marginTop: 8 }}>Accept Emergency</button>
          </div>
        </div>
      </div>
      <div className="panel" style={{ marginTop: 20 }}>
        <div className="panel-header"><h3><i className="fas fa-users" style={{ marginRight: 8, color: 'var(--primary)' }}></i>Team Availability</h3></div>
        <table className="data-table">
          <thead><tr><th>Name</th><th>Role</th><th>Department</th><th>Status</th></tr></thead>
          <tbody>
            {DEMO_STAFF.slice(1).map(s => (
              <tr key={s.id}><td>{s.display_name}</td><td>{s.role.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}</td><td>{s.department}</td>
                <td><span className={`badge hos-status-${s.status}`}>{s.status.toUpperCase()}</span></td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="panel" style={{ marginTop: 20 }}>
        <div className="panel-header"><h3><i className="fas fa-user-cog" style={{ marginRight: 8 }}></i>My Status</h3></div>
        <div style={{ padding: 16, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn btn-sm" style={{ background: '#dcfce7', color: '#166534', borderColor: '#bbf7d0' }}>✅ Available</button>
          <button className="btn btn-sm" style={{ background: '#fee2e2', color: '#991b1b', borderColor: '#fecaca' }}>🔴 Busy</button>
          <button className="btn btn-sm" style={{ background: '#fef3c7', color: '#92400e', borderColor: '#fde68a' }}>☕ Break</button>
          <button className="btn btn-sm">⬛ Offline</button>
        </div>
      </div>
      <div className="hos-emergency-fab">
        <button className="btn btn-danger btn-lg"><i className="fas fa-plus"></i></button>
      </div>
    </>
  )
}

function TeamPage() {
  return (
    <>
      <div className="content-header"><h3>Team Management</h3></div>
      <table className="data-table">
        <thead><tr><th>ID</th><th>Name</th><th>Username</th><th>Role</th><th>Department</th><th>Status</th></tr></thead>
        <tbody>
          {DEMO_STAFF.map(s => (
            <tr key={s.id}><td>{s.id}</td><td>{s.display_name}</td><td>{s.username}</td><td>{s.role.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}</td><td>{s.department}</td>
              <td><span className={`badge hos-status-${s.status}`}>{s.status.toUpperCase()}</span></td></tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

function TasksPage() {
  return (
    <>
      <div className="content-header"><h3>Task Management</h3><button className="btn btn-primary"><i className="fas fa-plus"></i> Create Task</button></div>
      <table className="data-table">
        <thead><tr><th>ID</th><th>Task</th><th>Priority</th><th>Status</th><th>Department</th><th>Assigned To</th><th>Action</th></tr></thead>
        <tbody>
          {DEMO_TASKS.map(t => {
            const staff = DEMO_STAFF.find(s => s.id === t.assigned_user_id)
            return (
              <tr key={t.task_id}><td>{t.task_id}</td><td>{t.title}</td>
                <td><span className={`badge hos-priority-${t.priority}`}>{t.priority.toUpperCase()}</span></td>
                <td><span className={`badge badge-${t.status}`}>{t.status}</span></td>
                <td>{t.department}</td><td>{staff?.display_name}</td>
                <td>{t.status === 'pending' ? <button className="btn btn-sm btn-primary">Start</button> : t.status === 'in_progress' ? <button className="btn btn-sm" style={{ background: '#22c55e', color: '#fff', borderColor: '#22c55e' }}>Done</button> : <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>—</span>}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </>
  )
}

// ============= ADMIN SHELL =============

type AdminPage = 'hos_dashboard' | 'tasks' | 'team' | 'dashboard' | 'patients' | 'doctors' | 'appointments' | 'billing' | 'pharmacy'

function AdminShell({ user, onLogout }: { user: any, onLogout: () => void }) {
  const [page, setPage] = useState<AdminPage>('hos_dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [theme, setTheme] = useState('light')

  const isAdmin = user.role === 'admin' || user.role === 'Administrator'

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    document.body.setAttribute('data-theme', next)
  }

  const navItems: { section: string, items: { key: AdminPage, icon: string, label: string, adminOnly?: boolean }[] }[] = [
    { section: 'Hospital OS', items: [
      { key: 'hos_dashboard', icon: 'fas fa-heartbeat', label: 'HOS Dashboard' },
      { key: 'tasks', icon: 'fas fa-tasks', label: 'Tasks' },
      { key: 'team', icon: 'fas fa-users-cog', label: 'Team' },
    ]},
    { section: 'Management', items: [
      { key: 'dashboard', icon: 'fas fa-tachometer-alt', label: 'Admin Dashboard', adminOnly: true },
      { key: 'patients', icon: 'fas fa-users', label: 'Patients' },
      { key: 'doctors', icon: 'fas fa-user-md', label: 'Doctors' },
      { key: 'appointments', icon: 'fas fa-calendar-check', label: 'Appointments' },
      { key: 'billing', icon: 'fas fa-file-invoice-dollar', label: 'Billing' },
      { key: 'pharmacy', icon: 'fas fa-pills', label: 'Pharmacy' },
    ]},
  ]

  const pageTitle: Record<AdminPage, string> = {
    hos_dashboard: 'Hospital Operating System', tasks: 'Tasks', team: 'Team',
    dashboard: 'Dashboard', patients: 'Patients', doctors: 'Doctors',
    appointments: 'Appointments', billing: 'Billing', pharmacy: 'Pharmacy',
  }

  const renderPage = () => {
    switch (page) {
      case 'hos_dashboard': return <HOSDashboardPage user={user} />
      case 'tasks': return <TasksPage />
      case 'team': return <TeamPage />
      case 'dashboard': return <DashboardPage />
      case 'patients': return <PatientsPage />
      case 'doctors': return <DoctorsPage />
      case 'appointments': return <AppointmentsPage />
      case 'billing': return <BillingPage />
      case 'pharmacy': return <PharmacyPage />
    }
  }

  return (
    <div className="admin-layout">
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <i className="fas fa-shield-alt"></i>
          <span className="sidebar-brand">MediVault</span>
        </div>
        <nav className="sidebar-nav">
          {navItems.map((section, si) => (
            <React.Fragment key={si}>
              {si > 0 && <div className="nav-divider"></div>}
              <div style={{ padding: '4px 14px', marginBottom: 4, ...(si === 0 ? { marginTop: 4 } : {}) }}>
                <span style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#475569' }}>{section.section}</span>
              </div>
              {section.items.filter(item => !item.adminOnly || isAdmin).map(item => (
                <button key={item.key} className={`nav-item ${page === item.key ? 'active' : ''}`} onClick={() => { setPage(item.key); setSidebarOpen(false) }}>
                  <i className={item.icon}></i><span>{item.label}</span>
                </button>
              ))}
            </React.Fragment>
          ))}
        </nav>
        <div className="sidebar-footer">
          <button className="nav-item" onClick={onLogout}><i className="fas fa-sign-out-alt"></i><span>Logout</span></button>
        </div>
      </aside>
      <main className="main-content">
        <header className="top-bar">
          <button className="btn btn-sm" onClick={() => setSidebarOpen(!sidebarOpen)} style={{ display: 'none', marginRight: 12 }}><i className="fas fa-bars"></i></button>
          <h2 className="page-title">{pageTitle[page]} {page === 'hos_dashboard' && <span className="badge" style={{ background: '#fef3c7', color: '#92400e', marginLeft: 8, fontSize: 11 }}>🚧 DEMO MODE</span>}</h2>
          <div className="top-bar-actions">
            <button className="btn btn-sm" onClick={toggleTheme} title="Toggle theme"><i className={theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon'}></i></button>
            <span className={`badge hos-status-${user.status || 'available'}`} style={{ padding: '4px 10px' }}>{(user.status || 'available').toUpperCase()}</span>
            <span className="admin-badge">
              <i className="fas fa-user-shield" style={{ marginRight: 4 }}></i>
              {user.display_name}
              <span style={{ color: 'var(--primary)', fontSize: 11, marginLeft: 4 }}>({(user.role || 'admin').replace('_', ' ')})</span>
            </span>
          </div>
        </header>
        <div className="content-area">
          {renderPage()}
        </div>
      </main>
    </div>
  )
}

// ============= ROOT APP =============

function App() {
  const [currentPage, setCurrentPage] = useState<'index' | 'login' | 'admin'>('index')
  const [user, setUser] = useState<any>(null)

  const handleLogin = (userData: any) => {
    setUser(userData)
    setCurrentPage('admin')
  }

  const handleLogout = () => {
    setUser(null)
    setCurrentPage('index')
  }

  if (currentPage === 'admin' && user) {
    return <AdminShell user={user} onLogout={handleLogout} />
  }
  if (currentPage === 'login') {
    return <LoginPage onNavigate={setCurrentPage as any} onLogin={handleLogin} />
  }
  return <IndexPage onNavigate={setCurrentPage as any} />
}

// ============= MOUNT =============

const styleEl = document.createElement('style')
styleEl.textContent = STYLES
document.head.appendChild(styleEl)

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
