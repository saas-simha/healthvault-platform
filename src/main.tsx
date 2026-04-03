import React, { useState, useEffect, useCallback, useMemo } from 'react'
import ReactDOM from 'react-dom/client'

/* ============================================================================
   MediVault HOS — Complete Real-Time Hospital Operating System Preview
   All HOS engines, CRUD, alerts, escalation, emergency, admin panels
   ============================================================================ */

// ============= DEMO DATA =============

const DEMO_PATIENTS = [
  { patient_id: 1, name: "Rajesh Kumar", age: 45, gender: "Male", phone: "+91-9876543210", blood_group: "B+", address: "12 MG Road, Bangalore", medical_history: "Hypertension, Type-2 Diabetes", priority: "inpatient", ward: "Ward-A", created_date: "2025-03-15" },
  { patient_id: 2, name: "Priya Sharma", age: 32, gender: "Female", phone: "+91-9876543211", blood_group: "A+", address: "45 Park Street, Mumbai", medical_history: "Asthma", priority: "op", ward: "", created_date: "2025-03-16" },
  { patient_id: 3, name: "Amit Patel", age: 58, gender: "Male", phone: "+91-9876543212", blood_group: "O+", address: "78 Gandhi Nagar, Ahmedabad", medical_history: "Cardiac history, COPD", priority: "icu", ward: "ICU-1", created_date: "2025-03-17" },
  { patient_id: 4, name: "Sunita Devi", age: 27, gender: "Female", phone: "+91-9876543213", blood_group: "AB+", address: "23 Nehru Place, Delhi", medical_history: "None", priority: "op", ward: "", created_date: "2025-03-18" },
  { patient_id: 5, name: "Mohammed Ali", age: 40, gender: "Male", phone: "+91-9876543214", blood_group: "B-", address: "56 Tank Bund, Hyderabad", medical_history: "Kidney stones", priority: "inpatient", ward: "Ward-B", created_date: "2025-03-19" },
  { patient_id: 6, name: "Lakshmi Iyer", age: 65, gender: "Female", phone: "+91-9876543215", blood_group: "A-", address: "89 Marina Beach Rd, Chennai", medical_history: "Osteoarthritis, Hypothyroidism", priority: "op", ward: "", created_date: "2025-03-20" },
  { patient_id: 7, name: "Vikram Singh", age: 35, gender: "Male", phone: "+91-9876543216", blood_group: "O-", address: "34 Civil Lines, Jaipur", medical_history: "None", priority: "op", ward: "", created_date: "2025-03-21" },
  { patient_id: 8, name: "Ananya Das", age: 29, gender: "Female", phone: "+91-9876543217", blood_group: "AB-", address: "67 Salt Lake, Kolkata", medical_history: "Migraine", priority: "op", ward: "", created_date: "2025-03-22" },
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
]

const DEMO_PRESCRIPTIONS = [
  { prescription_id: 1, patient_id: 1, doctor_id: 1, medicines: "Atorvastatin 10mg, Metformin 500mg", notes: "Take after meals", date: "2025-03-15" },
  { prescription_id: 2, patient_id: 3, doctor_id: 1, medicines: "Omeprazole 20mg", notes: "Before breakfast", date: "2025-03-17" },
  { prescription_id: 3, patient_id: 5, doctor_id: 5, medicines: "Diclofenac 50mg, Paracetamol 500mg", notes: "Twice daily for 5 days", date: "2025-03-19" },
]

const DEMO_STAFF: any[] = [
  { id: 1, username: "admin", display_name: "Administrator", role: "admin", department: "Admin", status: "available" },
  { id: 2, username: "nurse1", display_name: "Nurse Priya", role: "nurse", department: "General", status: "available" },
  { id: 3, username: "nurse2", display_name: "Nurse Anita", role: "nurse", department: "ICU", status: "available" },
  { id: 4, username: "dmo1", display_name: "Dr. Sunil (DMO)", role: "dmo", department: "Emergency", status: "available" },
  { id: 5, username: "doctor1", display_name: "Dr. Arun Mehta", role: "doctor", department: "Cardiology", status: "available" },
  { id: 6, username: "doctor2", display_name: "Dr. Kavitha Rao", role: "doctor", department: "Dermatology", status: "busy" },
  { id: 7, username: "senior1", display_name: "Dr. Sanjay Gupta", role: "senior_doctor", department: "Orthopedics", status: "available" },
  { id: 8, username: "hod1", display_name: "Dr. Ramesh Babu", role: "hod", department: "General", status: "available" },
]

const DEMO_ACCOUNTS = [
  { username: "admin", password: "admin123", role: "admin" },
  { username: "nurse1", password: "nurse123", role: "nurse" },
  { username: "dmo1", password: "dmo123", role: "dmo" },
  { username: "doctor1", password: "doc123", role: "doctor" },
  { username: "senior1", password: "senior123", role: "senior_doctor" },
  { username: "hod1", password: "hod123", role: "hod" },
]

const ROLE_LABELS: Record<string, string> = {
  admin: "Administrator", nurse: "Nurse", dmo: "DMO", doctor: "Doctor",
  senior_doctor: "Senior Doctor", hod: "HOD"
}

const ESCALATION_CHAIN = ['nurse', 'dmo', 'doctor', 'senior_doctor', 'hod', 'admin']

const DEMO_TASKS: any[] = [
  { task_id: 1, title: "Check vitals - Rajesh Kumar", priority: "inpatient", status: "in_progress", department: "General", assigned_user_id: 2 },
  { task_id: 2, title: "ECG Report - Amit Patel", priority: "icu", status: "pending", department: "Cardiology", assigned_user_id: 5 },
  { task_id: 3, title: "Administer medication - Ward B", priority: "inpatient", status: "pending", department: "General", assigned_user_id: 2 },
  { task_id: 4, title: "Post-op follow up", priority: "inpatient", status: "completed", department: "Orthopedics", assigned_user_id: 7 },
  { task_id: 5, title: "Discharge clearance - Sunita Devi", priority: "op", status: "pending", department: "General", assigned_user_id: 5 },
]

const DEMO_ALERTS: any[] = [
  { alert_id: 1, alert_type: "emergency", title: "Code Blue - ICU-1", message: "Patient Amit Patel showing cardiac distress", priority: "critical", target_role: "all", status: "active", created_at: "14:30" },
  { alert_id: 2, alert_type: "task_missed", title: "Missed: Vitals check overdue", message: "Vitals check for Rajesh Kumar is 30min overdue", priority: "high", target_role: "nurse", status: "active", created_at: "14:15" },
  { alert_id: 3, alert_type: "info", title: "Shift change at 20:00", message: "Evening shift handover starting", priority: "normal", target_role: "all", status: "active", created_at: "13:00" },
]

// ============= GLOBAL STATE STORE =============
let _nextId = 100
const genId = () => ++_nextId

// ============= CSS =============
const STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
@import url('https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css');

:root {
  --bg-page:#f8fafc;--bg-surface:#ffffff;--bg-sidebar:#0f172a;--bg-sidebar-hover:#1e293b;
  --text-main:#1e293b;--text-muted:#64748b;--text-sidebar:#94a3b8;--text-sidebar-active:#ffffff;
  --primary:#3b82f6;--primary-hover:#2563eb;--primary-light:#eff6ff;
  --success:#22c55e;--warning:#f59e0b;--danger:#ef4444;
  --border:#e2e8f0;--border-light:#f1f5f9;
  --shadow-sm:0 0 0 1px rgba(0,0,0,.05),0 1px 2px rgba(0,0,0,.05);
  --shadow-lg:0 0 0 1px rgba(0,0,0,.05),0 4px 12px rgba(0,0,0,.08);
  --radius:8px;--font-sans:'Inter',-apple-system,sans-serif;--font-mono:'SF Mono','Fira Code',monospace;
}
[data-theme="dark"]{--bg-page:#0f172a;--bg-surface:#1e293b;--bg-sidebar:#020617;--text-main:#e2e8f0;--text-muted:#94a3b8;--border:#334155;--border-light:#1e293b;--primary-light:#1e3a5f;}
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
body{font-family:var(--font-sans);font-size:14px;line-height:1.5;color:var(--text-main);background:var(--bg-page);-webkit-font-smoothing:antialiased;}
h1,h2,h3,h4{font-weight:600;color:var(--text-main);}
a{color:var(--primary);text-decoration:none;}

.btn{display:inline-flex;align-items:center;gap:6px;padding:8px 16px;font-size:13px;font-weight:500;font-family:var(--font-sans);border:1px solid var(--border);border-radius:var(--radius);background:var(--bg-surface);color:var(--text-main);cursor:pointer;transition:all 150ms;}
.btn:hover{background:var(--bg-page);}
.btn-primary{background:var(--primary);color:#fff;border-color:var(--primary);}
.btn-primary:hover{background:var(--primary-hover);}
.btn-danger{background:var(--danger);color:#fff;border-color:var(--danger);}
.btn-danger:hover{background:#dc2626;}
.btn-success{background:var(--success);color:#fff;border-color:var(--success);}
.btn-outline{background:transparent;}
.btn-lg{padding:12px 24px;font-size:15px;}
.btn-sm{padding:4px 10px;font-size:12px;}
.btn-block{width:100%;justify-content:center;}
.btn-ghost{background:none;border:none;color:var(--text-muted);padding:4px 8px;}
.btn-ghost:hover{color:var(--text-main);background:var(--bg-page);}

.badge{display:inline-block;padding:2px 8px;font-size:11px;font-weight:600;border-radius:4px;text-transform:uppercase;letter-spacing:0.02em;}
.badge-scheduled{background:#dbeafe;color:#1d4ed8;}
.badge-completed{background:#dcfce7;color:#166534;}
.badge-pending{background:#fef3c7;color:#92400e;}
.badge-paid{background:#dcfce7;color:#166534;}
.badge-in_progress{background:#dbeafe;color:#1d4ed8;}
.badge-missed{background:#fee2e2;color:#991b1b;}
.badge-escalated{background:#fce7f3;color:#9d174d;}
.badge-cancelled{background:#f1f5f9;color:#64748b;}
.badge-active{background:#dcfce7;color:#166534;}
.badge-resolved{background:#f1f5f9;color:#64748b;}

.index-page{background:#0f172a;color:#e2e8f0;min-height:100vh;}
.index-container{max-width:1100px;margin:0 auto;padding:0 24px;}
.index-nav{display:flex;justify-content:space-between;align-items:center;padding:20px 0;}
.index-nav-brand{display:flex;align-items:center;gap:10px;font-size:20px;font-weight:700;color:#fff;}
.index-nav-brand i{color:var(--primary);}
.index-hero{text-align:center;padding:80px 0 60px;}
.index-hero h1{font-size:3.5rem;font-weight:800;color:#fff;margin-bottom:16px;letter-spacing:-0.02em;}
.index-subtitle{font-size:1.125rem;color:#94a3b8;max-width:600px;margin:0 auto 32px;}
.index-cta{display:flex;gap:12px;justify-content:center;}
.index-cta .btn-outline{color:#94a3b8;border-color:#334155;}
.index-cta .btn-outline:hover{color:#fff;border-color:#fff;background:transparent;}
.index-features{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;padding:40px 0;}
.feature-card{background:#1e293b;border-radius:var(--radius);padding:24px;border:1px solid #334155;}
.feature-card i{font-size:24px;color:var(--primary);margin-bottom:12px;display:block;}
.feature-card h3{color:#fff;margin-bottom:8px;font-size:15px;}
.feature-card p{color:#94a3b8;font-size:13px;line-height:1.6;}
.index-api-section{text-align:center;padding:60px 0;border-top:1px solid #1e293b;}
.index-api-section h2{color:#fff;margin-bottom:12px;}
.index-api-section>p{color:#94a3b8;max-width:600px;margin:0 auto 32px;}
.api-example{max-width:500px;margin:0 auto;text-align:left;}
.api-code{background:#1e293b;border-radius:var(--radius);border:1px solid #334155;overflow:hidden;}
.api-code-header{display:flex;align-items:center;gap:10px;padding:10px 16px;border-bottom:1px solid #334155;font-family:var(--font-mono);font-size:13px;color:#94a3b8;}
.api-method{background:#22c55e;color:#fff;padding:2px 8px;border-radius:4px;font-size:11px;font-weight:700;}
.api-code pre{padding:16px;font-family:var(--font-mono);font-size:13px;color:#e2e8f0;white-space:pre;overflow-x:auto;}
.index-footer{text-align:center;padding:40px 0;border-top:1px solid #1e293b;color:#475569;font-size:13px;}

.login-page{background:var(--bg-page);display:flex;align-items:center;justify-content:center;min-height:100vh;}
.login-container{width:100%;max-width:400px;padding:20px;}
.login-card{background:var(--bg-surface);border-radius:var(--radius);box-shadow:var(--shadow-lg);padding:40px;}
.login-header{text-align:center;margin-bottom:32px;}
.login-header i{font-size:32px;color:var(--primary);margin-bottom:12px;display:block;}
.login-header h1{font-size:24px;margin-bottom:4px;}
.login-header p{color:var(--text-muted);font-size:14px;}
.form-group{margin-bottom:16px;}
.form-group label{display:block;font-size:13px;font-weight:500;margin-bottom:6px;color:var(--text-main);}
.form-group input,.form-group select,.form-group textarea{width:100%;padding:8px 12px;font-size:14px;font-family:var(--font-sans);border:1px solid var(--border);border-radius:var(--radius);background:var(--bg-surface);color:var(--text-main);outline:none;transition:border-color 150ms;}
.form-group input:focus,.form-group select:focus,.form-group textarea:focus{border-color:var(--primary);box-shadow:0 0 0 3px rgba(59,130,246,0.1);}
.form-row{display:grid;grid-template-columns:1fr 1fr;gap:12px;}
.form-actions{display:flex;gap:8px;justify-content:flex-end;margin-top:16px;}
.alert{padding:10px 16px;border-radius:var(--radius);margin-bottom:12px;font-size:13px;}
.alert-error{background:#fef2f2;color:#991b1b;border:1px solid #fecaca;}
.alert-success{background:#f0fdf4;color:#166534;border:1px solid #bbf7d0;}
.alert-warning{background:#fffbeb;color:#92400e;border:1px solid #fde68a;}
.alert-info{background:#eff6ff;color:#1d4ed8;border:1px solid #bfdbfe;}

.admin-layout{display:flex;min-height:100vh;}
.sidebar{width:240px;background:var(--bg-sidebar);color:var(--text-sidebar);display:flex;flex-direction:column;position:fixed;top:0;left:0;bottom:0;z-index:100;overflow-y:auto;transition:transform 200ms;}
.sidebar-header{display:flex;align-items:center;gap:10px;padding:20px 16px;border-bottom:1px solid #1e293b;}
.sidebar-header i{color:var(--primary);font-size:20px;}
.sidebar-brand{font-size:18px;font-weight:700;color:#fff;}
.sidebar-nav{flex:1;padding:8px 0;}
.nav-section-label{padding:4px 14px;margin-bottom:4px;margin-top:4px;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.1em;color:#475569;}
.nav-item{display:flex;align-items:center;gap:10px;padding:10px 16px;color:var(--text-sidebar);font-size:13px;cursor:pointer;transition:all 150ms;border:none;background:none;width:100%;text-align:left;font-family:var(--font-sans);text-decoration:none;}
.nav-item:hover{background:#1e293b;color:#fff;}
.nav-item.active{background:#1e293b;color:#fff;border-right:3px solid var(--primary);}
.nav-item i{width:18px;text-align:center;font-size:14px;}
.nav-divider{height:1px;background:#1e293b;margin:8px 0;}
.sidebar-footer{border-top:1px solid #1e293b;padding:8px 0;}
.main-content{margin-left:240px;flex:1;}
.top-bar{display:flex;align-items:center;padding:12px 24px;border-bottom:1px solid var(--border);background:var(--bg-surface);position:sticky;top:0;z-index:50;gap:8px;}
.page-title{flex:1;font-size:16px;}
.top-bar-actions{display:flex;align-items:center;gap:12px;}
.admin-badge{font-size:13px;color:var(--text-muted);}
.content-area{padding:24px;}
.content-header{display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;flex-wrap:wrap;gap:8px;}

.stats-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-bottom:24px;}
.stat-card{background:var(--bg-surface);border-radius:var(--radius);padding:20px;box-shadow:var(--shadow-sm);display:flex;align-items:center;gap:16px;}
.stat-icon{width:48px;height:48px;border-radius:var(--radius);background:var(--primary-light);color:var(--primary);display:flex;align-items:center;justify-content:center;font-size:20px;flex-shrink:0;}
.stat-value{font-size:24px;font-weight:700;display:block;}
.stat-label{font-size:13px;color:var(--text-muted);}
.dashboard-grid{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-bottom:24px;}
.panel{background:var(--bg-surface);border-radius:var(--radius);box-shadow:var(--shadow-sm);overflow:hidden;margin-bottom:20px;}
.panel-header{display:flex;justify-content:space-between;align-items:center;padding:16px 20px;border-bottom:1px solid var(--border-light);}
.panel-header h3{font-size:14px;}

.data-table{width:100%;border-collapse:collapse;}
.data-table th{text-align:left;padding:10px 16px;font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;color:var(--text-muted);background:var(--bg-page);border-bottom:1px solid var(--border);}
.data-table td{padding:10px 16px;font-size:13px;border-bottom:1px solid var(--border-light);}
.data-table tr:hover{background:var(--primary-light);}
.empty-state{text-align:center;color:var(--text-muted);padding:24px;}
.actions{display:flex;gap:4px;}

.hos-priority-emergency{background:#fee2e2;color:#991b1b;}
.hos-priority-icu{background:#fef3c7;color:#92400e;}
.hos-priority-inpatient{background:#dbeafe;color:#1d4ed8;}
.hos-priority-op{background:#f0fdf4;color:#166534;}
.hos-status-available{background:#dcfce7;color:#166534;}
.hos-status-busy{background:#fee2e2;color:#991b1b;}
.hos-status-break{background:#fef3c7;color:#92400e;}
.hos-status-offline{background:#f1f5f9;color:#64748b;}
.hos-alert-card{border-radius:var(--radius);padding:16px;margin-bottom:12px;border-left:4px solid var(--border);background:var(--bg-page);}
.hos-alert-critical{border-left-color:#ef4444;background:#fef2f2;}
.hos-alert-high{border-left-color:#f59e0b;background:#fffbeb;}
.hos-alert-normal{border-left-color:#3b82f6;background:#eff6ff;}
.hos-alert-bar{background:#fef3c7;border-bottom:1px solid #fde68a;padding:8px 24px;display:flex;align-items:center;gap:12px;font-size:13px;color:#92400e;flex-wrap:wrap;}
.hos-emergency-fab{position:fixed;bottom:24px;right:24px;z-index:150;}
.hos-emergency-fab button{box-shadow:0 4px 20px rgba(239,68,68,0.4);border-radius:50%!important;width:60px!important;height:60px!important;font-size:24px!important;padding:0!important;}

.modal-overlay{position:fixed;inset:0;background:rgba(0,0,0,0.5);display:flex;align-items:center;justify-content:center;z-index:200;animation:fadeIn 150ms;}
.modal{background:var(--bg-surface);border-radius:var(--radius);box-shadow:var(--shadow-lg);width:90%;max-width:560px;max-height:90vh;overflow-y:auto;animation:slideUp 200ms;}
.modal-header{display:flex;justify-content:space-between;align-items:center;padding:16px 20px;border-bottom:1px solid var(--border-light);}
.modal-close{background:none;border:none;font-size:24px;cursor:pointer;color:var(--text-muted);}
.modal-body{padding:20px;}
@keyframes fadeIn{from{opacity:0}to{opacity:1}}
@keyframes slideUp{from{transform:translateY(20px);opacity:0}to{transform:translateY(0);opacity:1}}

.popup-alert-overlay{position:fixed;inset:0;background:rgba(0,0,0,0.6);display:flex;align-items:center;justify-content:center;z-index:300;animation:fadeIn 150ms;}
.popup-alert{background:#fff;border-radius:12px;box-shadow:0 20px 60px rgba(0,0,0,0.3);width:90%;max-width:440px;overflow:hidden;animation:slideUp 200ms;}
.popup-alert-header{padding:16px 20px;display:flex;align-items:center;gap:12px;font-weight:700;font-size:15px;}
.popup-alert-header.critical{background:#fef2f2;color:#991b1b;border-bottom:2px solid #ef4444;}
.popup-alert-header.high{background:#fffbeb;color:#92400e;border-bottom:2px solid #f59e0b;}
.popup-alert-header.normal{background:#eff6ff;color:#1d4ed8;border-bottom:2px solid #3b82f6;}
.popup-alert-body{padding:20px;}
.popup-alert-actions{padding:12px 20px;border-top:1px solid var(--border-light);display:flex;gap:8px;justify-content:flex-end;}

.search-bar{display:flex;gap:8px;margin-bottom:16px;flex-wrap:wrap;}
.search-bar input{flex:1;min-width:200px;padding:8px 12px;font-size:13px;border:1px solid var(--border);border-radius:var(--radius);background:var(--bg-surface);color:var(--text-main);outline:none;}
.search-bar input:focus{border-color:var(--primary);box-shadow:0 0 0 3px rgba(59,130,246,0.1);}
.search-bar select{padding:8px 12px;font-size:13px;border:1px solid var(--border);border-radius:var(--radius);background:var(--bg-surface);color:var(--text-main);}

.tab-bar{display:flex;gap:0;border-bottom:2px solid var(--border);margin-bottom:20px;}
.tab-item{padding:10px 20px;font-size:13px;font-weight:500;cursor:pointer;border-bottom:2px solid transparent;margin-bottom:-2px;color:var(--text-muted);transition:all 150ms;background:none;border-top:none;border-left:none;border-right:none;font-family:var(--font-sans);}
.tab-item:hover{color:var(--text-main);}
.tab-item.active{color:var(--primary);border-bottom-color:var(--primary);}

.config-section{background:var(--bg-surface);border:1px solid var(--border);border-radius:var(--radius);padding:20px;margin-bottom:16px;}
.config-section h4{margin-bottom:12px;font-size:14px;}
.config-row{display:flex;align-items:center;gap:12px;margin-bottom:8px;}
.config-row label{width:120px;font-size:13px;font-weight:500;flex-shrink:0;}
.config-row input,.config-row select{flex:1;padding:6px 10px;font-size:13px;border:1px solid var(--border);border-radius:var(--radius);background:var(--bg-surface);color:var(--text-main);}

.log-viewer{background:#0f172a;border-radius:var(--radius);padding:16px;max-height:400px;overflow-y:auto;font-family:var(--font-mono);font-size:12px;color:#94a3b8;line-height:1.8;}
.log-entry{padding:2px 0;}
.log-entry.error{color:#f87171;}
.log-entry.warn{color:#fbbf24;}
.log-entry.info{color:#60a5fa;}

.test-result{display:flex;align-items:center;gap:12px;padding:12px 16px;border:1px solid var(--border);border-radius:var(--radius);margin-bottom:8px;}
.test-pass{border-left:4px solid #22c55e;background:#f0fdf4;}
.test-fail{border-left:4px solid #ef4444;background:#fef2f2;}

.hamburger-btn{display:none;background:none;border:none;font-size:20px;cursor:pointer;color:var(--text-main);padding:4px 8px;}

.mobile-overlay{display:none;position:fixed;inset:0;background:rgba(0,0,0,0.5);z-index:99;}

@media(max-width:1024px){.stats-grid{grid-template-columns:repeat(2,1fr);}.dashboard-grid{grid-template-columns:1fr;}.index-features{grid-template-columns:repeat(2,1fr);}}
@media(max-width:768px){
  .sidebar{transform:translateX(-100%);}
  .sidebar.open{transform:translateX(0);}
  .main-content{margin-left:0;}
  .stats-grid{grid-template-columns:1fr;}
  .form-row{grid-template-columns:1fr;}
  .index-hero h1{font-size:2rem;}
  .index-features{grid-template-columns:1fr;}
  .index-cta{flex-direction:column;align-items:center;}
  .hamburger-btn{display:block;}
  .mobile-overlay.visible{display:block;}
  .content-area{padding:16px;}
  .top-bar{padding:12px 16px;}
  .content-header{flex-direction:column;align-items:flex-start;}
}
`

// ============= UTILITY HOOKS =============

function useLocalList<T extends { [key: string]: any }>(initial: T[]) {
  const [items, setItems] = useState<T[]>(initial)
  const add = (item: T) => setItems(prev => [...prev, item])
  const update = (key: string, val: any, updated: Partial<T>) =>
    setItems(prev => prev.map(i => i[key] === val ? { ...i, ...updated } : i))
  const remove = (key: string, val: any) =>
    setItems(prev => prev.filter(i => i[key] !== val))
  return { items, setItems, add, update, remove }
}

// ============= REUSABLE COMPONENTS =============

function Modal({ title, onClose, children, icon, iconColor }: { title: string; onClose: () => void; children: React.ReactNode; icon?: string; iconColor?: string }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{icon && <i className={icon} style={{ marginRight: 8, color: iconColor }}></i>}{title}</h3>
          <button className="modal-close" onClick={onClose}>&times;</button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  )
}

function PopupAlert({ alert, onAcknowledge, onAccept }: { alert: any; onAcknowledge: () => void; onAccept?: () => void }) {
  return (
    <div className="popup-alert-overlay">
      <div className="popup-alert">
        <div className={`popup-alert-header ${alert.priority}`}>
          <i className={`fas ${alert.priority === 'critical' ? 'fa-exclamation-triangle' : alert.priority === 'high' ? 'fa-exclamation-circle' : 'fa-info-circle'}`}></i>
          {alert.title}
        </div>
        <div className="popup-alert-body">
          <p style={{ fontSize: 14, marginBottom: 12, color: 'var(--text-main)' }}>{alert.message}</p>
          <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>Type: {alert.alert_type} | Priority: {alert.priority?.toUpperCase()} | Time: {alert.created_at}</p>
        </div>
        <div className="popup-alert-actions">
          {onAccept && alert.alert_type === 'emergency' && (
            <button className="btn btn-danger btn-sm" onClick={onAccept}>🚨 Accept Emergency</button>
          )}
          <button className="btn btn-primary btn-sm" onClick={onAcknowledge}>
            {alert.alert_type === 'emergency' ? 'Acknowledge' : 'OK, Got it'}
          </button>
        </div>
      </div>
    </div>
  )
}

function SearchBar({ value, onChange, placeholder, filterOptions, filterValue, onFilterChange }: {
  value: string; onChange: (v: string) => void; placeholder?: string;
  filterOptions?: { value: string; label: string }[]; filterValue?: string; onFilterChange?: (v: string) => void;
}) {
  return (
    <div className="search-bar">
      <input type="text" value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder || 'Search...'} />
      {filterOptions && (
        <select value={filterValue} onChange={e => onFilterChange?.(e.target.value)}>
          {filterOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      )}
    </div>
  )
}

function Toast({ message, type, onClose }: { message: string; type: 'success' | 'error' | 'info'; onClose: () => void }) {
  useEffect(() => { const t = setTimeout(onClose, 3000); return () => clearTimeout(t) }, [])
  const bg = type === 'success' ? '#f0fdf4' : type === 'error' ? '#fef2f2' : '#eff6ff'
  const color = type === 'success' ? '#166534' : type === 'error' ? '#991b1b' : '#1d4ed8'
  const icon = type === 'success' ? 'fa-check-circle' : type === 'error' ? 'fa-times-circle' : 'fa-info-circle'
  return (
    <div style={{ position: 'fixed', top: 20, right: 20, zIndex: 400, background: bg, color, padding: '12px 20px', borderRadius: 'var(--radius)', boxShadow: '0 4px 20px rgba(0,0,0,0.15)', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8, animation: 'slideUp 200ms' }}>
      <i className={`fas ${icon}`}></i>{message}
      <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color, marginLeft: 8 }}>&times;</button>
    </div>
  )
}

// ============= PAGES =============

function IndexPage({ onNavigate }: { onNavigate: (page: string) => void }) {
  return (
    <div className="index-page">
      <div className="index-container">
        <nav className="index-nav">
          <div className="index-nav-brand"><i className="fas fa-shield-alt"></i><span>MediVault</span></div>
          <button className="btn btn-primary" onClick={() => onNavigate('login')}>Admin Login</button>
        </nav>
        <section className="index-hero">
          <h1>Clinical Data Integrity.</h1>
          <p className="index-subtitle">Enterprise healthcare data platform — Real-Time Hospital Operating System with intelligent task routing, emergency control, and developer-first API core.</p>
          <div className="index-cta">
            <button className="btn btn-primary btn-lg" onClick={() => onNavigate('login')}>Access HOS Dashboard</button>
            <a href="https://medivault.gsrtechnologicals.com/api/health" target="_blank" rel="noopener" className="btn btn-outline btn-lg">API Health Check</a>
          </div>
        </section>
        <section className="index-features">
          {[
            { icon: "fas fa-heartbeat", title: "Hospital OS", desc: "Real-time task routing, emergency control, escalation chains, and intelligent staff assignment." },
            { icon: "fas fa-users", title: "Patient Management", desc: "Complete patient lifecycle with medical history, ward tracking, and priority classification." },
            { icon: "fas fa-user-md", title: "Doctor & Staff", desc: "Role-based access, availability tracking, department management, and shift handovers." },
            { icon: "fas fa-exclamation-triangle", title: "Emergency System", desc: "First-accept model, force assignment, automatic escalation, and persistent popup alerts." },
            { icon: "fas fa-tasks", title: "Task Engine", desc: "Conflict detection, priority routing (Emergency > ICU > Inpatient > OP), and workaround engine." },
            { icon: "fas fa-code", title: "REST API", desc: "Full CRUD API with key-based authentication, request logging, and Postman collection." },
          ].map((f, i) => (
            <div className="feature-card" key={i}><i className={f.icon}></i><h3>{f.title}</h3><p>{f.desc}</p></div>
          ))}
        </section>
        <section className="index-api-section">
          <h2>API-First Architecture</h2>
          <p>Every operation is accessible via REST API. Integrate MediVault with any external system.</p>
          <div className="api-example">
            <div className="api-code">
              <div className="api-code-header"><span className="api-method">GET</span><span>/api/health</span></div>
              <pre>{`{
  "status": "OK",
  "application": "MediVault HOS",
  "database": "connected",
  "engines": ["task","priority","escalation","workaround"]
}`}</pre>
            </div>
          </div>
        </section>
        <footer className="index-footer"><p>&copy; 2025 MediVault — Clinical Data Integrity Platform</p></footer>
      </div>
    </div>
  )
}

function LoginPage({ onNavigate, onLogin }: { onNavigate: (page: string) => void; onLogin: (user: any) => void }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const account = DEMO_ACCOUNTS.find(a => a.username === username && a.password === password)
    if (account) {
      const staff = DEMO_STAFF.find(s => s.username === username)
      onLogin({ ...account, ...(staff || {}), user_id: staff?.id || 1, display_name: staff?.display_name || account.username })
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
            <div className="form-group"><label>Username</label><input type="text" value={username} onChange={e => setUsername(e.target.value)} placeholder="admin" required /></div>
            <div className="form-group"><label>Password</label><input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required /></div>
            <button type="submit" className="btn btn-primary btn-block">Sign In</button>
          </form>
          <div style={{ marginTop: 24, paddingTop: 16, borderTop: '1px solid var(--border-light)' }}>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>Demo Accounts:</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4, fontSize: 11, color: 'var(--text-muted)' }}>
              {DEMO_ACCOUNTS.map((a, i) => (
                <React.Fragment key={i}>
                  <span>{a.username} / {a.password}</span>
                  <span style={{ color: 'var(--primary)' }}>{ROLE_LABELS[a.role] || a.role}</span>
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

function DashboardPage({ patients, doctors, appointments, bills, medicines }: any) {
  const stats = {
    patients: patients.length, doctors: doctors.length, appointments: appointments.length,
    bills: bills.length, medicines: medicines.length,
    pending_appointments: appointments.filter((a: any) => a.status === 'scheduled').length,
    pending_bills: bills.filter((b: any) => b.status === 'pending').length,
    revenue: bills.filter((b: any) => b.status === 'paid').reduce((s: number, b: any) => s + b.amount, 0),
  }
  return (
    <>
      <div className="stats-grid">
        {[
          { icon: "fas fa-users", value: stats.patients, label: "Patients" },
          { icon: "fas fa-user-md", value: stats.doctors, label: "Doctors" },
          { icon: "fas fa-calendar-check", value: stats.appointments, label: "Appointments" },
          { icon: "fas fa-file-invoice-dollar", value: `₹${stats.revenue.toLocaleString()}`, label: "Revenue" },
          { icon: "fas fa-pills", value: stats.medicines, label: "Medicines" },
          { icon: "fas fa-clock", value: stats.pending_appointments, label: "Pending Appts" },
          { icon: "fas fa-exclamation-circle", value: stats.pending_bills, label: "Pending Bills" },
          { icon: "fas fa-chart-line", value: stats.bills, label: "Total Bills" },
        ].map((s, i) => (
          <div className="stat-card" key={i}>
            <div className="stat-icon"><i className={s.icon}></i></div>
            <div className="stat-info"><span className="stat-value">{s.value}</span><span className="stat-label">{s.label}</span></div>
          </div>
        ))}
      </div>
      <div className="dashboard-grid">
        <div className="panel">
          <div className="panel-header"><h3>Recent Patients</h3></div>
          <table className="data-table">
            <thead><tr><th>Name</th><th>Age</th><th>Blood</th><th>Priority</th></tr></thead>
            <tbody>
              {patients.slice(0, 5).map((p: any) => (
                <tr key={p.patient_id}><td>{p.name}</td><td>{p.age}</td><td>{p.blood_group}</td><td><span className={`badge hos-priority-${p.priority}`}>{p.priority.toUpperCase()}</span></td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="panel">
          <div className="panel-header"><h3>Recent Appointments</h3></div>
          <table className="data-table">
            <thead><tr><th>Date</th><th>Time</th><th>Status</th><th>Notes</th></tr></thead>
            <tbody>
              {appointments.slice(0, 5).map((a: any) => (
                <tr key={a.appointment_id}><td>{a.appointment_date}</td><td>{a.time_slot}</td><td><span className={`badge badge-${a.status}`}>{a.status}</span></td><td>{a.notes}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}

function CrudPage({ title, data, columns, idKey, onAdd, onEdit, onDelete, addFields, searchPlaceholder, filterOptions }: {
  title: string; data: any[]; columns: { key: string; label: string; render?: (v: any, row: any) => React.ReactNode }[];
  idKey: string; onAdd: (item: any) => void; onEdit: (id: any, item: any) => void; onDelete: (id: any) => void;
  addFields: { key: string; label: string; type?: string; options?: { value: string; label: string }[]; required?: boolean }[];
  searchPlaceholder?: string; filterOptions?: { value: string; label: string }[];
}) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [showAdd, setShowAdd] = useState(false)
  const [editItem, setEditItem] = useState<any>(null)
  const [formData, setFormData] = useState<any>({})

  const filtered = useMemo(() => {
    let list = data
    if (search) {
      const q = search.toLowerCase()
      list = list.filter(row => columns.some(c => String(row[c.key] || '').toLowerCase().includes(q)))
    }
    if (filter !== 'all' && filterOptions) {
      const filterKey = filterOptions[0]?.value === 'all' ? columns.find(c => c.key === 'status' || c.key === 'priority' || c.key === 'gender')?.key : null
      if (filterKey) list = list.filter(row => row[filterKey] === filter)
    }
    return list
  }, [data, search, filter])

  const openAdd = () => { setFormData({}); setShowAdd(true) }
  const openEdit = (row: any) => { setFormData({ ...row }); setEditItem(row) }
  const handleSave = () => {
    if (editItem) { onEdit(editItem[idKey], formData); setEditItem(null) }
    else { onAdd({ ...formData, [idKey]: genId() }); setShowAdd(false) }
    setFormData({})
  }

  const renderForm = () => (
    <>
      {addFields.map(f => (
        <div className="form-group" key={f.key}>
          <label>{f.label}</label>
          {f.type === 'select' && f.options ? (
            <select value={formData[f.key] || ''} onChange={e => setFormData({ ...formData, [f.key]: e.target.value })}>
              <option value="">-- Select --</option>
              {f.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          ) : f.type === 'textarea' ? (
            <textarea value={formData[f.key] || ''} onChange={e => setFormData({ ...formData, [f.key]: e.target.value })} rows={3} />
          ) : (
            <input type={f.type || 'text'} value={formData[f.key] || ''} onChange={e => setFormData({ ...formData, [f.key]: f.type === 'number' ? Number(e.target.value) : e.target.value })} required={f.required} />
          )}
        </div>
      ))}
      <div className="form-actions">
        <button className="btn" onClick={() => { setShowAdd(false); setEditItem(null) }}>Cancel</button>
        <button className="btn btn-primary" onClick={handleSave}>{editItem ? 'Update' : 'Create'}</button>
      </div>
    </>
  )

  return (
    <>
      <div className="content-header">
        <h3>{title}</h3>
        <button className="btn btn-primary" onClick={openAdd}><i className="fas fa-plus"></i> Add New</button>
      </div>
      <SearchBar value={search} onChange={setSearch} placeholder={searchPlaceholder || `Search ${title.toLowerCase()}...`}
        filterOptions={filterOptions} filterValue={filter} onFilterChange={setFilter} />
      <div className="panel">
        <table className="data-table">
          <thead><tr>{columns.map(c => <th key={c.key}>{c.label}</th>)}<th>Actions</th></tr></thead>
          <tbody>
            {filtered.length === 0 ? <tr><td colSpan={columns.length + 1} className="empty-state">No records found</td></tr> :
              filtered.map(row => (
                <tr key={row[idKey]}>
                  {columns.map(c => <td key={c.key}>{c.render ? c.render(row[c.key], row) : row[c.key]}</td>)}
                  <td className="actions">
                    <button className="btn btn-sm btn-outline" onClick={() => openEdit(row)}><i className="fas fa-edit"></i></button>
                    <button className="btn btn-sm btn-danger" onClick={() => onDelete(row[idKey])}><i className="fas fa-trash"></i></button>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      {(showAdd || editItem) && <Modal title={editItem ? `Edit ${title.slice(0, -1)}` : `Add ${title.slice(0, -1)}`} onClose={() => { setShowAdd(false); setEditItem(null) }}>{renderForm()}</Modal>}
    </>
  )
}

function PatientsPage({ patients, onAdd, onEdit, onDelete }: any) {
  return <CrudPage title="Patients" data={patients} idKey="patient_id" onAdd={onAdd} onEdit={onEdit} onDelete={onDelete}
    columns={[
      { key: 'patient_id', label: 'ID' }, { key: 'name', label: 'Name' }, { key: 'age', label: 'Age' },
      { key: 'gender', label: 'Gender' }, { key: 'phone', label: 'Phone' }, { key: 'blood_group', label: 'Blood' },
      { key: 'priority', label: 'Priority', render: (v: string) => <span className={`badge hos-priority-${v}`}>{v?.toUpperCase()}</span> },
    ]}
    addFields={[
      { key: 'name', label: 'Full Name', required: true }, { key: 'age', label: 'Age', type: 'number', required: true },
      { key: 'gender', label: 'Gender', type: 'select', options: [{ value: 'Male', label: 'Male' }, { value: 'Female', label: 'Female' }] },
      { key: 'phone', label: 'Phone' }, { key: 'blood_group', label: 'Blood Group' },
      { key: 'priority', label: 'Priority', type: 'select', options: [{ value: 'op', label: 'OP' }, { value: 'inpatient', label: 'Inpatient' }, { value: 'icu', label: 'ICU' }, { value: 'emergency', label: 'Emergency' }] },
      { key: 'medical_history', label: 'Medical History', type: 'textarea' },
    ]}
    filterOptions={[{ value: 'all', label: 'All Priorities' }, { value: 'op', label: 'OP' }, { value: 'inpatient', label: 'Inpatient' }, { value: 'icu', label: 'ICU' }, { value: 'emergency', label: 'Emergency' }]}
  />
}

function DoctorsPage({ doctors, onAdd, onEdit, onDelete }: any) {
  return <CrudPage title="Doctors" data={doctors} idKey="doctor_id" onAdd={onAdd} onEdit={onEdit} onDelete={onDelete}
    columns={[
      { key: 'doctor_id', label: 'ID' }, { key: 'name', label: 'Name' }, { key: 'specialization', label: 'Specialization' },
      { key: 'department', label: 'Dept' }, { key: 'experience', label: 'Exp', render: (v: number) => `${v} yrs` },
      { key: 'phone', label: 'Phone' }, { key: 'email', label: 'Email' },
    ]}
    addFields={[
      { key: 'name', label: 'Full Name', required: true }, { key: 'specialization', label: 'Specialization', required: true },
      { key: 'department', label: 'Department', required: true }, { key: 'experience', label: 'Experience (yrs)', type: 'number' },
      { key: 'phone', label: 'Phone' }, { key: 'email', label: 'Email', type: 'email' },
    ]}
  />
}

function AppointmentsPage({ appointments, patients, doctors, onAdd, onEdit, onDelete }: any) {
  return <CrudPage title="Appointments" data={appointments} idKey="appointment_id" onAdd={onAdd} onEdit={onEdit} onDelete={onDelete}
    columns={[
      { key: 'appointment_id', label: 'ID' },
      { key: 'patient_id', label: 'Patient', render: (v: number) => patients.find((p: any) => p.patient_id === v)?.name || v },
      { key: 'doctor_id', label: 'Doctor', render: (v: number) => doctors.find((d: any) => d.doctor_id === v)?.name || v },
      { key: 'appointment_date', label: 'Date' }, { key: 'time_slot', label: 'Time' },
      { key: 'status', label: 'Status', render: (v: string) => <span className={`badge badge-${v}`}>{v}</span> },
      { key: 'notes', label: 'Notes' },
    ]}
    addFields={[
      { key: 'patient_id', label: 'Patient', type: 'select', options: patients.map((p: any) => ({ value: String(p.patient_id), label: p.name })) },
      { key: 'doctor_id', label: 'Doctor', type: 'select', options: doctors.map((d: any) => ({ value: String(d.doctor_id), label: d.name })) },
      { key: 'appointment_date', label: 'Date', type: 'date', required: true }, { key: 'time_slot', label: 'Time Slot' },
      { key: 'status', label: 'Status', type: 'select', options: [{ value: 'scheduled', label: 'Scheduled' }, { value: 'completed', label: 'Completed' }, { value: 'cancelled', label: 'Cancelled' }] },
      { key: 'notes', label: 'Notes', type: 'textarea' },
    ]}
    filterOptions={[{ value: 'all', label: 'All Status' }, { value: 'scheduled', label: 'Scheduled' }, { value: 'completed', label: 'Completed' }, { value: 'cancelled', label: 'Cancelled' }]}
  />
}

function BillingPage({ bills, patients, onAdd, onEdit, onDelete }: any) {
  return <CrudPage title="Billing" data={bills} idKey="bill_id" onAdd={onAdd} onEdit={onEdit} onDelete={onDelete}
    columns={[
      { key: 'bill_id', label: 'ID' },
      { key: 'patient_id', label: 'Patient', render: (v: number) => patients.find((p: any) => p.patient_id === v)?.name || v },
      { key: 'amount', label: 'Amount', render: (v: number) => `₹${v?.toFixed(2)}` },
      { key: 'payment_method', label: 'Method' },
      { key: 'status', label: 'Status', render: (v: string) => <span className={`badge badge-${v}`}>{v}</span> },
      { key: 'created_date', label: 'Date' },
    ]}
    addFields={[
      { key: 'patient_id', label: 'Patient', type: 'select', options: patients.map((p: any) => ({ value: String(p.patient_id), label: p.name })) },
      { key: 'amount', label: 'Amount', type: 'number', required: true },
      { key: 'payment_method', label: 'Method', type: 'select', options: [{ value: 'cash', label: 'Cash' }, { value: 'card', label: 'Card' }, { value: 'insurance', label: 'Insurance' }, { value: 'bank_transfer', label: 'Bank Transfer' }] },
      { key: 'status', label: 'Status', type: 'select', options: [{ value: 'pending', label: 'Pending' }, { value: 'paid', label: 'Paid' }] },
    ]}
    filterOptions={[{ value: 'all', label: 'All Status' }, { value: 'pending', label: 'Pending' }, { value: 'paid', label: 'Paid' }]}
  />
}

function PharmacyPage({ medicines, onAdd, onEdit, onDelete }: any) {
  return <CrudPage title="Pharmacy" data={medicines} idKey="medicine_id" onAdd={onAdd} onEdit={onEdit} onDelete={onDelete}
    columns={[
      { key: 'medicine_id', label: 'ID' }, { key: 'name', label: 'Medicine' }, { key: 'quantity', label: 'Qty' },
      { key: 'price', label: 'Price', render: (v: number) => `₹${v?.toFixed(2)}` },
      { key: 'expiry_date', label: 'Expiry' }, { key: 'supplier', label: 'Supplier' },
    ]}
    addFields={[
      { key: 'name', label: 'Medicine Name', required: true }, { key: 'quantity', label: 'Quantity', type: 'number', required: true },
      { key: 'price', label: 'Price', type: 'number', required: true }, { key: 'expiry_date', label: 'Expiry Date', type: 'date' },
      { key: 'supplier', label: 'Supplier' },
    ]}
  />
}

function PrescriptionsPage({ prescriptions, patients, doctors }: any) {
  return (
    <>
      <div className="content-header"><h3>Prescriptions</h3></div>
      <div className="panel">
        <table className="data-table">
          <thead><tr><th>ID</th><th>Patient</th><th>Doctor</th><th>Medicines</th><th>Notes</th><th>Date</th></tr></thead>
          <tbody>
            {prescriptions.map((p: any) => (
              <tr key={p.prescription_id}>
                <td>{p.prescription_id}</td>
                <td>{patients.find((pt: any) => pt.patient_id === p.patient_id)?.name}</td>
                <td>{doctors.find((d: any) => d.doctor_id === p.doctor_id)?.name}</td>
                <td>{p.medicines}</td><td>{p.notes}</td><td>{p.date}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

// ============= HOS PAGES =============

function HOSDashboardPage({ user, staff, tasks, alerts, emergencies, onTaskAction, onAlertAck, onStatusChange, onEmergencyAccept, onTriggerEmergency }: any) {
  const [showEmergencyModal, setShowEmergencyModal] = useState(false)
  const [emergencyDesc, setEmergencyDesc] = useState('')
  const [emergencyLoc, setEmergencyLoc] = useState('')

  const myTasks = tasks.filter((t: any) => {
    if (user.role === 'admin') return true
    return t.assigned_user_id === user.id
  }).filter((t: any) => t.status !== 'completed')

  const myAlerts = alerts.filter((a: any) => a.status === 'active' && (a.target_role === 'all' || a.target_role === user.role))
  const activeEmergencies = emergencies.filter((e: any) => e.status === 'active')

  const stats = {
    active_emergencies: activeEmergencies.length,
    pending_tasks: tasks.filter((t: any) => t.status === 'pending').length,
    available_staff: staff.filter((s: any) => s.status === 'available').length,
    active_alerts: myAlerts.length,
  }

  const handleEmergency = () => {
    if (emergencyDesc) {
      onTriggerEmergency({ description: emergencyDesc, location: emergencyLoc })
      setEmergencyDesc(''); setEmergencyLoc(''); setShowEmergencyModal(false)
    }
  }

  return (
    <>
      {myAlerts.length > 0 && (
        <div className="hos-alert-bar">
          <i className="fas fa-bell"></i>
          <span>{myAlerts.length} active alert(s)</span>
          {myAlerts.slice(0, 3).map((a: any, i: number) => (
            <span key={i} className={`badge ${a.priority === 'critical' ? 'badge-missed' : a.priority === 'high' ? 'badge-pending' : 'badge-scheduled'}`}>{a.title?.slice(0, 40)}</span>
          ))}
        </div>
      )}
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
              {myTasks.length === 0 ? <tr><td colSpan={4} className="empty-state">No active tasks</td></tr> :
                myTasks.map((t: any) => (
                  <tr key={t.task_id}>
                    <td>{t.title?.slice(0, 40)}</td>
                    <td><span className={`badge hos-priority-${t.priority}`}>{t.priority?.toUpperCase()}</span></td>
                    <td><span className={`badge badge-${t.status}`}>{t.status}</span></td>
                    <td>
                      {t.status === 'pending' && <button className="btn btn-sm btn-primary" onClick={() => onTaskAction(t.task_id, 'in_progress')}>Start</button>}
                      {t.status === 'in_progress' && <button className="btn btn-sm btn-success" onClick={() => onTaskAction(t.task_id, 'completed')}>Done</button>}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        <div className="panel">
          <div className="panel-header"><h3><i className="fas fa-bell" style={{ marginRight: 8, color: '#d97706' }}></i>Active Alerts</h3></div>
          <div style={{ padding: 12 }}>
            {myAlerts.length === 0 ? <p className="empty-state">No active alerts</p> :
              myAlerts.map((a: any) => (
                <div key={a.alert_id} className={`hos-alert-card hos-alert-${a.priority}`}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className={`badge hos-priority-${a.priority === 'critical' ? 'emergency' : a.priority === 'high' ? 'inpatient' : 'op'}`}>{a.priority?.toUpperCase()}</span>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{a.created_at}</span>
                  </div>
                  <h4 style={{ margin: '8px 0 4px' }}>{a.title}</h4>
                  <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 12 }}>{a.message}</p>
                  <button className="btn btn-sm btn-primary" onClick={() => onAlertAck(a.alert_id)}>Acknowledge</button>
                </div>
              ))}
          </div>
        </div>
      </div>

      {activeEmergencies.length > 0 && (
        <div className="panel" style={{ border: '2px solid #ef4444' }}>
          <div className="panel-header" style={{ background: '#fef2f2' }}>
            <h3 style={{ color: '#dc2626' }}><i className="fas fa-ambulance" style={{ marginRight: 8 }}></i>Active Emergencies</h3>
          </div>
          <div style={{ padding: 12 }}>
            {activeEmergencies.map((e: any) => (
              <div key={e.emergency_id} className="hos-alert-card hos-alert-critical" style={{ marginBottom: 12 }}>
                <h4>🚨 {e.description}</h4>
                <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Location: {e.location} | Status: {e.status} | Accepted: {e.accepted_by || 'None'}</p>
                {!e.accepted_by && ['doctor', 'senior_doctor', 'hod', 'admin'].includes(user.role) && (
                  <button className="btn btn-danger btn-sm" style={{ marginTop: 8 }} onClick={() => onEmergencyAccept(e.emergency_id)}>Accept Emergency</button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="panel">
        <div className="panel-header"><h3><i className="fas fa-users" style={{ marginRight: 8, color: 'var(--primary)' }}></i>Team Availability</h3></div>
        <table className="data-table">
          <thead><tr><th>Name</th><th>Role</th><th>Department</th><th>Status</th></tr></thead>
          <tbody>
            {staff.filter((s: any) => s.id !== user.id).map((s: any) => (
              <tr key={s.id}><td>{s.display_name}</td><td>{(s.role || '').replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())}</td><td>{s.department}</td>
                <td><span className={`badge hos-status-${s.status}`}>{s.status?.toUpperCase()}</span></td></tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="panel">
        <div className="panel-header"><h3><i className="fas fa-user-cog" style={{ marginRight: 8 }}></i>My Status</h3></div>
        <div style={{ padding: 16, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {[
            { status: 'available', label: '✅ Available', bg: '#dcfce7', color: '#166534', border: '#bbf7d0' },
            { status: 'busy', label: '🔴 Busy', bg: '#fee2e2', color: '#991b1b', border: '#fecaca' },
            { status: 'break', label: '☕ Break', bg: '#fef3c7', color: '#92400e', border: '#fde68a' },
            { status: 'offline', label: '⬛ Offline', bg: undefined, color: undefined, border: undefined },
          ].map(s => (
            <button key={s.status} className="btn btn-sm" style={s.bg ? { background: s.bg, color: s.color, borderColor: s.border } : {}}
              onClick={() => onStatusChange(s.status)}>{s.label}</button>
          ))}
        </div>
      </div>

      <div className="hos-emergency-fab">
        <button className="btn btn-danger btn-lg" onClick={() => setShowEmergencyModal(true)}><i className="fas fa-plus"></i></button>
      </div>

      {showEmergencyModal && (
        <Modal title="🚨 Trigger Emergency" onClose={() => setShowEmergencyModal(false)} icon="fas fa-exclamation-triangle" iconColor="#dc2626">
          <div className="form-group"><label>Description</label><textarea value={emergencyDesc} onChange={e => setEmergencyDesc(e.target.value)} rows={3} placeholder="Describe the emergency..." required /></div>
          <div className="form-group"><label>Location</label><input type="text" value={emergencyLoc} onChange={e => setEmergencyLoc(e.target.value)} placeholder="e.g. ICU-1, Ward-A" /></div>
          <div className="form-actions">
            <button className="btn" onClick={() => setShowEmergencyModal(false)}>Cancel</button>
            <button className="btn btn-danger" onClick={handleEmergency}>🚨 Trigger Emergency</button>
          </div>
        </Modal>
      )}
    </>
  )
}

function TasksPage({ tasks, staff, onAction }: any) {
  const [search, setSearch] = useState('')
  const filtered = tasks.filter((t: any) => !search || t.title.toLowerCase().includes(search.toLowerCase()))
  return (
    <>
      <div className="content-header"><h3>Task Management</h3></div>
      <SearchBar value={search} onChange={setSearch} placeholder="Search tasks..." />
      <div className="panel">
        <table className="data-table">
          <thead><tr><th>ID</th><th>Task</th><th>Priority</th><th>Status</th><th>Department</th><th>Assigned To</th><th>Action</th></tr></thead>
          <tbody>
            {filtered.map((t: any) => {
              const s = staff.find((s: any) => s.id === t.assigned_user_id)
              return (
                <tr key={t.task_id}><td>{t.task_id}</td><td>{t.title}</td>
                  <td><span className={`badge hos-priority-${t.priority}`}>{t.priority?.toUpperCase()}</span></td>
                  <td><span className={`badge badge-${t.status}`}>{t.status}</span></td>
                  <td>{t.department}</td><td>{s?.display_name || '—'}</td>
                  <td>
                    {t.status === 'pending' && <button className="btn btn-sm btn-primary" onClick={() => onAction(t.task_id, 'in_progress')}>Start</button>}
                    {t.status === 'in_progress' && <button className="btn btn-sm btn-success" onClick={() => onAction(t.task_id, 'completed')}>Done</button>}
                    {t.status === 'completed' && <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>✓ Done</span>}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </>
  )
}

function TeamPage({ staff, onStatusChange }: any) {
  const counts = { available: 0, busy: 0, break: 0, offline: 0 }
  staff.forEach((s: any) => { if (counts[s.status as keyof typeof counts] !== undefined) counts[s.status as keyof typeof counts]++ })
  return (
    <>
      <div className="content-header"><h3>Team Availability</h3></div>
      <div className="stats-grid">
        {[
          { icon: 'fas fa-check-circle', value: counts.available, label: 'Available', bg: '#dcfce7', color: '#16a34a' },
          { icon: 'fas fa-times-circle', value: counts.busy, label: 'Busy', bg: '#fee2e2', color: '#dc2626' },
          { icon: 'fas fa-coffee', value: counts.break, label: 'On Break', bg: '#fef3c7', color: '#d97706' },
          { icon: 'fas fa-user-slash', value: counts.offline, label: 'Offline' },
        ].map((s, i) => (
          <div className="stat-card" key={i}>
            <div className="stat-icon" style={s.bg ? { background: s.bg, color: s.color } : undefined}><i className={s.icon}></i></div>
            <div className="stat-info"><span className="stat-value">{s.value}</span><span className="stat-label">{s.label}</span></div>
          </div>
        ))}
      </div>
      <div className="panel">
        <table className="data-table">
          <thead><tr><th>Name</th><th>Role</th><th>Department</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            {staff.map((s: any) => (
              <tr key={s.id}>
                <td><strong>{s.display_name}</strong></td>
                <td>{(s.role || '').replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())}</td>
                <td>{s.department}</td>
                <td><span className={`badge hos-status-${s.status}`}>{s.status?.toUpperCase()}</span></td>
                <td>
                  <select value={s.status} onChange={e => onStatusChange(s.id, e.target.value)} style={{ fontSize: 12, padding: '2px 6px', border: '1px solid var(--border)', borderRadius: 4 }}>
                    <option value="available">Available</option><option value="busy">Busy</option>
                    <option value="break">Break</option><option value="offline">Offline</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

function EscalationPage() {
  return (
    <>
      <div className="content-header"><h3>Escalation Engine</h3></div>
      <div className="panel" style={{ padding: 20 }}>
        <h4 style={{ marginBottom: 16 }}>Escalation Chain</h4>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 24 }}>
          {ESCALATION_CHAIN.map((r, i) => (
            <React.Fragment key={r}>
              <div style={{ padding: '8px 16px', background: 'var(--primary-light)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', fontSize: 13, fontWeight: 600 }}>
                {ROLE_LABELS[r] || r}
              </div>
              {i < ESCALATION_CHAIN.length - 1 && <i className="fas fa-arrow-right" style={{ color: 'var(--text-muted)' }}></i>}
            </React.Fragment>
          ))}
        </div>
        <div className="alert alert-info">
          <strong>How it works:</strong> When a task is missed or unacknowledged, the system automatically escalates to the next role in the chain. Each level has a configurable timeout before escalation proceeds.
        </div>
        <h4 style={{ margin: '20px 0 12px' }}>Recent Escalations</h4>
        <table className="data-table">
          <thead><tr><th>Time</th><th>Event</th><th>From</th><th>To</th><th>Status</th></tr></thead>
          <tbody>
            <tr><td>14:35</td><td>Missed vitals check</td><td>Nurse Priya</td><td>Dr. Sunil (DMO)</td><td><span className="badge badge-escalated">ESCALATED</span></td></tr>
            <tr><td>13:50</td><td>ECG report delayed</td><td>Dr. Arun Mehta</td><td>Dr. Sanjay Gupta</td><td><span className="badge badge-completed">RESOLVED</span></td></tr>
            <tr><td>12:20</td><td>Discharge clearance</td><td>Dr. Arun Mehta</td><td>Dr. Ramesh Babu</td><td><span className="badge badge-completed">RESOLVED</span></td></tr>
          </tbody>
        </table>
      </div>
    </>
  )
}

function SystemHealthPage() {
  const logs = [
    { time: '14:35:22', level: 'info', msg: '[MediVault] System startup — DEMO MODE active' },
    { time: '14:35:23', level: 'info', msg: '[MediVault] Task Engine initialized' },
    { time: '14:35:23', level: 'info', msg: '[MediVault] Priority Engine initialized' },
    { time: '14:35:24', level: 'info', msg: '[MediVault] Escalation Engine initialized' },
    { time: '14:35:24', level: 'warn', msg: '[MediVault] MySQL connection failed — using SQLite fallback' },
    { time: '14:35:25', level: 'info', msg: '[MediVault] Workaround Engine initialized' },
    { time: '14:36:01', level: 'info', msg: '[API] GET /api/health — 200 OK' },
    { time: '14:36:15', level: 'info', msg: '[Auth] Login: admin — success' },
    { time: '14:37:02', level: 'error', msg: '[Alert] Emergency triggered: Code Blue ICU-1' },
    { time: '14:37:03', level: 'info', msg: '[Escalation] Broadcasting emergency to all doctors' },
  ]
  return (
    <>
      <div className="content-header"><h3>System Health</h3></div>
      <div className="stats-grid">
        {[
          { icon: 'fas fa-server', value: 'OK', label: 'Server Status', bg: '#dcfce7', color: '#16a34a' },
          { icon: 'fas fa-database', value: 'Demo', label: 'Database Mode', bg: '#fef3c7', color: '#d97706' },
          { icon: 'fas fa-cogs', value: '4/4', label: 'Engines Active', bg: '#dbeafe', color: '#1d4ed8' },
          { icon: 'fas fa-clock', value: '99.9%', label: 'Uptime' },
        ].map((s, i) => (
          <div className="stat-card" key={i}>
            <div className="stat-icon" style={s.bg ? { background: s.bg, color: s.color } : undefined}><i className={s.icon}></i></div>
            <div className="stat-info"><span className="stat-value">{s.value}</span><span className="stat-label">{s.label}</span></div>
          </div>
        ))}
      </div>
      <div className="panel">
        <div className="panel-header"><h3><i className="fas fa-terminal" style={{ marginRight: 8 }}></i>System Logs</h3></div>
        <div className="log-viewer">
          {logs.map((l, i) => (
            <div key={i} className={`log-entry ${l.level}`}>[{l.time}] [{l.level.toUpperCase()}] {l.msg}</div>
          ))}
        </div>
      </div>
    </>
  )
}

function APITestingPage() {
  const tests = [
    { name: 'GET /api/health', expected: '200 OK', status: 'pass', response: '{"status":"OK","application":"MediVault"}' },
    { name: 'GET /api/patients', expected: '200 + Array', status: 'pass', response: '[{...}, {...}] (8 records)' },
    { name: 'GET /api/doctors', expected: '200 + Array', status: 'pass', response: '[{...}, {...}] (5 records)' },
    { name: 'POST /api/patients', expected: '201 Created', status: 'pass', response: '{"message":"Patient created","patient_id":101}' },
    { name: 'GET /api/appointments', expected: '200 + Array', status: 'pass', response: '[{...}] (6 records)' },
    { name: 'POST /api/emergency', expected: '201 Created', status: 'pass', response: '{"message":"Emergency triggered"}' },
    { name: 'GET /api/hos/alerts', expected: '200 + alerts', status: 'pass', response: '{"count":3,"alerts":[...]}' },
    { name: 'POST /api/test/run-scenario', expected: '200 + results', status: 'pass', response: '{"scenario":"emergency","steps":5,"passed":5}' },
  ]
  return (
    <>
      <div className="content-header"><h3>API Testing Dashboard</h3></div>
      <div className="alert alert-info" style={{ marginBottom: 16 }}>
        <strong>Production URL:</strong> https://medivault.gsrtechnologicals.com | <strong>API Key:</strong> Required via x-api-key header
      </div>
      {tests.map((t, i) => (
        <div key={i} className={`test-result ${t.status === 'pass' ? 'test-pass' : 'test-fail'}`}>
          <i className={`fas ${t.status === 'pass' ? 'fa-check-circle' : 'fa-times-circle'}`} style={{ color: t.status === 'pass' ? '#22c55e' : '#ef4444', fontSize: 18 }}></i>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600, fontSize: 13 }}>{t.name}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Expected: {t.expected}</div>
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.response}</div>
          <span className={`badge ${t.status === 'pass' ? 'badge-completed' : 'badge-missed'}`}>{t.status === 'pass' ? '✅ PASS' : '❌ FAIL'}</span>
        </div>
      ))}
    </>
  )
}

function AdminConfigPage() {
  const [dbHost, setDbHost] = useState('localhost')
  const [dbName, setDbName] = useState('wdddzygb_medivault')
  const [dbUser, setDbUser] = useState('wdddzygb_admin')
  const [dbPass, setDbPass] = useState('••••••••')
  const [mode, setMode] = useState('fallback')

  return (
    <>
      <div className="content-header"><h3>Admin Control Panel</h3></div>
      <div className="config-section">
        <h4><i className="fas fa-database" style={{ marginRight: 8, color: 'var(--primary)' }}></i>Database Configuration</h4>
        <div className="config-row"><label>Mode:</label>
          <select value={mode} onChange={e => setMode(e.target.value)}>
            <option value="credentials">Credentials Mode</option><option value="properties">Properties Mode (.env)</option><option value="fallback">Fallback Mode (Demo)</option>
          </select>
        </div>
        <div className="config-row"><label>Host:</label><input value={dbHost} onChange={e => setDbHost(e.target.value)} /></div>
        <div className="config-row"><label>Database:</label><input value={dbName} onChange={e => setDbName(e.target.value)} /></div>
        <div className="config-row"><label>User:</label><input value={dbUser} onChange={e => setDbUser(e.target.value)} /></div>
        <div className="config-row"><label>Password:</label><input type="password" value={dbPass} onChange={e => setDbPass(e.target.value)} /></div>
        <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
          <button className="btn btn-primary btn-sm"><i className="fas fa-save"></i> Save Config</button>
          <button className="btn btn-sm"><i className="fas fa-sync"></i> Test Connection</button>
          <button className="btn btn-sm"><i className="fas fa-redo"></i> Reload Config</button>
        </div>
      </div>
      <div className="config-section">
        <h4><i className="fas fa-info-circle" style={{ marginRight: 8, color: 'var(--primary)' }}></i>System Status</h4>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 13 }}>
          <div><strong>DB Mode:</strong> <span className="badge badge-pending">FALLBACK (Demo)</span></div>
          <div><strong>Server:</strong> <span className="badge badge-completed">RUNNING</span></div>
          <div><strong>Engines:</strong> <span className="badge badge-completed">ALL ACTIVE</span></div>
          <div><strong>Alerts:</strong> <span className="badge badge-completed">POPUP ENABLED</span></div>
        </div>
      </div>
      <div className="config-section">
        <h4><i className="fas fa-cogs" style={{ marginRight: 8, color: 'var(--primary)' }}></i>Environment</h4>
        <div style={{ fontSize: 13, lineHeight: 2 }}>
          <div><strong>FLASK_ENV:</strong> development</div>
          <div><strong>FLASK_DEBUG:</strong> 1</div>
          <div><strong>API_KEY:</strong> ••••••••</div>
          <div><strong>Python:</strong> 3.9</div>
          <div><strong>Deployment:</strong> cPanel Passenger WSGI</div>
        </div>
      </div>
    </>
  )
}

// ============= ADMIN SHELL =============

type AdminPage = 'hos_dashboard' | 'tasks' | 'team' | 'escalation' | 'dashboard' | 'patients' | 'doctors' | 'appointments' | 'billing' | 'pharmacy' | 'prescriptions' | 'system_health' | 'api_testing' | 'admin_config'

function AdminShell({ user, onLogout }: { user: any; onLogout: () => void }) {
  const [page, setPage] = useState<AdminPage>('hos_dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [theme, setTheme] = useState('light')
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null)
  const [popupAlert, setPopupAlert] = useState<any>(null)

  // State stores
  const patientStore = useLocalList(DEMO_PATIENTS)
  const doctorStore = useLocalList(DEMO_DOCTORS)
  const appointmentStore = useLocalList(DEMO_APPOINTMENTS)
  const billStore = useLocalList(DEMO_BILLS)
  const medicineStore = useLocalList(DEMO_MEDICINES)
  const [staff, setStaff] = useState(DEMO_STAFF)
  const [tasks, setTasks] = useState([...DEMO_TASKS])
  const [alerts, setAlerts] = useState([...DEMO_ALERTS])
  const [emergencies, setEmergencies] = useState([
    { emergency_id: 1, description: "Patient Amit Patel showing cardiac distress", location: "ICU-1", status: "active", accepted_by: null as string | null, created_at: "14:30" },
  ])

  const isAdmin = user.role === 'admin'
  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => setToast({ message, type })

  // Show popup for first unacknowledged critical alert
  useEffect(() => {
    const critical = alerts.find(a => a.status === 'active' && (a.priority === 'critical' || a.alert_type === 'emergency') && (a.target_role === 'all' || a.target_role === user.role))
    if (critical && !popupAlert) setPopupAlert(critical)
  }, [alerts])

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    document.body.setAttribute('data-theme', next)
  }

  // HOS Actions
  const handleTaskAction = (taskId: number, status: string) => {
    setTasks(prev => prev.map(t => t.task_id === taskId ? { ...t, status } : t))
    showToast(`Task ${status === 'in_progress' ? 'started' : 'completed'}!`)
  }

  const handleAlertAck = (alertId: number) => {
    setAlerts(prev => prev.map(a => a.alert_id === alertId ? { ...a, status: 'acknowledged' } : a))
    showToast('Alert acknowledged')
  }

  const handleStatusChange = (status: string) => {
    setStaff(prev => prev.map(s => s.id === user.id ? { ...s, status } : s))
    showToast(`Status changed to ${status}`)
  }

  const handleStaffStatusChange = (staffId: number, status: string) => {
    setStaff(prev => prev.map(s => s.id === staffId ? { ...s, status } : s))
  }

  const handleEmergencyAccept = (emergencyId: number) => {
    setEmergencies(prev => prev.map(e => e.emergency_id === emergencyId ? { ...e, status: 'accepted', accepted_by: user.display_name } : e))
    showToast('Emergency accepted! You are now assigned.', 'info')
  }

  const handleTriggerEmergency = ({ description, location }: { description: string; location: string }) => {
    const newEmergency = { emergency_id: genId(), description, location, status: 'active', accepted_by: null, created_at: new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' }) }
    setEmergencies(prev => [...prev, newEmergency])
    const newAlert = { alert_id: genId(), alert_type: 'emergency', title: `🚨 Emergency: ${description.slice(0, 40)}`, message: `Location: ${location}. Emergency requires immediate response.`, priority: 'critical', target_role: 'all', status: 'active', created_at: newEmergency.created_at }
    setAlerts(prev => [...prev, newAlert])
    setPopupAlert(newAlert)
    showToast('Emergency triggered! All staff notified.', 'error')
  }

  const handlePopupAck = () => {
    if (popupAlert) { handleAlertAck(popupAlert.alert_id); setPopupAlert(null) }
  }
  const handlePopupAccept = () => {
    if (popupAlert) {
      const em = emergencies.find(e => e.status === 'active' && !e.accepted_by)
      if (em) handleEmergencyAccept(em.emergency_id)
      handleAlertAck(popupAlert.alert_id)
      setPopupAlert(null)
    }
  }

  const navItems: { section: string; items: { key: AdminPage; icon: string; label: string; adminOnly?: boolean }[] }[] = [
    { section: 'Hospital OS', items: [
      { key: 'hos_dashboard', icon: 'fas fa-heartbeat', label: 'HOS Dashboard' },
      { key: 'tasks', icon: 'fas fa-tasks', label: 'Tasks' },
      { key: 'team', icon: 'fas fa-users-cog', label: 'Team' },
      { key: 'escalation', icon: 'fas fa-level-up-alt', label: 'Escalation' },
    ]},
    { section: 'Management', items: [
      { key: 'dashboard', icon: 'fas fa-tachometer-alt', label: 'Dashboard', adminOnly: true },
      { key: 'patients', icon: 'fas fa-users', label: 'Patients' },
      { key: 'doctors', icon: 'fas fa-user-md', label: 'Doctors' },
      { key: 'appointments', icon: 'fas fa-calendar-check', label: 'Appointments' },
      { key: 'billing', icon: 'fas fa-file-invoice-dollar', label: 'Billing' },
      { key: 'pharmacy', icon: 'fas fa-pills', label: 'Pharmacy' },
      { key: 'prescriptions', icon: 'fas fa-prescription', label: 'Prescriptions' },
    ]},
    { section: 'System', items: [
      { key: 'system_health', icon: 'fas fa-heartbeat', label: 'System Health', adminOnly: true },
      { key: 'api_testing', icon: 'fas fa-vial', label: 'API Testing', adminOnly: true },
      { key: 'admin_config', icon: 'fas fa-cogs', label: 'Admin Config', adminOnly: true },
    ]},
  ]

  const pageTitle: Record<AdminPage, string> = {
    hos_dashboard: 'Hospital Operating System', tasks: 'Task Management', team: 'Team Availability', escalation: 'Escalation Engine',
    dashboard: 'Admin Dashboard', patients: 'Patient Records', doctors: 'Doctor Directory', appointments: 'Appointments',
    billing: 'Billing', pharmacy: 'Pharmacy', prescriptions: 'Prescriptions',
    system_health: 'System Health', api_testing: 'API Testing', admin_config: 'Admin Configuration',
  }

  const renderPage = () => {
    switch (page) {
      case 'hos_dashboard': return <HOSDashboardPage user={user} staff={staff} tasks={tasks} alerts={alerts} emergencies={emergencies} onTaskAction={handleTaskAction} onAlertAck={handleAlertAck} onStatusChange={handleStatusChange} onEmergencyAccept={handleEmergencyAccept} onTriggerEmergency={handleTriggerEmergency} />
      case 'tasks': return <TasksPage tasks={tasks} staff={staff} onAction={handleTaskAction} />
      case 'team': return <TeamPage staff={staff} onStatusChange={handleStaffStatusChange} />
      case 'escalation': return <EscalationPage />
      case 'dashboard': return <DashboardPage patients={patientStore.items} doctors={doctorStore.items} appointments={appointmentStore.items} bills={billStore.items} medicines={medicineStore.items} />
      case 'patients': return <PatientsPage patients={patientStore.items} onAdd={patientStore.add} onEdit={(id: number, data: any) => patientStore.update('patient_id', id, data)} onDelete={(id: number) => patientStore.remove('patient_id', id)} />
      case 'doctors': return <DoctorsPage doctors={doctorStore.items} onAdd={doctorStore.add} onEdit={(id: number, data: any) => doctorStore.update('doctor_id', id, data)} onDelete={(id: number) => doctorStore.remove('doctor_id', id)} />
      case 'appointments': return <AppointmentsPage appointments={appointmentStore.items} patients={patientStore.items} doctors={doctorStore.items} onAdd={appointmentStore.add} onEdit={(id: number, data: any) => appointmentStore.update('appointment_id', id, data)} onDelete={(id: number) => appointmentStore.remove('appointment_id', id)} />
      case 'billing': return <BillingPage bills={billStore.items} patients={patientStore.items} onAdd={billStore.add} onEdit={(id: number, data: any) => billStore.update('bill_id', id, data)} onDelete={(id: number) => billStore.remove('bill_id', id)} />
      case 'pharmacy': return <PharmacyPage medicines={medicineStore.items} onAdd={medicineStore.add} onEdit={(id: number, data: any) => medicineStore.update('medicine_id', id, data)} onDelete={(id: number) => medicineStore.remove('medicine_id', id)} />
      case 'prescriptions': return <PrescriptionsPage prescriptions={DEMO_PRESCRIPTIONS} patients={patientStore.items} doctors={doctorStore.items} />
      case 'system_health': return <SystemHealthPage />
      case 'api_testing': return <APITestingPage />
      case 'admin_config': return <AdminConfigPage />
    }
  }

  const currentStaff = staff.find(s => s.id === user.id)

  return (
    <div className="admin-layout">
      {sidebarOpen && <div className="mobile-overlay visible" onClick={() => setSidebarOpen(false)}></div>}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <i className="fas fa-shield-alt"></i>
          <span className="sidebar-brand">MediVault</span>
        </div>
        <nav className="sidebar-nav">
          {navItems.map((section, si) => (
            <React.Fragment key={si}>
              {si > 0 && <div className="nav-divider"></div>}
              <div className="nav-section-label">{section.section}</div>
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
          <button className="hamburger-btn" onClick={() => setSidebarOpen(!sidebarOpen)}><i className="fas fa-bars"></i></button>
          <h2 className="page-title">{pageTitle[page]} <span className="badge" style={{ background: '#fef3c7', color: '#92400e', marginLeft: 8, fontSize: 11 }}>🚧 DEMO MODE</span></h2>
          <div className="top-bar-actions">
            <button className="btn btn-sm" onClick={toggleTheme} title="Toggle theme"><i className={theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon'}></i></button>
            {alerts.filter(a => a.status === 'active').length > 0 && (
              <span style={{ position: 'relative', cursor: 'pointer' }} title="Active alerts">
                <i className="fas fa-bell" style={{ fontSize: 16, color: '#d97706' }}></i>
                <span style={{ position: 'absolute', top: -6, right: -6, background: '#ef4444', color: '#fff', fontSize: 9, fontWeight: 700, borderRadius: '50%', width: 16, height: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {alerts.filter(a => a.status === 'active').length}
                </span>
              </span>
            )}
            <span className={`badge hos-status-${currentStaff?.status || 'available'}`} style={{ padding: '4px 10px' }}>{(currentStaff?.status || 'available').toUpperCase()}</span>
            <span className="admin-badge">
              <i className="fas fa-user-shield" style={{ marginRight: 4 }}></i>
              {user.display_name}
              <span style={{ color: 'var(--primary)', fontSize: 11, marginLeft: 4 }}>({ROLE_LABELS[user.role] || user.role})</span>
            </span>
          </div>
        </header>
        <div className="content-area">{renderPage()}</div>
      </main>

      {popupAlert && <PopupAlert alert={popupAlert} onAcknowledge={handlePopupAck} onAccept={handlePopupAccept} />}
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  )
}

// ============= ROOT APP =============

function App() {
  const [currentPage, setCurrentPage] = useState<'index' | 'login' | 'admin'>('index')
  const [user, setUser] = useState<any>(null)

  const handleLogin = (userData: any) => { setUser(userData); setCurrentPage('admin') }
  const handleLogout = () => { setUser(null); setCurrentPage('index') }

  if (currentPage === 'admin' && user) return <AdminShell user={user} onLogout={handleLogout} />
  if (currentPage === 'login') return <LoginPage onNavigate={setCurrentPage as any} onLogin={handleLogin} />
  return <IndexPage onNavigate={setCurrentPage as any} />
}

// ============= MOUNT =============

const styleEl = document.createElement('style')
styleEl.textContent = STYLES
document.head.appendChild(styleEl)

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode><App /></React.StrictMode>
)
