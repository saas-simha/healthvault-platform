import os
import sys
import datetime
import json
import re
import traceback
import sqlite3
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from urllib.parse import quote_plus
from functools import wraps

# ---------------------------------------------------------------------------
# Environment
# ---------------------------------------------------------------------------
try:
    from dotenv import load_dotenv

    BASE_DIR = os.path.abspath(os.path.dirname(__file__))

    # Load production env first
    load_dotenv(os.path.join(BASE_DIR, '.env.production'))

    # Then fallback to .env
    load_dotenv(os.path.join(BASE_DIR, '.env'))

except Exception:
    # Silent fallback (DO NOT CRASH)
    pass

from flask import (Flask, request, jsonify, render_template,
                   session, redirect, url_for, flash)
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import text, inspect

# ---------------------------------------------------------------------------
# App factory
# ---------------------------------------------------------------------------
app = Flask(__name__)
app.secret_key = os.getenv("API_KEY", "medivault_secret_123")

# ---------------------------------------------------------------------------
# Logging setup
# ---------------------------------------------------------------------------
import logging
LOG_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'logs')
os.makedirs(LOG_DIR, exist_ok=True)
LOG_FILE = os.path.join(LOG_DIR, 'app.log')
file_handler = logging.FileHandler(LOG_FILE)
file_handler.setLevel(logging.DEBUG)
file_handler.setFormatter(logging.Formatter('%(asctime)s [%(levelname)s] %(message)s'))
app.logger.addHandler(file_handler)
app.logger.setLevel(logging.DEBUG)

# ---------------------------------------------------------------------------
# Database configuration with automatic fallback
# ---------------------------------------------------------------------------
DB_MODE = "production"
DB_REASON = ""
SQLITE_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'medivault_fallback.db')
db = SQLAlchemy()   # Create uninitialized instance FIRST

def _try_mysql_uri():
    user = os.getenv("DB_USER", "")
    pwd  = os.getenv("DB_PASSWORD", "")
    host = "localhost"
    name = os.getenv("DB_NAME", "")
    if not all([user, host, name]):
        return None
    return (f"mysql+pymysql://{quote_plus(user)}:{quote_plus(pwd)}"
            f"@{host}/{name}?charset=utf8mb4")

def _configure_database(application):
    global DB_MODE, DB_REASON
    mysql_uri = _try_mysql_uri()

    if mysql_uri:
        application.config['SQLALCHEMY_DATABASE_URI'] = mysql_uri
        application.config['SQLALCHEMY_ENGINE_OPTIONS'] = {
            'pool_recycle': 280, 'pool_pre_ping': True, 'pool_size': 5,
            'max_overflow': 10, 'connect_args': {'connect_timeout': 5}
        }
        application.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

        try:
            db.init_app(application)
            with application.app_context():
                db.session.execute(text('SELECT 1'))
            DB_MODE = "production"
            DB_REASON = ""
            app.logger.info("MySQL connection OK")
            return db
        except Exception as exc:
            app.logger.error(f"MySQL FAILED: {exc}")
            traceback.print_exc(file=sys.stderr)
            try:
                db.engine.dispose()
            except Exception:
                pass
            # Reset app config for SQLite re-init
            db._app = None  # allow re-init

    app.logger.info("Activating SQLite fallback")
    DB_MODE = "fallback"
    DB_REASON = "mysql_connection_failed" if mysql_uri else "mysql_credentials_missing"
    application.config['SQLALCHEMY_DATABASE_URI'] = f"sqlite:///{SQLITE_PATH}"
    application.config['SQLALCHEMY_ENGINE_OPTIONS'] = {}
    application.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

    # If db was already init_app'd (failed MySQL), we need fresh init
    if not hasattr(db, 'app') or db.app is None:
        db.init_app(application)

    return db

_configure_database(app)

# =============================================================================
# DATABASE MODELS — Original MediVault
# =============================================================================

class User(db.Model):
    __tablename__ = 'users'
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(50), unique=True, nullable=False)
    password = db.Column(db.String(100), nullable=False)
    role = db.Column(db.String(30), default='admin')
    display_name = db.Column(db.String(100), default='')
    department = db.Column(db.String(100), default='')
    status = db.Column(db.String(20), default='available')  # available/busy/break/offline
    current_task_id = db.Column(db.Integer, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.datetime.utcnow)

class Patient(db.Model):
    __tablename__ = 'patients'
    patient_id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    age = db.Column(db.Integer, nullable=False)
    gender = db.Column(db.String(10))
    phone = db.Column(db.String(20))
    address = db.Column(db.Text)
    blood_group = db.Column(db.String(5))
    medical_history = db.Column(db.Text)
    priority = db.Column(db.String(20), default='op')  # emergency/icu/inpatient/op
    ward = db.Column(db.String(50), default='')
    created_date = db.Column(db.DateTime, default=datetime.datetime.utcnow)
    appointments = db.relationship('Appointment', backref='patient', lazy=True)
    bills = db.relationship('Bill', backref='patient', lazy=True)

class Doctor(db.Model):
    __tablename__ = 'doctors'
    doctor_id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    specialization = db.Column(db.String(100))
    department = db.Column(db.String(100))
    experience = db.Column(db.Integer)
    phone = db.Column(db.String(20))
    email = db.Column(db.String(100))
    created_date = db.Column(db.DateTime, default=datetime.datetime.utcnow)
    schedules = db.relationship('DoctorSchedule', backref='doctor', lazy=True)
    appointments = db.relationship('Appointment', backref='doctor', lazy=True)

class DoctorSchedule(db.Model):
    __tablename__ = 'doctor_schedule'
    schedule_id = db.Column(db.Integer, primary_key=True)
    doctor_id = db.Column(db.Integer, db.ForeignKey('doctors.doctor_id'), nullable=False)
    day_of_week = db.Column(db.String(10), nullable=False)
    start_time = db.Column(db.String(10), nullable=False)
    end_time = db.Column(db.String(10), nullable=False)
    slot_duration = db.Column(db.Integer, default=30)

class Appointment(db.Model):
    __tablename__ = 'appointments'
    appointment_id = db.Column(db.Integer, primary_key=True)
    patient_id = db.Column(db.Integer, db.ForeignKey('patients.patient_id'), nullable=False)
    doctor_id = db.Column(db.Integer, db.ForeignKey('doctors.doctor_id'), nullable=False)
    appointment_date = db.Column(db.Date, nullable=False)
    time_slot = db.Column(db.String(20), nullable=False)
    status = db.Column(db.String(20), default='scheduled')
    notes = db.Column(db.Text)
    created_date = db.Column(db.DateTime, default=datetime.datetime.utcnow)
    prescriptions = db.relationship('Prescription', backref='appointment', lazy=True)

class Prescription(db.Model):
    __tablename__ = 'prescriptions'
    prescription_id = db.Column(db.Integer, primary_key=True)
    appointment_id = db.Column(db.Integer, db.ForeignKey('appointments.appointment_id'), nullable=False)
    doctor_id = db.Column(db.Integer, db.ForeignKey('doctors.doctor_id'), nullable=False)
    notes = db.Column(db.Text)
    created_date = db.Column(db.DateTime, default=datetime.datetime.utcnow)
    items = db.relationship('PrescriptionItem', backref='prescription', lazy=True)

class PrescriptionItem(db.Model):
    __tablename__ = 'prescription_items'
    item_id = db.Column(db.Integer, primary_key=True)
    prescription_id = db.Column(db.Integer, db.ForeignKey('prescriptions.prescription_id'), nullable=False)
    medicine_name = db.Column(db.String(100), nullable=False)
    dosage = db.Column(db.String(50))
    duration = db.Column(db.String(50))
    instructions = db.Column(db.Text)

class Bill(db.Model):
    __tablename__ = 'bills'
    bill_id = db.Column(db.Integer, primary_key=True)
    patient_id = db.Column(db.Integer, db.ForeignKey('patients.patient_id'), nullable=False)
    amount = db.Column(db.Float, nullable=False)
    payment_method = db.Column(db.String(50))
    status = db.Column(db.String(20), default='pending')
    created_date = db.Column(db.DateTime, default=datetime.datetime.utcnow)

class Medicine(db.Model):
    __tablename__ = 'medicines'
    medicine_id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    quantity = db.Column(db.Integer, default=0)
    price = db.Column(db.Float, default=0.0)
    expiry_date = db.Column(db.Date)
    supplier = db.Column(db.String(100))
    created_date = db.Column(db.DateTime, default=datetime.datetime.utcnow)

class APILog(db.Model):
    __tablename__ = 'api_logs'
    id = db.Column(db.Integer, primary_key=True)
    timestamp = db.Column(db.DateTime, default=datetime.datetime.utcnow)
    endpoint = db.Column(db.String(255))
    method = db.Column(db.String(10))
    payload = db.Column(db.Text)
    response = db.Column(db.Text)
    ip_address = db.Column(db.String(45))

class SystemHealth(db.Model):
    __tablename__ = 'system_health'
    id = db.Column(db.Integer, primary_key=True)
    timestamp = db.Column(db.DateTime, default=datetime.datetime.utcnow)
    status = db.Column(db.String(20))
    details = db.Column(db.Text)

class AuditLog(db.Model):
    __tablename__ = 'audit_logs'
    id = db.Column(db.Integer, primary_key=True)
    timestamp = db.Column(db.DateTime, default=datetime.datetime.utcnow)
    action = db.Column(db.String(100))
    entity_type = db.Column(db.String(50))
    entity_id = db.Column(db.Integer)
    details = db.Column(db.Text)
    user = db.Column(db.String(50))

class DynamicModule(db.Model):
    __tablename__ = 'dynamic_modules'
    module_id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), unique=True, nullable=False)
    slug = db.Column(db.String(100), unique=True, nullable=False)
    description = db.Column(db.Text)
    created_date = db.Column(db.DateTime, default=datetime.datetime.utcnow)
    fields = db.relationship('DynamicField', backref='module', lazy=True, cascade='all, delete-orphan')

class DynamicField(db.Model):
    __tablename__ = 'dynamic_fields'
    field_id = db.Column(db.Integer, primary_key=True)
    module_id = db.Column(db.Integer, db.ForeignKey('dynamic_modules.module_id'), nullable=False)
    field_name = db.Column(db.String(100), nullable=False)
    field_type = db.Column(db.String(50), default='text')
    is_required = db.Column(db.Boolean, default=False)

class DynamicRecord(db.Model):
    __tablename__ = 'dynamic_records'
    record_id = db.Column(db.Integer, primary_key=True)
    module_id = db.Column(db.Integer, db.ForeignKey('dynamic_modules.module_id'), nullable=False)
    data = db.Column(db.Text)
    created_date = db.Column(db.DateTime, default=datetime.datetime.utcnow)

# =============================================================================
# HOS MODELS — Phase 1-3
# =============================================================================

class HOSTask(db.Model):
    __tablename__ = 'hos_tasks'
    task_id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text, default='')
    assigned_user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)
    patient_id = db.Column(db.Integer, db.ForeignKey('patients.patient_id'), nullable=True)
    priority = db.Column(db.String(20), default='op')  # emergency/icu/inpatient/op
    status = db.Column(db.String(20), default='pending')  # pending/in_progress/completed/missed/escalated
    scheduled_time = db.Column(db.DateTime, nullable=True)
    duration_minutes = db.Column(db.Integer, default=30)
    department = db.Column(db.String(100), default='')
    created_by = db.Column(db.Integer, nullable=True)
    escalation_level = db.Column(db.Integer, default=0)
    workaround_applied = db.Column(db.String(200), default='')
    created_at = db.Column(db.DateTime, default=datetime.datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.datetime.utcnow)

class HOSAlert(db.Model):
    __tablename__ = 'hos_alerts'
    alert_id = db.Column(db.Integer, primary_key=True)
    alert_type = db.Column(db.String(50), nullable=False)  # emergency/task_missed/escalation/info
    title = db.Column(db.String(200), nullable=False)
    message = db.Column(db.Text, default='')
    priority = db.Column(db.String(20), default='normal')  # critical/high/normal/low
    target_role = db.Column(db.String(30), default='all')  # role or 'all'
    target_user_id = db.Column(db.Integer, nullable=True)
    task_id = db.Column(db.Integer, nullable=True)
    patient_id = db.Column(db.Integer, nullable=True)
    status = db.Column(db.String(20), default='active')  # active/acknowledged/resolved
    acknowledged_by = db.Column(db.Integer, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.datetime.utcnow)

class HOSEmergency(db.Model):
    __tablename__ = 'hos_emergencies'
    emergency_id = db.Column(db.Integer, primary_key=True)
    patient_id = db.Column(db.Integer, db.ForeignKey('patients.patient_id'), nullable=True)
    description = db.Column(db.Text, nullable=False)
    location = db.Column(db.String(100), default='')
    status = db.Column(db.String(20), default='active')  # active/assigned/resolved
    assigned_doctor_id = db.Column(db.Integer, nullable=True)
    accepted_by = db.Column(db.Integer, nullable=True)
    escalation_level = db.Column(db.Integer, default=0)
    created_at = db.Column(db.DateTime, default=datetime.datetime.utcnow)
    resolved_at = db.Column(db.DateTime, nullable=True)

class HOSHandover(db.Model):
    __tablename__ = 'hos_handovers'
    handover_id = db.Column(db.Integer, primary_key=True)
    from_user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    to_user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    task_id = db.Column(db.Integer, db.ForeignKey('hos_tasks.task_id'), nullable=True)
    notes = db.Column(db.Text, default='')
    status = db.Column(db.String(20), default='pending')  # pending/accepted/rejected
    created_at = db.Column(db.DateTime, default=datetime.datetime.utcnow)

# =============================================================================
# PRIORITY CONSTANTS
# =============================================================================
PRIORITY_ORDER = {'emergency': 0, 'icu': 1, 'inpatient': 2, 'op': 3}
ROLE_HIERARCHY = ['nurse', 'dmo', 'doctor', 'senior_doctor', 'hod', 'admin']
VALID_ROLES = ['nurse', 'dmo', 'doctor', 'senior_doctor', 'hod', 'admin']
VALID_STATUSES = ['available', 'busy', 'break', 'offline']


# =============================================================================
# SAMPLE DATA FOR FALLBACK MODE
# =============================================================================

def _seed_sample_data():
    if Patient.query.first():
        return

    patients_data = [
        dict(name="Rajesh Kumar", age=45, gender="Male", phone="+91-9876543210", blood_group="B+",
             address="12 MG Road, Bangalore", medical_history="Hypertension, Type-2 Diabetes", priority="inpatient", ward="Ward-A"),
        dict(name="Priya Sharma", age=32, gender="Female", phone="+91-9876543211", blood_group="A+",
             address="45 Park Street, Mumbai", medical_history="Asthma", priority="op"),
        dict(name="Amit Patel", age=58, gender="Male", phone="+91-9876543212", blood_group="O+",
             address="78 Gandhi Nagar, Ahmedabad", medical_history="Cardiac history, COPD", priority="icu", ward="ICU-1"),
        dict(name="Sunita Devi", age=27, gender="Female", phone="+91-9876543213", blood_group="AB+",
             address="23 Nehru Place, Delhi", medical_history="None", priority="op"),
        dict(name="Mohammed Ali", age=40, gender="Male", phone="+91-9876543214", blood_group="B-",
             address="56 Tank Bund, Hyderabad", medical_history="Kidney stones", priority="inpatient", ward="Ward-B"),
        dict(name="Lakshmi Iyer", age=65, gender="Female", phone="+91-9876543215", blood_group="A-",
             address="89 Marina Beach Rd, Chennai", medical_history="Osteoarthritis, Hypothyroidism", priority="op"),
        dict(name="Vikram Singh", age=35, gender="Male", phone="+91-9876543216", blood_group="O-",
             address="34 Civil Lines, Jaipur", medical_history="None", priority="op"),
        dict(name="Ananya Das", age=29, gender="Female", phone="+91-9876543217", blood_group="AB-",
             address="67 Salt Lake, Kolkata", medical_history="Migraine", priority="op"),
        dict(name="Suresh Reddy", age=52, gender="Male", phone="+91-9876543218", blood_group="A+",
             address="90 Jubilee Hills, Hyderabad", medical_history="Type-1 Diabetes", priority="inpatient", ward="Ward-C"),
        dict(name="Deepa Nair", age=38, gender="Female", phone="+91-9876543219", blood_group="B+",
             address="12 MG Road, Kochi", medical_history="Allergies", priority="op"),
    ]
    for pd in patients_data:
        db.session.add(Patient(**pd))
    db.session.flush()

    doctors_data = [
        dict(name="Dr. Arun Mehta", specialization="Cardiology", department="Cardiology", experience=18, phone="+91-9800000001", email="arun.mehta@medivault.com"),
        dict(name="Dr. Kavitha Rao", specialization="Dermatology", department="Dermatology", experience=12, phone="+91-9800000002", email="kavitha.rao@medivault.com"),
        dict(name="Dr. Sanjay Gupta", specialization="Orthopedics", department="Orthopedics", experience=22, phone="+91-9800000003", email="sanjay.gupta@medivault.com"),
        dict(name="Dr. Meera Joshi", specialization="Pediatrics", department="Pediatrics", experience=9, phone="+91-9800000004", email="meera.joshi@medivault.com"),
        dict(name="Dr. Ramesh Babu", specialization="General Medicine", department="General", experience=15, phone="+91-9800000005", email="ramesh.babu@medivault.com"),
    ]
    for dd in doctors_data:
        db.session.add(Doctor(**dd))
    db.session.flush()

    today = datetime.date.today()
    appts = [
        dict(patient_id=1, doctor_id=1, appointment_date=today + datetime.timedelta(days=1), time_slot="09:00-09:30", status="scheduled", notes="Follow-up BP check"),
        dict(patient_id=2, doctor_id=2, appointment_date=today + datetime.timedelta(days=1), time_slot="10:00-10:30", status="scheduled", notes="Skin rash evaluation"),
        dict(patient_id=3, doctor_id=1, appointment_date=today + datetime.timedelta(days=2), time_slot="11:00-11:30", status="scheduled", notes="ECG review"),
        dict(patient_id=4, doctor_id=4, appointment_date=today - datetime.timedelta(days=1), time_slot="14:00-14:30", status="completed", notes="Routine checkup"),
        dict(patient_id=5, doctor_id=5, appointment_date=today - datetime.timedelta(days=2), time_slot="15:00-15:30", status="completed", notes="Kidney pain"),
        dict(patient_id=6, doctor_id=3, appointment_date=today + datetime.timedelta(days=3), time_slot="09:30-10:00", status="scheduled", notes="Knee pain assessment"),
    ]
    for ad in appts:
        db.session.add(Appointment(**ad))
    db.session.flush()

    p1 = Prescription(appointment_id=4, doctor_id=4, notes="Multivitamins for 30 days")
    p2 = Prescription(appointment_id=5, doctor_id=5, notes="Pain management regimen")
    db.session.add_all([p1, p2])
    db.session.flush()
    db.session.add_all([
        PrescriptionItem(prescription_id=p1.prescription_id, medicine_name="Multivitamin", dosage="1 tablet", duration="30 days", instructions="After breakfast"),
        PrescriptionItem(prescription_id=p2.prescription_id, medicine_name="Diclofenac", dosage="50mg", duration="7 days", instructions="After meals"),
        PrescriptionItem(prescription_id=p2.prescription_id, medicine_name="Omeprazole", dosage="20mg", duration="7 days", instructions="Before breakfast"),
    ])

    bills_data = [
        dict(patient_id=1, amount=1500.00, payment_method="card", status="paid"),
        dict(patient_id=2, amount=800.00, payment_method="cash", status="paid"),
        dict(patient_id=3, amount=3200.00, payment_method="insurance", status="pending"),
        dict(patient_id=4, amount=500.00, payment_method="cash", status="paid"),
        dict(patient_id=5, amount=2100.00, payment_method="bank_transfer", status="pending"),
        dict(patient_id=6, amount=4500.00, payment_method="insurance", status="pending"),
    ]
    for bd in bills_data:
        db.session.add(Bill(**bd))

    medicines_data = [
        dict(name="Paracetamol 500mg", quantity=500, price=2.50, expiry_date=datetime.date(2027, 6, 15), supplier="Sun Pharma"),
        dict(name="Amoxicillin 250mg", quantity=200, price=8.00, expiry_date=datetime.date(2027, 3, 20), supplier="Cipla"),
        dict(name="Omeprazole 20mg", quantity=350, price=5.50, expiry_date=datetime.date(2027, 9, 10), supplier="Dr. Reddy's"),
        dict(name="Metformin 500mg", quantity=400, price=3.00, expiry_date=datetime.date(2027, 12, 1), supplier="Lupin"),
        dict(name="Atorvastatin 10mg", quantity=280, price=7.00, expiry_date=datetime.date(2027, 8, 25), supplier="Zydus"),
        dict(name="Diclofenac 50mg", quantity=150, price=4.00, expiry_date=datetime.date(2027, 4, 30), supplier="Cipla"),
        dict(name="Cetirizine 10mg", quantity=600, price=1.50, expiry_date=datetime.date(2028, 1, 15), supplier="Sun Pharma"),
        dict(name="Azithromycin 500mg", quantity=120, price=15.00, expiry_date=datetime.date(2027, 7, 20), supplier="Alkem"),
        dict(name="Multivitamin Tablets", quantity=300, price=6.00, expiry_date=datetime.date(2028, 6, 1), supplier="Abbott"),
        dict(name="Insulin Glargine", quantity=50, price=450.00, expiry_date=datetime.date(2026, 12, 1), supplier="Sanofi"),
    ]
    for md in medicines_data:
        db.session.add(Medicine(**md))

    db.session.commit()
    print("[MediVault] Sample data seeded", file=sys.stderr)


def _seed_hos_data():
    """Seed HOS staff users and sample tasks for demo."""

    # ✅ If already seeded → skip
    if User.query.filter_by(username='nurse1').first():
        print("[MediVault] HOS data already exists, skipping seed", file=sys.stderr)
        return

    # -------------------------------
    # 1. Create staff
    # -------------------------------
    staff = [
        dict(username='nurse1', password='nurse123', role='nurse', display_name='Nurse Priya', department='General', status='available'),
        dict(username='nurse2', password='nurse123', role='nurse', display_name='Nurse Anita', department='ICU', status='available'),
        dict(username='dmo1', password='dmo123', role='dmo', display_name='Dr. Sunil (DMO)', department='Emergency', status='available'),
        dict(username='doctor1', password='doc123', role='doctor', display_name='Dr. Arun Mehta', department='Cardiology', status='available'),
        dict(username='doctor2', password='doc123', role='doctor', display_name='Dr. Kavitha Rao', department='Dermatology', status='busy'),
        dict(username='senior1', password='senior123', role='senior_doctor', display_name='Dr. Sanjay Gupta', department='Orthopedics', status='available'),
        dict(username='hod1', password='hod123', role='hod', display_name='Dr. Ramesh Babu', department='General', status='available'),
    ]

    for s in staff:
        db.session.add(User(**s))

    db.session.flush()  # ✅ get IDs

    # -------------------------------
    # 2. Build user map (IMPORTANT)
    # -------------------------------
    users = User.query.all()
    user_map = {u.username: u.id for u in users}

    # -------------------------------
    # 3. Create tasks (dynamic IDs)
    # -------------------------------
    now = datetime.datetime.utcnow()

    tasks = [
        dict(title="Check vitals - Rajesh Kumar",
             description="Routine BP and sugar check",
             assigned_user_id=user_map.get('nurse2'),
             patient_id=1,
             priority="inpatient",
             status="in_progress",
             scheduled_time=now,
             duration_minutes=15,
             department="General",
             created_by=user_map.get('nurse1')),

        dict(title="ECG Report - Amit Patel",
             description="Urgent ECG needed for ICU patient",
             assigned_user_id=user_map.get('doctor1'),
             patient_id=3,
             priority="icu",
             status="pending",
             scheduled_time=now + datetime.timedelta(hours=1),
             duration_minutes=30,
             department="Cardiology",
             created_by=user_map.get('dmo1')),

        dict(title="Administer medication - Ward B",
             description="Evening medication round",
             assigned_user_id=user_map.get('nurse2'),
             patient_id=5,
             priority="inpatient",
             status="pending",
             scheduled_time=now + datetime.timedelta(hours=2),
             duration_minutes=45,
             department="General",
             created_by=user_map.get('nurse1')),

        dict(title="Post-op follow up",
             description="Check surgical wound",
             assigned_user_id=user_map.get('senior1'),
             patient_id=1,
             priority="inpatient",
             status="completed",
             scheduled_time=now - datetime.timedelta(hours=3),
             duration_minutes=20,
             department="Orthopedics",
             created_by=user_map.get('doctor1')),

        dict(title="Discharge clearance - Sunita Devi",
             description="Final check before discharge",
             assigned_user_id=user_map.get('doctor1'),
             patient_id=4,
             priority="op",
             status="pending",
             scheduled_time=now + datetime.timedelta(hours=4),
             duration_minutes=15,
             department="General",
             created_by=user_map.get('dmo1')),
    ]

    for t in tasks:
        if t["assigned_user_id"]:  # ✅ safety check
            db.session.add(HOSTask(**t))

    # -------------------------------
    # 4. Alerts (dynamic IDs)
    # -------------------------------
    alerts = [
        dict(alert_type="emergency",
             title="Code Blue - ICU-1",
             message="Patient Amit Patel showing cardiac distress",
             priority="critical",
             target_role="all",
             patient_id=3,
             status="active"),

        dict(alert_type="task_missed",
             title="Missed: Vitals check overdue",
             message="Vitals check for Rajesh Kumar is 30min overdue",
             priority="high",
             target_role="nurse",
             target_user_id=user_map.get('nurse2'),
             task_id=1,
             patient_id=1,
             status="active"),

        dict(alert_type="info",
             title="Shift change at 20:00",
             message="Evening shift handover starting",
             priority="normal",
             target_role="all",
             status="active"),
    ]

    for a in alerts:
        db.session.add(HOSAlert(**a))

    db.session.commit()
    print("[MediVault] HOS demo data seeded", file=sys.stderr)


# =============================================================================
# INITIALIZATION
# =============================================================================

def initialize_database():
    global DB_MODE
    try:
        db.create_all()
        if not User.query.filter_by(username='admin').first():
            db.session.add(User(username='admin', password='admin123', role='admin', display_name='Administrator', department='Admin'))
            db.session.commit()
        if DB_MODE == "fallback":
            _seed_sample_data()
            # _seed_hos_data()
        db.session.add(SystemHealth(status='OK', details=f'System initialized — mode: {DB_MODE}'))
        db.session.commit()
        print(f"[MediVault] DB initialized (mode={DB_MODE})", file=sys.stderr)
    except Exception as e:
        db.session.rollback()
        print(f"[MediVault] DB init error: {e}", file=sys.stderr)
        traceback.print_exc(file=sys.stderr)
        DB_MODE = "maintenance"

try:
    with app.app_context():
        initialize_database()
except Exception as e:
    DB_MODE = "maintenance"
    print(f"[MediVault] FATAL init error: {e}", file=sys.stderr)
    traceback.print_exc(file=sys.stderr)


# =============================================================================
# MAINTENANCE MODE GUARD
# =============================================================================

@app.before_request
def _check_maintenance():
    if DB_MODE == "maintenance":
        if request.path == '/api/health':
            return None
        return (
            '<html><head><title>MediVault - Maintenance</title>'
            '<style>body{font-family:Inter,sans-serif;display:flex;align-items:center;'
            'justify-content:center;min-height:100vh;background:#0f172a;color:#e2e8f0;'
            'text-align:center;margin:0;}'
            '.box{max-width:500px;padding:40px;}'
            'h1{font-size:2rem;margin-bottom:16px;}'
            'p{color:#94a3b8;font-size:1.1rem;line-height:1.6;}'
            '</style></head><body><div class="box">'
            '<h1>⚕️ MediVault</h1>'
            '<p>MediVault is temporarily initializing services. '
            'Please try again shortly.</p>'
            '</div></body></html>'
        ), 503


# =============================================================================
# MIDDLEWARE / DECORATORS
# =============================================================================

def login_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        if 'user' not in session:
            return redirect(url_for('login'))
        return f(*args, **kwargs)
    return decorated

def role_required(*roles):
    """Restrict to specific roles."""
    def decorator(f):
        @wraps(f)
        def decorated(*args, **kwargs):
            if 'user' not in session:
                return redirect(url_for('login'))
            user_role = session.get('role', 'admin')
            if user_role not in roles and 'admin' not in roles and user_role != 'admin':
                flash('Access denied', 'error')
                return redirect(url_for('hos_dashboard'))
            return f(*args, **kwargs)
        return decorated
    return decorator

def require_api_key(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        api_key = request.headers.get('x-api-key')
        expected = os.getenv("API_KEY", "medivault_secret_123")
        if not api_key or api_key != expected:
            return jsonify({"status": "error", "message": "API key missing or invalid", "code": 401}), 401
        return f(*args, **kwargs)
    return decorated

def log_api(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        response = f(*args, **kwargs)
        try:
            resp_data = ""
            if isinstance(response, tuple):
                resp_data = str(response[0].get_data(as_text=True))[:500]
            else:
                resp_data = str(response.get_data(as_text=True))[:500]
            log = APILog(endpoint=request.path, method=request.method,
                         payload=str(request.get_data(as_text=True))[:500] if request.data else "",
                         response=resp_data, ip_address=request.remote_addr)
            db.session.add(log)
            db.session.commit()
        except Exception:
            db.session.rollback()
        return response
    return decorated

def audit(action, entity_type, entity_id, details=""):
    try:
        log = AuditLog(action=action, entity_type=entity_type, entity_id=entity_id,
                       details=details, user=session.get('user', 'system'))
        db.session.add(log)
        db.session.commit()
    except Exception:
        db.session.rollback()


# =============================================================================
# HOS ENGINE — Priority, Routing, Conflict, Escalation, Workaround
# =============================================================================

def get_priority_score(priority):
    return PRIORITY_ORDER.get(priority, 3)

def find_available_staff(role=None, department=None, exclude_ids=None):
    """Find available staff, optionally filtered by role/department."""
    q = User.query.filter(User.status == 'available')
    if role:
        q = q.filter(User.role == role)
    if department:
        q = q.filter(User.department == department)
    if exclude_ids:
        q = q.filter(~User.id.in_(exclude_ids))
    return q.all()

def check_task_conflict(user_id, scheduled_time, duration_minutes):
    """Check if user has overlapping tasks."""
    if not scheduled_time:
        return False
    end_time = scheduled_time + datetime.timedelta(minutes=duration_minutes)
    conflicts = HOSTask.query.filter(
        HOSTask.assigned_user_id == user_id,
        HOSTask.status.in_(['pending', 'in_progress']),
        HOSTask.scheduled_time.isnot(None),
        HOSTask.scheduled_time < end_time
    ).all()
    for t in conflicts:
        t_end = t.scheduled_time + datetime.timedelta(minutes=t.duration_minutes)
        if t_end > scheduled_time:
            return True
    return False

def route_task(task):
    """Intelligent task routing — find best available user."""
    # Try department match first
    candidates = find_available_staff(department=task.department)
    if not candidates:
        candidates = find_available_staff()
    # Filter out conflicts
    for c in candidates:
        if not check_task_conflict(c.id, task.scheduled_time, task.duration_minutes):
            return c
    # If all have conflicts, pick least busy
    if candidates:
        return candidates[0]
    return None

def escalate_task(task):
    """Escalate task up the hierarchy."""
    current_level = task.escalation_level
    if current_level >= len(ROLE_HIERARCHY) - 1:
        return None
    next_role = ROLE_HIERARCHY[min(current_level + 1, len(ROLE_HIERARCHY) - 1)]
    task.escalation_level = current_level + 1
    task.status = 'escalated'
    db.session.commit()
    # Create alert for escalation
    create_alert(
        alert_type='escalation',
        title=f'Escalated: {task.title}',
        message=f'Task escalated to {next_role} level. Priority: {task.priority}',
        priority='high',
        target_role=next_role,
        task_id=task.task_id,
        patient_id=task.patient_id
    )
    # Try to find someone at next level
    staff = find_available_staff(role=next_role, department=task.department)
    if not staff:
        staff = find_available_staff(role=next_role)
    if staff:
        task.assigned_user_id = staff[0].id
        db.session.commit()
        return staff[0]
    return None

def apply_workaround(task):
    """Auto-workaround: reassign to any available staff."""
    current_assignee = task.assigned_user_id
    candidates = find_available_staff(exclude_ids=[current_assignee] if current_assignee else [])
    if candidates:
        for c in candidates:
            if not check_task_conflict(c.id, task.scheduled_time, task.duration_minutes):
                task.assigned_user_id = c.id
                task.workaround_applied = f'Reassigned from user {current_assignee} to {c.id}'
                task.status = 'pending'
                db.session.commit()
                create_alert(
                    alert_type='info',
                    title=f'Workaround: {task.title}',
                    message=f'Task auto-reassigned to {c.display_name}',
                    priority='normal',
                    target_user_id=c.id,
                    task_id=task.task_id
                )
                return c
    return None

def create_alert(alert_type, title, message, priority='normal', target_role='all',
                 target_user_id=None, task_id=None, patient_id=None):
    """Create popup alert and attempt email."""
    alert = HOSAlert(
        alert_type=alert_type, title=title, message=message, priority=priority,
        target_role=target_role, target_user_id=target_user_id,
        task_id=task_id, patient_id=patient_id, status='active'
    )
    db.session.add(alert)
    db.session.commit()
    # Try email (non-blocking)
    try:
        _send_email_alert(alert_type, title, message, priority)
    except Exception:
        pass  # Popup is the mandatory fallback
    return alert

def _send_email_alert(alert_type, title, message, priority):
    """Best-effort email to admin."""
    smtp_host = os.getenv('SMTP_HOST', '')
    smtp_user = os.getenv('SMTP_USER', '')
    smtp_pass = os.getenv('SMTP_PASSWORD', '')
    if not all([smtp_host, smtp_user, smtp_pass]):
        return
    try:
        msg = MIMEMultipart()
        msg['From'] = smtp_user
        msg['To'] = 'admin@gsrtechnologicals.com'
        msg['Subject'] = f'[MediVault HOS] {priority.upper()}: {title}'
        body = f"Alert Type: {alert_type}\nPriority: {priority}\n\n{message}\n\nTime: {datetime.datetime.utcnow().isoformat()}"
        msg.attach(MIMEText(body, 'plain'))
        server = smtplib.SMTP(smtp_host, int(os.getenv('SMTP_PORT', '587')))
        server.starttls()
        server.login(smtp_user, smtp_pass)
        server.send_message(msg)
        server.quit()
    except Exception:
        pass

def handle_emergency(description, patient_id=None, location=''):
    """Emergency protocol: broadcast to all, first-accept model."""
    emergency = HOSEmergency(
        patient_id=patient_id, description=description,
        location=location, status='active'
    )
    db.session.add(emergency)
    db.session.commit()

    # Create critical alert for ALL users
    patient_name = ''
    if patient_id:
        p = Patient.query.get(patient_id)
        if p:
            patient_name = p.name
    create_alert(
        alert_type='emergency',
        title=f'🚨 EMERGENCY: {description[:80]}',
        message=f'Location: {location}\nPatient: {patient_name}\nFirst doctor to accept will be assigned.',
        priority='critical',
        target_role='all',
        patient_id=patient_id
    )

    # Create emergency task
    task = HOSTask(
        title=f'EMERGENCY: {description[:150]}',
        description=description,
        patient_id=patient_id,
        priority='emergency',
        status='pending',
        scheduled_time=datetime.datetime.utcnow(),
        duration_minutes=60,
        department='Emergency'
    )
    db.session.add(task)
    db.session.commit()

    # Try to find available doctors
    doctors = find_available_staff(role='doctor')
    if not doctors:
        doctors = find_available_staff(role='senior_doctor')
    if not doctors:
        # Include busy doctors
        doctors = User.query.filter(User.role.in_(['doctor', 'senior_doctor'])).all()
    if doctors:
        # In first-accept model, we notify all; first to accept gets it
        emergency.assigned_doctor_id = doctors[0].id  # tentative
        task.assigned_user_id = doctors[0].id
        db.session.commit()
    else:
        # Force escalation
        escalate_task(task)

    return emergency


# =============================================================================
# VALIDATION HELPERS
# =============================================================================

VALID_BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']

def validate_phone(phone):
    return bool(re.match(r'^[\+]?[\d\s\-\(\)]{7,20}$', phone))

def validate_patient(data, update=False):
    errors = []
    required = ['name', 'age', 'phone', 'blood_group']
    if not update:
        missing = [f for f in required if not data.get(f)]
        if missing:
            return {"status": "error", "message": "Missing required fields", "missing_fields": missing, "code": 400}
    if 'age' in data:
        try:
            age = int(data['age'])
            if age < 0 or age > 150:
                errors.append("Age must be between 0 and 150")
        except (ValueError, TypeError):
            errors.append("Age must be numeric")
    if 'phone' in data and data['phone'] and not validate_phone(data['phone']):
        errors.append("Invalid phone number format")
    if 'blood_group' in data and data['blood_group'] and data['blood_group'] not in VALID_BLOOD_GROUPS:
        errors.append(f"Invalid blood group. Must be one of: {', '.join(VALID_BLOOD_GROUPS)}")
    if errors:
        return {"status": "error", "message": "; ".join(errors), "code": 400}
    return None

def validate_doctor(data, update=False):
    errors = []
    if not update and not data.get('name'):
        return {"status": "error", "message": "Missing required fields", "missing_fields": ["name"], "code": 400}
    if 'experience' in data and data['experience']:
        try:
            exp = int(data['experience'])
            if exp < 0:
                errors.append("Experience must be non-negative")
        except (ValueError, TypeError):
            errors.append("Experience must be numeric")
    if 'email' in data and data['email']:
        if not re.match(r'^[^@]+@[^@]+\.[^@]+$', data['email']):
            errors.append("Invalid email format")
    if errors:
        return {"status": "error", "message": "; ".join(errors), "code": 400}
    return None

def validate_appointment(data):
    errors = []
    required = ['patient_id', 'doctor_id', 'appointment_date', 'time_slot']
    missing = [f for f in required if not data.get(f)]
    if missing:
        return {"status": "error", "message": "Missing required fields", "missing_fields": missing, "code": 400}
    if not Patient.query.get(data['patient_id']):
        errors.append("Patient does not exist")
    if not Doctor.query.get(data['doctor_id']):
        errors.append("Doctor does not exist")
    try:
        appt_date = datetime.datetime.strptime(str(data['appointment_date']), '%Y-%m-%d').date()
        if appt_date < datetime.date.today():
            errors.append("Appointment date cannot be in the past")
    except ValueError:
        errors.append("Invalid date format. Use YYYY-MM-DD")
    existing = Appointment.query.filter_by(
        doctor_id=data['doctor_id'], appointment_date=data.get('appointment_date'),
        time_slot=data['time_slot'], status='scheduled'
    ).first()
    if existing:
        errors.append("Time slot already booked for this doctor")
    if errors:
        return {"status": "error", "message": "; ".join(errors), "code": 400}
    return None

def validate_bill(data):
    errors = []
    required = ['patient_id', 'amount']
    missing = [f for f in required if not data.get(f)]
    if missing:
        return {"status": "error", "message": "Missing required fields", "missing_fields": missing, "code": 400}
    if not Patient.query.get(data['patient_id']):
        errors.append("Patient does not exist")
    try:
        amount = float(data['amount'])
        if amount <= 0:
            errors.append("Amount must be positive")
    except (ValueError, TypeError):
        errors.append("Amount must be numeric")
    if errors:
        return {"status": "error", "message": "; ".join(errors), "code": 400}
    return None

def validate_medicine(data, update=False):
    errors = []
    if not update and not data.get('name'):
        return {"status": "error", "message": "Missing required fields", "missing_fields": ["name"], "code": 400}
    if 'quantity' in data and data['quantity']:
        try:
            int(data['quantity'])
        except (ValueError, TypeError):
            errors.append("Quantity must be numeric")
    if 'price' in data and data['price']:
        try:
            p = float(data['price'])
            if p < 0:
                errors.append("Price must be non-negative")
        except (ValueError, TypeError):
            errors.append("Price must be numeric")
    if 'expiry_date' in data and data['expiry_date']:
        try:
            datetime.datetime.strptime(str(data['expiry_date']), '%Y-%m-%d').date()
        except ValueError:
            errors.append("Invalid expiry date format. Use YYYY-MM-DD")
    if errors:
        return {"status": "error", "message": "; ".join(errors), "code": 400}
    return None


# =============================================================================
# AUTH ROUTES
# =============================================================================

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        username = request.form.get('username', '').strip()
        password = request.form.get('password', '')
        user = User.query.filter_by(username=username, password=password).first()
        if user:
            session['user'] = username
            session['user_id'] = user.id
            session['role'] = user.role
            session['display_name'] = user.display_name or username
            if user.role == 'admin':
                return redirect(url_for('dashboard'))
            return redirect(url_for('hos_dashboard'))
        flash('Invalid credentials', 'error')
    return render_template('login.html')

@app.route('/logout')
def logout():
    session.clear()
    return redirect(url_for('login'))


# =============================================================================
# HOS DASHBOARD & UI ROUTES
# =============================================================================

@app.route('/hos/dashboard')
@login_required
def hos_dashboard():
    user_id = session.get('user_id')
    role = session.get('role', 'admin')
    # Tasks for this user
    my_tasks = HOSTask.query.filter_by(assigned_user_id=user_id).filter(
        HOSTask.status.in_(['pending', 'in_progress', 'escalated'])
    ).order_by(HOSTask.scheduled_time).all()
    # Alerts for this user
    my_alerts = HOSAlert.query.filter(
        HOSAlert.status == 'active',
        db.or_(
            HOSAlert.target_role.in_([role, 'all']),
            HOSAlert.target_user_id == user_id
        )
    ).order_by(HOSAlert.created_at.desc()).all()
    # Staff availability
    staff = User.query.filter(User.role != 'admin').all()
    # Stats
    stats = {
        'total_tasks': HOSTask.query.count(),
        'pending_tasks': HOSTask.query.filter_by(status='pending').count(),
        'active_emergencies': HOSEmergency.query.filter_by(status='active').count(),
        'available_staff': User.query.filter_by(status='available').filter(User.role != 'admin').count(),
        'active_alerts': HOSAlert.query.filter_by(status='active').count(),
        'patients': Patient.query.count(),
    }
    emergencies = HOSEmergency.query.filter_by(status='active').all()
    return render_template('hos_dashboard.html', my_tasks=my_tasks, my_alerts=my_alerts,
                           staff=staff, stats=stats, emergencies=emergencies, db_mode=DB_MODE)

@app.route('/hos/tasks')
@login_required
def hos_tasks():
    role = session.get('role', 'admin')
    user_id = session.get('user_id')
    if role == 'admin':
        tasks = HOSTask.query.order_by(HOSTask.created_at.desc()).all()
    else:
        tasks = HOSTask.query.filter_by(assigned_user_id=user_id).order_by(HOSTask.created_at.desc()).all()
    staff = User.query.filter(User.role != 'admin').all()
    patients = Patient.query.all()
    return render_template('hos_tasks.html', tasks=tasks, staff=staff, patients=patients)

@app.route('/hos/tasks/create', methods=['POST'])
@login_required
def hos_tasks_create():
    data = request.form.to_dict()
    title = data.get('title', '').strip()
    if not title:
        flash('Task title is required', 'error')
        return redirect(url_for('hos_tasks'))

    sched = None
    if data.get('scheduled_time'):
        try:
            sched = datetime.datetime.strptime(data['scheduled_time'], '%Y-%m-%dT%H:%M')
        except Exception:
            pass

    task = HOSTask(
        title=title,
        description=data.get('description', ''),
        assigned_user_id=int(data['assigned_user_id']) if data.get('assigned_user_id') else None,
        patient_id=int(data['patient_id']) if data.get('patient_id') else None,
        priority=data.get('priority', 'op'),
        status='pending',
        scheduled_time=sched,
        duration_minutes=int(data.get('duration_minutes', 30) or 30),
        department=data.get('department', ''),
        created_by=session.get('user_id')
    )

    # Auto-route if no user assigned
    if not task.assigned_user_id:
        routed = route_task(task)
        if routed:
            task.assigned_user_id = routed.id
    elif task.assigned_user_id and task.scheduled_time:
        # Check conflict
        if check_task_conflict(task.assigned_user_id, task.scheduled_time, task.duration_minutes):
            alt = route_task(task)
            if alt:
                flash(f'Conflict detected. Auto-reassigned to {alt.display_name}', 'success')
                task.assigned_user_id = alt.id

    db.session.add(task)
    db.session.commit()
    audit('HOS Task created', 'hos_task', task.task_id, f"Title: {title}")
    flash('Task created successfully', 'success')
    return redirect(url_for('hos_tasks'))

@app.route('/hos/tasks/<int:tid>/update-status', methods=['POST'])
@login_required
def hos_task_update_status(tid):
    task = HOSTask.query.get_or_404(tid)
    new_status = request.form.get('status', task.status)
    task.status = new_status
    task.updated_at = datetime.datetime.utcnow()
    if new_status == 'in_progress':
        user = User.query.get(task.assigned_user_id)
        if user:
            user.status = 'busy'
            user.current_task_id = tid
    elif new_status == 'completed':
        user = User.query.get(task.assigned_user_id)
        if user:
            user.status = 'available'
            user.current_task_id = None
    db.session.commit()
    flash(f'Task status updated to {new_status}', 'success')
    return redirect(url_for('hos_tasks'))

@app.route('/hos/tasks/<int:tid>/escalate', methods=['POST'])
@login_required
def hos_task_escalate(tid):
    task = HOSTask.query.get_or_404(tid)
    result = escalate_task(task)
    if result:
        flash(f'Task escalated and assigned to {result.display_name}', 'success')
    else:
        flash('Escalation failed — no available staff at next level', 'error')
    return redirect(url_for('hos_tasks'))

@app.route('/hos/emergency', methods=['POST'])
@login_required
def hos_trigger_emergency():
    data = request.form.to_dict()
    desc = data.get('description', 'Emergency triggered').strip()
    patient_id = int(data['patient_id']) if data.get('patient_id') else None
    location = data.get('location', '')
    emergency = handle_emergency(desc, patient_id, location)
    flash('🚨 Emergency triggered! All available doctors notified.', 'error')
    next_url = request.form.get('next', url_for('hos_dashboard'))
    return redirect(next_url)

@app.route('/hos/alerts/<int:aid>/acknowledge', methods=['POST'])
@login_required
def hos_alert_acknowledge(aid):
    alert = HOSAlert.query.get_or_404(aid)
    alert.status = 'acknowledged'
    alert.acknowledged_by = session.get('user_id')
    db.session.commit()
    flash('Alert acknowledged', 'success')
    return redirect(request.form.get('next', url_for('hos_dashboard')))

@app.route('/hos/emergency/<int:eid>/accept', methods=['POST'])
@login_required
def hos_emergency_accept(eid):
    emergency = HOSEmergency.query.get_or_404(eid)
    user_id = session.get('user_id')
    if emergency.status == 'active':
        emergency.accepted_by = user_id
        emergency.assigned_doctor_id = user_id
        emergency.status = 'assigned'
        # Update related task
        task = HOSTask.query.filter_by(priority='emergency', status='pending').filter(
            HOSTask.title.like(f'%{emergency.description[:50]}%')
        ).first()
        if task:
            task.assigned_user_id = user_id
            task.status = 'in_progress'
        user = User.query.get(user_id)
        if user:
            user.status = 'busy'
        db.session.commit()
        flash('Emergency accepted! You are now assigned.', 'success')
    else:
        flash('Emergency already accepted by another doctor.', 'error')
    return redirect(url_for('hos_dashboard'))

@app.route('/hos/staff/status', methods=['POST'])
@login_required
def hos_staff_update_status():
    new_status = request.form.get('status', 'available')
    if new_status not in VALID_STATUSES:
        flash('Invalid status', 'error')
        return redirect(url_for('hos_dashboard'))
    user = User.query.get(session.get('user_id'))
    if user:
        user.status = new_status
        db.session.commit()
    flash(f'Status updated to {new_status}', 'success')
    return redirect(url_for('hos_dashboard'))

@app.route('/hos/handover', methods=['POST'])
@login_required
def hos_handover():
    data = request.form.to_dict()
    to_user_id = int(data.get('to_user_id', 0))
    task_id = int(data.get('task_id', 0)) if data.get('task_id') else None
    notes = data.get('notes', '')
    if not to_user_id:
        flash('Target user required', 'error')
        return redirect(url_for('hos_tasks'))
    handover = HOSHandover(
        from_user_id=session.get('user_id'),
        to_user_id=to_user_id,
        task_id=task_id,
        notes=notes,
        status='pending'
    )
    db.session.add(handover)
    db.session.commit()
    # Auto-accept and reassign
    if task_id:
        task = HOSTask.query.get(task_id)
        if task:
            task.assigned_user_id = to_user_id
            db.session.commit()
    create_alert(
        alert_type='info',
        title='Handover initiated',
        message=f'Task handover to user {to_user_id}. Notes: {notes}',
        priority='normal',
        target_user_id=to_user_id,
        task_id=task_id
    )
    flash('Handover completed', 'success')
    return redirect(url_for('hos_tasks'))

@app.route('/hos/team')
@login_required
def hos_team():
    staff = User.query.filter(User.role != 'admin').all()
    # Get current task for each
    staff_data = []
    for s in staff:
        current_task = None
        if s.current_task_id:
            current_task = HOSTask.query.get(s.current_task_id)
        active_tasks = HOSTask.query.filter_by(assigned_user_id=s.id).filter(
            HOSTask.status.in_(['pending', 'in_progress'])
        ).count()
        staff_data.append({
            'user': s,
            'current_task': current_task,
            'active_tasks': active_tasks
        })
    return render_template('hos_team.html', staff_data=staff_data)


# =============================================================================
# HOS API ENDPOINTS
# =============================================================================

@app.route('/api/hos/alerts', methods=['GET'])
def api_hos_alerts():
    """Polling endpoint for popup alerts."""
    user_id = request.args.get('user_id', type=int)
    role = request.args.get('role', 'all')
    alerts = HOSAlert.query.filter(
        HOSAlert.status == 'active',
        db.or_(
            HOSAlert.target_role.in_([role, 'all']),
            HOSAlert.target_user_id == user_id
        )
    ).order_by(HOSAlert.created_at.desc()).limit(20).all()
    data = [{
        'alert_id': a.alert_id, 'alert_type': a.alert_type, 'title': a.title,
        'message': a.message, 'priority': a.priority, 'target_role': a.target_role,
        'status': a.status, 'created_at': a.created_at.isoformat() if a.created_at else ''
    } for a in alerts]
    return jsonify({"status": "success", "data": data, "count": len(data)})

@app.route('/api/hos/staff', methods=['GET'])
def api_hos_staff():
    staff = User.query.filter(User.role != 'admin').all()
    data = [{
        'id': s.id, 'username': s.username, 'display_name': s.display_name,
        'role': s.role, 'department': s.department, 'status': s.status
    } for s in staff]
    return jsonify({"status": "success", "data": data})

@app.route('/api/hos/tasks', methods=['GET'])
def api_hos_tasks():
    user_id = request.args.get('user_id', type=int)
    if user_id:
        tasks = HOSTask.query.filter_by(assigned_user_id=user_id).order_by(HOSTask.created_at.desc()).all()
    else:
        tasks = HOSTask.query.order_by(HOSTask.created_at.desc()).all()
    data = [{
        'task_id': t.task_id, 'title': t.title, 'description': t.description,
        'priority': t.priority, 'status': t.status, 'assigned_user_id': t.assigned_user_id,
        'patient_id': t.patient_id, 'department': t.department,
        'scheduled_time': t.scheduled_time.isoformat() if t.scheduled_time else '',
        'duration_minutes': t.duration_minutes
    } for t in tasks]
    return jsonify({"status": "success", "data": data})

@app.route('/api/hos/emergencies', methods=['GET'])
def api_hos_emergencies():
    emergencies = HOSEmergency.query.filter_by(status='active').all()
    data = [{
        'emergency_id': e.emergency_id, 'description': e.description,
        'location': e.location, 'status': e.status, 'patient_id': e.patient_id,
        'created_at': e.created_at.isoformat() if e.created_at else ''
    } for e in emergencies]
    return jsonify({"status": "success", "data": data})

@app.route('/api/test/run-scenario', methods=['POST'])
@require_api_key
def api_test_scenario():
    """Run a test scenario."""
    data = request.json or {}
    scenario = data.get('scenario', 'basic')
    results = []

    if scenario == 'emergency':
        e = handle_emergency("Test emergency - cardiac arrest", patient_id=1, location="ICU-1")
        results.append(f"Emergency {e.emergency_id} created")
    elif scenario == 'escalation':
        task = HOSTask.query.filter_by(status='pending').first()
        if task:
            r = escalate_task(task)
            results.append(f"Task {task.task_id} escalated, assigned to: {r.display_name if r else 'none'}")
    elif scenario == 'conflict':
        now = datetime.datetime.utcnow()
        t1 = HOSTask(title="Test conflict A", assigned_user_id=2, priority="op",
                     scheduled_time=now, duration_minutes=60, status="pending")
        db.session.add(t1)
        db.session.commit()
        has_conflict = check_task_conflict(2, now + datetime.timedelta(minutes=30), 30)
        results.append(f"Conflict detected: {has_conflict}")
    elif scenario == 'workaround':
        task = HOSTask.query.filter_by(status='missed').first()
        if not task:
            task = HOSTask.query.filter_by(status='pending').first()
        if task:
            task.status = 'missed'
            db.session.commit()
            r = apply_workaround(task)
            results.append(f"Workaround applied: assigned to {r.display_name if r else 'none'}")
    else:
        results.append("Available scenarios: emergency, escalation, conflict, workaround")

    return jsonify({"status": "success", "scenario": scenario, "results": results})


# =============================================================================
# ADMIN DASHBOARD ROUTES (existing)
# =============================================================================

@app.route('/admin/dashboard')
@login_required
def dashboard():
    stats = {
        'patients': Patient.query.count(),
        'doctors': Doctor.query.count(),
        'appointments': Appointment.query.count(),
        'bills': Bill.query.count(),
        'medicines': Medicine.query.count(),
        'prescriptions': Prescription.query.count(),
        'pending_appointments': Appointment.query.filter_by(status='scheduled').count(),
        'pending_bills': Bill.query.filter_by(status='pending').count(),
    }
    recent_appointments = Appointment.query.order_by(Appointment.created_date.desc()).limit(5).all()
    recent_patients = Patient.query.order_by(Patient.created_date.desc()).limit(5).all()
    return render_template('dashboard.html', stats=stats,
                           recent_appointments=recent_appointments,
                           recent_patients=recent_patients, db_mode=DB_MODE)

@app.route('/admin/patients')
@login_required
def patients_list():
    patients = Patient.query.order_by(Patient.created_date.desc()).all()
    return render_template('patients.html', patients=patients)

@app.route('/admin/patients/add', methods=['POST'])
@login_required
def patients_add():
    data = request.form.to_dict()
    err = validate_patient(data)
    if err:
        flash(err['message'], 'error')
        return redirect(url_for('patients_list'))
    p = Patient(name=data['name'], age=int(data['age']), gender=data.get('gender', ''),
                phone=data['phone'], address=data.get('address', ''),
                blood_group=data['blood_group'], medical_history=data.get('medical_history', ''))
    db.session.add(p)
    db.session.commit()
    audit('Patient created', 'patient', p.patient_id, f"Name: {p.name}")
    flash('Patient added successfully', 'success')
    return redirect(url_for('patients_list'))

@app.route('/admin/patients/edit/<int:pid>', methods=['POST'])
@login_required
def patients_edit(pid):
    p = Patient.query.get_or_404(pid)
    data = request.form.to_dict()
    err = validate_patient(data, update=True)
    if err:
        flash(err['message'], 'error')
        return redirect(url_for('patients_list'))
    if data.get('name'): p.name = data['name']
    if data.get('age'): p.age = int(data['age'])
    if 'gender' in data: p.gender = data['gender']
    if data.get('phone'): p.phone = data['phone']
    if 'address' in data: p.address = data['address']
    if data.get('blood_group'): p.blood_group = data['blood_group']
    if 'medical_history' in data: p.medical_history = data['medical_history']
    db.session.commit()
    audit('Patient updated', 'patient', pid, f"Name: {p.name}")
    flash('Patient updated successfully', 'success')
    return redirect(url_for('patients_list'))

@app.route('/admin/patients/delete/<int:pid>')
@login_required
def patients_delete(pid):
    p = Patient.query.get_or_404(pid)
    audit('Patient deleted', 'patient', pid, f"Name: {p.name}")
    db.session.delete(p)
    db.session.commit()
    flash('Patient deleted', 'success')
    return redirect(url_for('patients_list'))

@app.route('/admin/doctors')
@login_required
def doctors_list():
    doctors = Doctor.query.order_by(Doctor.created_date.desc()).all()
    return render_template('doctors.html', doctors=doctors)

@app.route('/admin/doctors/add', methods=['POST'])
@login_required
def doctors_add():
    data = request.form.to_dict()
    err = validate_doctor(data)
    if err:
        flash(err['message'], 'error')
        return redirect(url_for('doctors_list'))
    d = Doctor(name=data['name'], specialization=data.get('specialization', ''),
               department=data.get('department', ''), experience=int(data.get('experience', 0) or 0),
               phone=data.get('phone', ''), email=data.get('email', ''))
    db.session.add(d)
    db.session.commit()
    audit('Doctor created', 'doctor', d.doctor_id, f"Name: {d.name}")
    flash('Doctor added successfully', 'success')
    return redirect(url_for('doctors_list'))

@app.route('/admin/doctors/edit/<int:did>', methods=['POST'])
@login_required
def doctors_edit(did):
    d = Doctor.query.get_or_404(did)
    data = request.form.to_dict()
    err = validate_doctor(data, update=True)
    if err:
        flash(err['message'], 'error')
        return redirect(url_for('doctors_list'))
    if data.get('name'): d.name = data['name']
    if 'specialization' in data: d.specialization = data['specialization']
    if 'department' in data: d.department = data['department']
    if 'experience' in data and data['experience']: d.experience = int(data['experience'])
    if 'phone' in data: d.phone = data['phone']
    if 'email' in data: d.email = data['email']
    db.session.commit()
    audit('Doctor updated', 'doctor', did, f"Name: {d.name}")
    flash('Doctor updated successfully', 'success')
    return redirect(url_for('doctors_list'))

@app.route('/admin/doctors/delete/<int:did>')
@login_required
def doctors_delete(did):
    d = Doctor.query.get_or_404(did)
    audit('Doctor deleted', 'doctor', did, f"Name: {d.name}")
    db.session.delete(d)
    db.session.commit()
    flash('Doctor deleted', 'success')
    return redirect(url_for('doctors_list'))

@app.route('/admin/appointments')
@login_required
def appointments_list():
    appointments = Appointment.query.order_by(Appointment.created_date.desc()).all()
    patients = Patient.query.all()
    doctors = Doctor.query.all()
    return render_template('appointments.html', appointments=appointments, patients=patients, doctors=doctors)

@app.route('/admin/appointments/add', methods=['POST'])
@login_required
def appointments_add():
    data = request.form.to_dict()
    err = validate_appointment(data)
    if err:
        flash(err['message'], 'error')
        return redirect(url_for('appointments_list'))
    a = Appointment(patient_id=int(data['patient_id']), doctor_id=int(data['doctor_id']),
                    appointment_date=datetime.datetime.strptime(data['appointment_date'], '%Y-%m-%d').date(),
                    time_slot=data['time_slot'], status='scheduled', notes=data.get('notes', ''))
    db.session.add(a)
    db.session.commit()
    audit('Appointment booked', 'appointment', a.appointment_id,
          f"Patient: {data['patient_id']}, Doctor: {data['doctor_id']}")
    flash('Appointment booked successfully', 'success')
    return redirect(url_for('appointments_list'))

@app.route('/admin/appointments/cancel/<int:aid>')
@login_required
def appointments_cancel(aid):
    a = Appointment.query.get_or_404(aid)
    a.status = 'cancelled'
    db.session.commit()
    audit('Appointment cancelled', 'appointment', aid)
    flash('Appointment cancelled', 'success')
    return redirect(url_for('appointments_list'))

@app.route('/admin/appointments/complete/<int:aid>')
@login_required
def appointments_complete(aid):
    a = Appointment.query.get_or_404(aid)
    a.status = 'completed'
    db.session.commit()
    audit('Appointment completed', 'appointment', aid)
    flash('Appointment marked as completed', 'success')
    return redirect(url_for('appointments_list'))

@app.route('/admin/billing')
@login_required
def billing_list():
    bills = Bill.query.order_by(Bill.created_date.desc()).all()
    patients = Patient.query.all()
    return render_template('billing.html', bills=bills, patients=patients)

@app.route('/admin/billing/add', methods=['POST'])
@login_required
def billing_add():
    data = request.form.to_dict()
    err = validate_bill(data)
    if err:
        flash(err['message'], 'error')
        return redirect(url_for('billing_list'))
    b = Bill(patient_id=int(data['patient_id']), amount=float(data['amount']),
             payment_method=data.get('payment_method', 'cash'), status=data.get('status', 'pending'))
    db.session.add(b)
    db.session.commit()
    audit('Bill generated', 'bill', b.bill_id, f"Patient: {data['patient_id']}, Amount: {data['amount']}")
    flash('Bill created successfully', 'success')
    return redirect(url_for('billing_list'))

@app.route('/admin/billing/pay/<int:bid>')
@login_required
def billing_pay(bid):
    b = Bill.query.get_or_404(bid)
    b.status = 'paid'
    db.session.commit()
    audit('Bill paid', 'bill', bid)
    flash('Bill marked as paid', 'success')
    return redirect(url_for('billing_list'))

@app.route('/admin/pharmacy')
@login_required
def pharmacy_list():
    medicines = Medicine.query.order_by(Medicine.created_date.desc()).all()
    return render_template('pharmacy.html', medicines=medicines)

@app.route('/admin/pharmacy/add', methods=['POST'])
@login_required
def pharmacy_add():
    data = request.form.to_dict()
    err = validate_medicine(data)
    if err:
        flash(err['message'], 'error')
        return redirect(url_for('pharmacy_list'))
    m = Medicine(name=data['name'], quantity=int(data.get('quantity', 0) or 0),
                 price=float(data.get('price', 0) or 0),
                 expiry_date=datetime.datetime.strptime(data['expiry_date'], '%Y-%m-%d').date() if data.get('expiry_date') else None,
                 supplier=data.get('supplier', ''))
    db.session.add(m)
    db.session.commit()
    audit('Medicine added', 'medicine', m.medicine_id, f"Name: {m.name}")
    flash('Medicine added successfully', 'success')
    return redirect(url_for('pharmacy_list'))

@app.route('/admin/pharmacy/edit/<int:mid>', methods=['POST'])
@login_required
def pharmacy_edit(mid):
    m = Medicine.query.get_or_404(mid)
    data = request.form.to_dict()
    err = validate_medicine(data, update=True)
    if err:
        flash(err['message'], 'error')
        return redirect(url_for('pharmacy_list'))
    if data.get('name'): m.name = data['name']
    if 'quantity' in data and data['quantity']: m.quantity = int(data['quantity'])
    if 'price' in data and data['price']: m.price = float(data['price'])
    if data.get('expiry_date'):
        m.expiry_date = datetime.datetime.strptime(data['expiry_date'], '%Y-%m-%d').date()
    if 'supplier' in data: m.supplier = data['supplier']
    db.session.commit()
    audit('Medicine updated', 'medicine', mid, f"Name: {m.name}")
    flash('Medicine updated successfully', 'success')
    return redirect(url_for('pharmacy_list'))

@app.route('/admin/pharmacy/delete/<int:mid>')
@login_required
def pharmacy_delete(mid):
    m = Medicine.query.get_or_404(mid)
    audit('Medicine deleted', 'medicine', mid, f"Name: {m.name}")
    db.session.delete(m)
    db.session.commit()
    flash('Medicine deleted', 'success')
    return redirect(url_for('pharmacy_list'))

@app.route('/admin/prescriptions')
@login_required
def prescriptions_list():
    prescriptions = Prescription.query.order_by(Prescription.created_date.desc()).all()
    appointments = Appointment.query.filter_by(status='completed').all()
    doctors = Doctor.query.all()
    return render_template('prescriptions.html', prescriptions=prescriptions,
                           appointments=appointments, doctors=doctors)

@app.route('/admin/prescriptions/add', methods=['POST'])
@login_required
def prescriptions_add():
    data = request.form.to_dict()
    if not data.get('appointment_id') or not data.get('doctor_id'):
        flash('Appointment and Doctor are required', 'error')
        return redirect(url_for('prescriptions_list'))
    p = Prescription(appointment_id=int(data['appointment_id']),
                     doctor_id=int(data['doctor_id']), notes=data.get('notes', ''))
    db.session.add(p)
    db.session.commit()
    i = 0
    while f'medicine_name_{i}' in data:
        if data[f'medicine_name_{i}']:
            item = PrescriptionItem(
                prescription_id=p.prescription_id, medicine_name=data[f'medicine_name_{i}'],
                dosage=data.get(f'dosage_{i}', ''), duration=data.get(f'duration_{i}', ''),
                instructions=data.get(f'instructions_{i}', ''))
            db.session.add(item)
        i += 1
    db.session.commit()
    audit('Prescription created', 'prescription', p.prescription_id)
    flash('Prescription created successfully', 'success')
    return redirect(url_for('prescriptions_list'))

@app.route('/admin/api-logs')
@login_required
def api_logs_list():
    logs = APILog.query.order_by(APILog.timestamp.desc()).limit(100).all()
    return render_template('api_logs.html', logs=logs)

@app.route('/admin/system-health')
@login_required
def system_health_page():
    health_records = SystemHealth.query.order_by(SystemHealth.timestamp.desc()).limit(50).all()
    audit_records = AuditLog.query.order_by(AuditLog.timestamp.desc()).limit(50).all()
    return render_template('system_health.html', health_records=health_records, audit_records=audit_records)

@app.route('/admin/sql', methods=['GET', 'POST'])
@login_required
def sql_workbench():
    result = None; columns = None; error = None; query = ''
    if request.method == 'POST':
        query = request.form.get('query', '').strip()
        if not query:
            error = "Query cannot be empty"
        else:
            upper_query = query.upper()
            forbidden = ['DROP', 'TRUNCATE', 'GRANT', 'REVOKE']
            if any(word in upper_query for word in forbidden):
                error = f"Operation forbidden. Blocked keywords: {', '.join(forbidden)}"
            else:
                try:
                    res = db.session.execute(text(query))
                    if upper_query.startswith('SELECT') or upper_query.startswith('SHOW') or upper_query.startswith('DESCRIBE'):
                        columns = list(res.keys())
                        result = [list(row) for row in res.fetchall()]
                    else:
                        db.session.commit()
                        result = [[f"Query executed successfully. Rows affected: {res.rowcount}"]]
                        columns = ['Result']
                except Exception as e:
                    db.session.rollback()
                    error = str(e)
    return render_template('sql_workbench.html', result=result, columns=columns, error=error, query=query)

@app.route('/admin/dynamic-modules')
@login_required
def dynamic_modules_list():
    modules = DynamicModule.query.all()
    return render_template('dynamic_modules.html', modules=modules)

@app.route('/admin/dynamic-modules/create', methods=['POST'])
@login_required
def dynamic_modules_create():
    data = request.form.to_dict()
    name = data.get('name', '').strip()
    if not name:
        flash('Module name is required', 'error')
        return redirect(url_for('dynamic_modules_list'))
    slug = re.sub(r'[^a-z0-9]+', '_', name.lower()).strip('_')
    if DynamicModule.query.filter_by(slug=slug).first():
        flash('Module with this name already exists', 'error')
        return redirect(url_for('dynamic_modules_list'))
    mod = DynamicModule(name=name, slug=slug, description=data.get('description', ''))
    db.session.add(mod)
    db.session.commit()
    i = 0
    while f'field_name_{i}' in data:
        if data[f'field_name_{i}']:
            field = DynamicField(module_id=mod.module_id, field_name=data[f'field_name_{i}'],
                                 field_type=data.get(f'field_type_{i}', 'text'),
                                 is_required=bool(data.get(f'field_required_{i}')))
            db.session.add(field)
        i += 1
    db.session.commit()
    audit('Dynamic module created', 'dynamic_module', mod.module_id, f"Name: {name}")
    flash(f'Module "{name}" created successfully', 'success')
    return redirect(url_for('dynamic_modules_list'))

@app.route('/admin/dynamic-modules/<int:mid>')
@login_required
def dynamic_module_view(mid):
    mod = DynamicModule.query.get_or_404(mid)
    records = DynamicRecord.query.filter_by(module_id=mid).order_by(DynamicRecord.created_date.desc()).all()
    parsed_records = []
    for r in records:
        try:
            parsed_records.append({'record_id': r.record_id, 'data': json.loads(r.data), 'created_date': r.created_date})
        except Exception:
            parsed_records.append({'record_id': r.record_id, 'data': {}, 'created_date': r.created_date})
    return render_template('dynamic_module_view.html', module=mod, records=parsed_records)

@app.route('/admin/dynamic-modules/<int:mid>/add', methods=['POST'])
@login_required
def dynamic_module_add_record(mid):
    mod = DynamicModule.query.get_or_404(mid)
    data = {}
    for field in mod.fields:
        val = request.form.get(field.field_name, '')
        if field.is_required and not val:
            flash(f'Field "{field.field_name}" is required', 'error')
            return redirect(url_for('dynamic_module_view', mid=mid))
        data[field.field_name] = val
    record = DynamicRecord(module_id=mid, data=json.dumps(data))
    db.session.add(record)
    db.session.commit()
    flash('Record added successfully', 'success')
    return redirect(url_for('dynamic_module_view', mid=mid))

@app.route('/admin/dynamic-modules/<int:mid>/delete/<int:rid>')
@login_required
def dynamic_module_delete_record(mid, rid):
    r = DynamicRecord.query.get_or_404(rid)
    db.session.delete(r)
    db.session.commit()
    flash('Record deleted', 'success')
    return redirect(url_for('dynamic_module_view', mid=mid))

@app.route('/admin/dynamic-modules/delete/<int:mid>')
@login_required
def dynamic_modules_delete(mid):
    mod = DynamicModule.query.get_or_404(mid)
    DynamicRecord.query.filter_by(module_id=mid).delete()
    db.session.delete(mod)
    db.session.commit()
    flash('Module deleted', 'success')
    return redirect(url_for('dynamic_modules_list'))


# =============================================================================
# REST API ENDPOINTS (existing)
# =============================================================================

@app.route('/api/health', methods=['GET'])
def api_health():
    db_status = 'unknown'
    db_type = 'sqlite' if DB_MODE == 'fallback' else 'mysql'
    try:
        db.session.execute(text('SELECT 1'))
        db_status = 'connected'
    except Exception:
        db_status = 'disconnected'
    resp = {
        "status": "OK" if db_status == 'connected' else "DEGRADED",
        "application": "MediVault HOS",
        "version": "2.0",
        "database": db_status,
        "database_type": db_type,
        "mode": DB_MODE,
        "hos_enabled": True,
        "timestamp": datetime.datetime.utcnow().isoformat()
    }
    if DB_MODE == "fallback":
        resp["reason"] = DB_REASON
    if DB_MODE == "maintenance":
        resp["status"] = "MAINTENANCE"
    return jsonify(resp)

@app.route('/api/patients', methods=['GET'])
@require_api_key
@log_api
def api_patients_list():
    patients = Patient.query.all()
    data = [{"patient_id": p.patient_id, "name": p.name, "age": p.age, "gender": p.gender,
             "phone": p.phone, "blood_group": p.blood_group, "address": p.address,
             "medical_history": p.medical_history, "created_date": str(p.created_date)} for p in patients]
    return jsonify({"status": "success", "data": data})

@app.route('/api/patients', methods=['POST'])
@require_api_key
@log_api
def api_patients_create():
    data = request.json
    if not data:
        return jsonify({"status": "error", "message": "Request body required", "code": 400}), 400
    err = validate_patient(data)
    if err:
        return jsonify(err), err['code']
    p = Patient(name=data['name'], age=int(data['age']), gender=data.get('gender', ''),
                phone=data['phone'], address=data.get('address', ''),
                blood_group=data['blood_group'], medical_history=data.get('medical_history', ''))
    db.session.add(p)
    db.session.commit()
    audit('Patient created via API', 'patient', p.patient_id, f"Name: {p.name}")
    return jsonify({"status": "success", "message": "Patient created", "data": {"patient_id": p.patient_id}})

@app.route('/api/patients/<int:pid>', methods=['GET'])
@require_api_key
@log_api
def api_patients_get(pid):
    p = Patient.query.get(pid)
    if not p:
        return jsonify({"status": "error", "message": "Patient not found", "code": 404}), 404
    return jsonify({"status": "success", "data": {
        "patient_id": p.patient_id, "name": p.name, "age": p.age, "gender": p.gender,
        "phone": p.phone, "blood_group": p.blood_group, "address": p.address,
        "medical_history": p.medical_history, "created_date": str(p.created_date)}})

@app.route('/api/patients/<int:pid>', methods=['PUT'])
@require_api_key
@log_api
def api_patients_update(pid):
    p = Patient.query.get(pid)
    if not p:
        return jsonify({"status": "error", "message": "Patient not found", "code": 404}), 404
    data = request.json
    err = validate_patient(data, update=True)
    if err:
        return jsonify(err), err['code']
    if data.get('name'): p.name = data['name']
    if data.get('age'): p.age = int(data['age'])
    if 'gender' in data: p.gender = data['gender']
    if data.get('phone'): p.phone = data['phone']
    if 'address' in data: p.address = data['address']
    if data.get('blood_group'): p.blood_group = data['blood_group']
    if 'medical_history' in data: p.medical_history = data['medical_history']
    db.session.commit()
    audit('Patient updated via API', 'patient', pid)
    return jsonify({"status": "success", "message": "Patient updated"})

@app.route('/api/patients/<int:pid>', methods=['DELETE'])
@require_api_key
@log_api
def api_patients_delete(pid):
    p = Patient.query.get(pid)
    if not p:
        return jsonify({"status": "error", "message": "Patient not found", "code": 404}), 404
    db.session.delete(p)
    db.session.commit()
    audit('Patient deleted via API', 'patient', pid)
    return jsonify({"status": "success", "message": "Patient deleted"})

@app.route('/api/doctors', methods=['GET'])
@require_api_key
@log_api
def api_doctors_list():
    doctors = Doctor.query.all()
    data = [{"doctor_id": d.doctor_id, "name": d.name, "specialization": d.specialization,
             "department": d.department, "experience": d.experience, "phone": d.phone,
             "email": d.email} for d in doctors]
    return jsonify({"status": "success", "data": data})

@app.route('/api/doctors', methods=['POST'])
@require_api_key
@log_api
def api_doctors_create():
    data = request.json
    if not data:
        return jsonify({"status": "error", "message": "Request body required", "code": 400}), 400
    err = validate_doctor(data)
    if err:
        return jsonify(err), err['code']
    d = Doctor(name=data['name'], specialization=data.get('specialization', ''),
               department=data.get('department', ''), experience=int(data.get('experience', 0) or 0),
               phone=data.get('phone', ''), email=data.get('email', ''))
    db.session.add(d)
    db.session.commit()
    audit('Doctor created via API', 'doctor', d.doctor_id)
    return jsonify({"status": "success", "message": "Doctor created", "data": {"doctor_id": d.doctor_id}})

@app.route('/api/doctors/<int:did>', methods=['GET'])
@require_api_key
@log_api
def api_doctors_get(did):
    d = Doctor.query.get(did)
    if not d:
        return jsonify({"status": "error", "message": "Doctor not found", "code": 404}), 404
    return jsonify({"status": "success", "data": {
        "doctor_id": d.doctor_id, "name": d.name, "specialization": d.specialization,
        "department": d.department, "experience": d.experience, "phone": d.phone, "email": d.email}})

@app.route('/api/doctors/<int:did>', methods=['PUT'])
@require_api_key
@log_api
def api_doctors_update(did):
    d = Doctor.query.get(did)
    if not d:
        return jsonify({"status": "error", "message": "Doctor not found", "code": 404}), 404
    data = request.json
    err = validate_doctor(data, update=True)
    if err:
        return jsonify(err), err['code']
    if data.get('name'): d.name = data['name']
    if 'specialization' in data: d.specialization = data['specialization']
    if 'department' in data: d.department = data['department']
    if 'experience' in data: d.experience = int(data.get('experience', 0) or 0)
    if 'phone' in data: d.phone = data['phone']
    if 'email' in data: d.email = data['email']
    db.session.commit()
    audit('Doctor updated via API', 'doctor', did)
    return jsonify({"status": "success", "message": "Doctor updated"})

@app.route('/api/doctors/<int:did>', methods=['DELETE'])
@require_api_key
@log_api
def api_doctors_delete(did):
    d = Doctor.query.get(did)
    if not d:
        return jsonify({"status": "error", "message": "Doctor not found", "code": 404}), 404
    db.session.delete(d)
    db.session.commit()
    audit('Doctor deleted via API', 'doctor', did)
    return jsonify({"status": "success", "message": "Doctor deleted"})

@app.route('/api/appointments', methods=['GET'])
@require_api_key
@log_api
def api_appointments_list():
    appts = Appointment.query.all()
    data = [{"appointment_id": a.appointment_id, "patient_id": a.patient_id,
             "doctor_id": a.doctor_id, "appointment_date": str(a.appointment_date),
             "time_slot": a.time_slot, "status": a.status, "notes": a.notes} for a in appts]
    return jsonify({"status": "success", "data": data})

@app.route('/api/appointments', methods=['POST'])
@require_api_key
@log_api
def api_appointments_create():
    data = request.json
    if not data:
        return jsonify({"status": "error", "message": "Request body required", "code": 400}), 400
    err = validate_appointment(data)
    if err:
        return jsonify(err), err['code']
    a = Appointment(patient_id=int(data['patient_id']), doctor_id=int(data['doctor_id']),
                    appointment_date=datetime.datetime.strptime(data['appointment_date'], '%Y-%m-%d').date(),
                    time_slot=data['time_slot'], status='scheduled', notes=data.get('notes', ''))
    db.session.add(a)
    db.session.commit()
    audit('Appointment booked via API', 'appointment', a.appointment_id)
    return jsonify({"status": "success", "message": "Appointment booked", "data": {"appointment_id": a.appointment_id}})

@app.route('/api/bills', methods=['GET'])
@require_api_key
@log_api
def api_bills_list():
    bills = Bill.query.all()
    data = [{"bill_id": b.bill_id, "patient_id": b.patient_id, "amount": b.amount,
             "payment_method": b.payment_method, "status": b.status,
             "created_date": str(b.created_date)} for b in bills]
    return jsonify({"status": "success", "data": data})

@app.route('/api/bills', methods=['POST'])
@require_api_key
@log_api
def api_bills_create():
    data = request.json
    if not data:
        return jsonify({"status": "error", "message": "Request body required", "code": 400}), 400
    err = validate_bill(data)
    if err:
        return jsonify(err), err['code']
    b = Bill(patient_id=int(data['patient_id']), amount=float(data['amount']),
             payment_method=data.get('payment_method', 'cash'), status=data.get('status', 'pending'))
    db.session.add(b)
    db.session.commit()
    audit('Bill created via API', 'bill', b.bill_id)
    return jsonify({"status": "success", "message": "Bill created", "data": {"bill_id": b.bill_id}})

@app.route('/api/medicines', methods=['GET'])
@require_api_key
@log_api
def api_medicines_list():
    meds = Medicine.query.all()
    data = [{"medicine_id": m.medicine_id, "name": m.name, "quantity": m.quantity,
             "price": m.price, "expiry_date": str(m.expiry_date) if m.expiry_date else None,
             "supplier": m.supplier} for m in meds]
    return jsonify({"status": "success", "data": data})

@app.route('/api/medicines', methods=['POST'])
@require_api_key
@log_api
def api_medicines_create():
    data = request.json
    if not data:
        return jsonify({"status": "error", "message": "Request body required", "code": 400}), 400
    err = validate_medicine(data)
    if err:
        return jsonify(err), err['code']
    m = Medicine(name=data['name'], quantity=int(data.get('quantity', 0) or 0),
                 price=float(data.get('price', 0) or 0),
                 expiry_date=datetime.datetime.strptime(data['expiry_date'], '%Y-%m-%d').date() if data.get('expiry_date') else None,
                 supplier=data.get('supplier', ''))
    db.session.add(m)
    db.session.commit()
    audit('Medicine added via API', 'medicine', m.medicine_id)
    return jsonify({"status": "success", "message": "Medicine added", "data": {"medicine_id": m.medicine_id}})

@app.route('/api/modules', methods=['GET'])
@require_api_key
@log_api
def api_modules_list():
    modules = DynamicModule.query.all()
    data = [{"module_id": m.module_id, "name": m.name, "slug": m.slug, "description": m.description} for m in modules]
    return jsonify({"status": "success", "data": data})

@app.route('/api/modules/<int:mid>/records', methods=['GET'])
@require_api_key
@log_api
def api_module_records(mid):
    records = DynamicRecord.query.filter_by(module_id=mid).all()
    data = []
    for r in records:
        try:
            data.append({"record_id": r.record_id, "data": json.loads(r.data), "created_date": str(r.created_date)})
        except Exception:
            data.append({"record_id": r.record_id, "data": {}, "created_date": str(r.created_date)})
    return jsonify({"status": "success", "data": data})

@app.route('/api/modules/<int:mid>/records', methods=['POST'])
@require_api_key
@log_api
def api_module_records_create(mid):
    mod = DynamicModule.query.get(mid)
    if not mod:
        return jsonify({"status": "error", "message": "Module not found", "code": 404}), 404
    data = request.json
    if not data:
        return jsonify({"status": "error", "message": "Request body required", "code": 400}), 400
    for field in mod.fields:
        if field.is_required and not data.get(field.field_name):
            return jsonify({"status": "error", "message": f"Field '{field.field_name}' is required", "code": 400}), 400
    record = DynamicRecord(module_id=mid, data=json.dumps(data))
    db.session.add(record)
    db.session.commit()
    return jsonify({"status": "success", "message": "Record created", "data": {"record_id": record.record_id}})


# =============================================================================
# ADMIN CONFIG API — UI-controlled DB credentials
# =============================================================================

@app.route('/api/admin/config', methods=['GET'])
@login_required
def api_admin_config():
    if session.get('role') != 'admin':
        return jsonify({"status": "error", "message": "Admin only", "code": 403}), 403
    return jsonify({
        "status": "success",
        "data": {
            "db_mode": DB_MODE,
            "db_reason": DB_REASON,
            "db_host": os.getenv("DB_HOST", "localhost"),
            "db_name": os.getenv("DB_NAME", ""),
            "db_user": os.getenv("DB_USER", ""),
            "has_password": bool(os.getenv("DB_PASSWORD", "")),
        }
    })

@app.route('/api/admin/config', methods=['POST'])
@login_required
def api_admin_config_update():
    if session.get('role') != 'admin':
        return jsonify({"status": "error", "message": "Admin only", "code": 403}), 403
    data = request.json or {}
    # Update env vars in-memory (persists until restart)
    if data.get('db_host'): os.environ['DB_HOST'] = data['db_host']
    if data.get('db_name'): os.environ['DB_NAME'] = data['db_name']
    if data.get('db_user'): os.environ['DB_USER'] = data['db_user']
    if data.get('db_password'): os.environ['DB_PASSWORD'] = data['db_password']
    app.logger.info(f"Admin updated DB config: host={data.get('db_host')}, name={data.get('db_name')}")
    return jsonify({"status": "success", "message": "Configuration updated. Use reconnect to apply."})

@app.route('/api/admin/reconnect', methods=['POST'])
@login_required
def api_admin_reconnect():
    global DB_MODE, DB_REASON
    if session.get('role') != 'admin':
        return jsonify({"status": "error", "message": "Admin only", "code": 403}), 403
    try:
        mysql_uri = _try_mysql_uri()
        if not mysql_uri:
            return jsonify({"status": "error", "message": "MySQL credentials not configured", "code": 400}), 400
        import pymysql
        parts = mysql_uri.replace('mysql+pymysql://', '').split('@')
        user_pass = parts[0].split(':')
        host_db = parts[1].split('/')
        conn = pymysql.connect(
            host=host_db[0], user=user_pass[0], password=user_pass[1] if len(user_pass) > 1 else '',
            database=host_db[1].split('?')[0], connect_timeout=5
        )
        conn.close()
        DB_MODE = "reconnect_available"
        DB_REASON = ""
        app.logger.info("DB reconnect probe successful")
        return jsonify({"status": "success", "message": "Database connection verified. Restart needed to fully switch.", "mode": "reconnect_available"})
    except Exception as e:
        app.logger.error(f"DB reconnect failed: {e}")
        return jsonify({"status": "error", "message": f"Connection failed: {str(e)}", "code": 500}), 500

@app.route('/api/admin/logs', methods=['GET'])
@login_required
def api_admin_logs():
    if session.get('role') != 'admin':
        return jsonify({"status": "error", "message": "Admin only", "code": 403}), 403
    try:
        with open(LOG_FILE, 'r') as f:
            lines = f.readlines()[-100:]
        return jsonify({"status": "success", "data": [l.strip() for l in lines]})
    except Exception:
        return jsonify({"status": "success", "data": []})

@app.route('/api/admin/tables', methods=['GET'])
@login_required
def api_admin_tables():
    """List all tables and their data for admin table viewer."""
    if session.get('role') != 'admin':
        return jsonify({"status": "error", "message": "Admin only", "code": 403}), 403
    table_name = request.args.get('table', '')
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 25, type=int)
    search = request.args.get('search', '')

    if not table_name:
        # List all tables
        inspector = inspect(db.engine)
        tables = inspector.get_table_names()
        return jsonify({"status": "success", "data": tables})

    try:
        # Get columns
        inspector = inspect(db.engine)
        columns = [c['name'] for c in inspector.get_columns(table_name)]

        # Build query
        query = f"SELECT * FROM {table_name}"
        if search:
            # Search across text columns
            conditions = []
            for col in columns:
                conditions.append(f"CAST({col} AS CHAR) LIKE :search")
            if conditions:
                query += " WHERE " + " OR ".join(conditions)

        query += f" LIMIT {per_page} OFFSET {(page-1)*per_page}"

        if search:
            result = db.session.execute(text(query), {"search": f"%{search}%"})
        else:
            result = db.session.execute(text(query))

        rows = [dict(zip(columns, row)) for row in result.fetchall()]

        # Get total count
        count_q = f"SELECT COUNT(*) FROM {table_name}"
        total = db.session.execute(text(count_q)).scalar()

        return jsonify({
            "status": "success",
            "data": {
                "columns": columns,
                "rows": rows,
                "total": total,
                "page": page,
                "per_page": per_page,
                "pages": (total + per_page - 1) // per_page
            }
        })
    except Exception as e:
        return jsonify({"status": "error", "message": str(e), "code": 500}), 500

@app.route('/api/admin/tables/<table_name>/<int:record_id>', methods=['PUT'])
@login_required
def api_admin_table_update(table_name, record_id):
    if session.get('role') != 'admin':
        return jsonify({"status": "error", "message": "Admin only", "code": 403}), 403
    data = request.json or {}
    try:
        inspector = inspect(db.engine)
        columns = [c['name'] for c in inspector.get_columns(table_name)]
        pk = columns[0]  # Assume first column is PK
        sets = ", ".join([f"{k} = :{k}" for k in data.keys() if k in columns and k != pk])
        if not sets:
            return jsonify({"status": "error", "message": "No valid fields", "code": 400}), 400
        query = f"UPDATE {table_name} SET {sets} WHERE {pk} = :pk_val"
        params = {k: v for k, v in data.items() if k in columns and k != pk}
        params['pk_val'] = record_id
        db.session.execute(text(query), params)
        db.session.commit()
        audit('Record updated', table_name, record_id, f"Fields: {list(data.keys())}")
        return jsonify({"status": "success", "message": "Record updated"})
    except Exception as e:
        db.session.rollback()
        return jsonify({"status": "error", "message": str(e), "code": 500}), 500

@app.route('/api/admin/tables/<table_name>/<int:record_id>', methods=['DELETE'])
@login_required
def api_admin_table_delete(table_name, record_id):
    if session.get('role') != 'admin':
        return jsonify({"status": "error", "message": "Admin only", "code": 403}), 403
    try:
        inspector = inspect(db.engine)
        columns = [c['name'] for c in inspector.get_columns(table_name)]
        pk = columns[0]
        db.session.execute(text(f"DELETE FROM {table_name} WHERE {pk} = :pk_val"), {"pk_val": record_id})
        db.session.commit()
        audit('Record deleted', table_name, record_id)
        return jsonify({"status": "success", "message": "Record deleted"})
    except Exception as e:
        db.session.rollback()
        return jsonify({"status": "error", "message": str(e), "code": 500}), 500

@app.route('/api/admin/tables/<table_name>', methods=['POST'])
@login_required
def api_admin_table_insert(table_name):
    if session.get('role') != 'admin':
        return jsonify({"status": "error", "message": "Admin only", "code": 403}), 403
    data = request.json or {}
    try:
        inspector = inspect(db.engine)
        columns = [c['name'] for c in inspector.get_columns(table_name)]
        valid = {k: v for k, v in data.items() if k in columns}
        if not valid:
            return jsonify({"status": "error", "message": "No valid fields", "code": 400}), 400
        cols = ", ".join(valid.keys())
        vals = ", ".join([f":{k}" for k in valid.keys()])
        db.session.execute(text(f"INSERT INTO {table_name} ({cols}) VALUES ({vals})"), valid)
        db.session.commit()
        return jsonify({"status": "success", "message": "Record created"})
    except Exception as e:
        db.session.rollback()
        return jsonify({"status": "error", "message": str(e), "code": 500}), 500


# =============================================================================
# WSGI APPLICATION
# =============================================================================

application = app

if __name__ == '__main__':
    debug_mode = os.getenv('FLASK_DEBUG', '1') == '1'
    port = int(os.getenv('PORT', '5000'))
    print(f"[MediVault] Starting on http://0.0.0.0:{port} (debug={debug_mode}, db_mode={DB_MODE})")
    app.run(debug=debug_mode, host='0.0.0.0', port=port)
