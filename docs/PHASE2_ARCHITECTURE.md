# AROGYAVANI — Phase 2 Architecture & Roadmap

> **Status:** Planned — **NOT currently operational.**  
> All `/api/phase2/:module` endpoints intentionally return HTTP **`501 Not Implemented`** until implemented and verified with authoritative data sources.

This document defines the clean extension points prepared during Phase 1 (Team AG077 — VORTEX).

---

## 1. Basic Symptom Guidance (`/api/phase2/symptoms`)

* **Goal:** Safe, structured, non-diagnostic triage guidance (self-care vs PHC visit vs urgent care vs emergency `108`/`112`).
* **Planned components:**
  * Curated red-flag decision rules in `src/data/symptomGuidance.json` (English & Telugu) reviewed against WHO/MoHFW/NHS guidance.
  * Reuse `src/services/safety.service.js` for immediate emergency escalation.
  * Never output a disease diagnosis or prescription.

## 2. Government Medical Programmes & Vaccination (`/api/phase2/programmes`)

* **Goal:** Verified information on public health schemes and immunization schedules (India / Andhra Pradesh / Telangana).
* **Planned components:**
  * Source-verified dataset in `src/data/programmes.json` with official `.gov.in` links, eligibility summaries, and explicit `lastVerified` dates.
  * Never invent scheme benefits, eligibility, or enrolment status.

## 3. Medicine Information (`/api/phase2/medicines`)

* **Goal:** General, plain-language reference information (what a medicine class is commonly used for, general precautions, and reminders to ask a pharmacist/doctor).
* **Planned components:**
  * Authoritative public reference dataset (e.g., WHO Essential Medicines / MedlinePlus).
  * Strict ban on recommending prescriptions, substitutions, or dosage changes.

## 4. Patient History & Doctor-Visit Summaries (`/api/phase2/history`)

* **Goal:** Explicit opt-in personal visit summaries that users can review, print/export for a doctor, and permanently delete at any time.
* **Already prepared in Phase 1:**
  * `src/models/ConsentRecord.model.js` — stores only a **SHA-256 hash** of an opaque deletion token, explicit `consentGiven` flag, `purpose`, `consentAt`, and an empty `summaries` array.
  * `src/routes/privacy.routes.js` — `GET /api/privacy/policy`, `POST /api/privacy/consent` (requires `consent: true` + connected MongoDB), and `DELETE /api/privacy/data` (permanent erasure).
* **Next steps for Phase 2:**
  * Build opt-in UI with clear consent dialog, summary builder (never stores raw uploaded report binaries), and one-click delete verification.
