(function () {
  'use strict';

  /* ------------------------------------------------------------------
     Constants & Bengaluru Domain Reference Data
  ------------------------------------------------------------------ */
  const STORAGE_KEY = 'lifelink_blr_db_v1';
  const DEVICE_PROFILES_KEY = 'lifelink_device_saved_profiles';
  const SESSION_KEY = 'lifelink_active_session_v1';
  const TODAY_ISO = new Date().toISOString().slice(0, 10);

  const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

  const COMPATIBILITY_MAP = {
    'O-':  ['O-'],
    'O+':  ['O+', 'O-'],
    'A-':  ['A-', 'O-'],
    'A+':  ['A+', 'A-', 'O+', 'O-'],
    'B-':  ['B-', 'O-'],
    'B+':  ['B+', 'B-', 'O+', 'O-'],
    'AB-': ['AB-', 'A-', 'B-', 'O-'],
    'AB+': ['AB+', 'AB-', 'A+', 'A-', 'B+', 'B-', 'O+', 'O-']
  };

  // Pseudo-login options: strictly Patient / Patient's family, LifeLink Employee, or Donor
  const ROLE_OPTIONS = [
    { id: 'patient',  label: "a) Patient / Patient's family", short: "Patient / Family" },
    { id: 'employee', label: 'b) LifeLink Employee',          short: 'LifeLink Employee' },
    { id: 'donor',    label: 'c) Donor',                      short: 'Donor' }
  ];

  // Exact same "What brings you..." options as PulseLink
  const PURPOSE_OPTIONS = [
    { id: 'requesting',    label: 'a) Requesting',    short: 'Requesting' },
    { id: 'responding',    label: 'b) Responding',    short: 'Responding' },
    { id: 'inquiry',       label: 'c) Inquiry',       short: 'Inquiry' },
    { id: 'regular_audit', label: 'd) Regular Audit', short: 'Regular Audit' },
    { id: 'others',        label: 'e) Others',        short: 'Others' }
  ];

  const LOCALITIES = [
    { name: 'Indiranagar',       zone: 'East',    pincode: '560038' },
    { name: 'Koramangala',       zone: 'South',   pincode: '560034' },
    { name: 'Jayanagar',         zone: 'South',   pincode: '560041' },
    { name: 'HSR Layout',        zone: 'South',   pincode: '560102' },
    { name: 'Whitefield',        zone: 'East',    pincode: '560066' },
    { name: 'Marathahalli',      zone: 'East',    pincode: '560037' },
    { name: 'Malleswaram',       zone: 'West',    pincode: '560003' },
    { name: 'Rajajinagar',       zone: 'West',    pincode: '560010' },
    { name: 'JP Nagar',          zone: 'South',   pincode: '560078' },
    { name: 'BTM Layout',        zone: 'South',   pincode: '560076' },
    { name: 'Banashankari',      zone: 'South',   pincode: '560085' },
    { name: 'Basavanagudi',      zone: 'Central', pincode: '560004' },
    { name: 'MG Road / Central', zone: 'Central', pincode: '560001' },
    { name: 'Hebbal',            zone: 'North',   pincode: '560024' },
    { name: 'Yelahanka',         zone: 'North',   pincode: '560064' },
    { name: 'Devanahalli',       zone: 'North',   pincode: '562110' },
    { name: 'Electronic City',   zone: 'Outer',   pincode: '560100' },
    { name: 'Hosur Road',        zone: 'Outer',   pincode: '560068' },
    { name: 'Kengeri',           zone: 'West',    pincode: '560060' },
    { name: 'Sarjapur Road',     zone: 'East',    pincode: '560035' },
    { name: 'Bellandur',         zone: 'East',    pincode: '560103' },
    { name: 'RT Nagar',          zone: 'North',   pincode: '560032' }
  ];

  const HOSPITALS = [
    { name: 'Manipal Hospital, Old Airport Road', locality: 'Indiranagar', pincode: '560017' },
    { name: "St. John's Medical College Hospital", locality: 'Koramangala', pincode: '560034' },
    { name: 'Narayana Health City', locality: 'Electronic City', pincode: '560099' },
    { name: 'Fortis Hospital, Bannerghatta Road', locality: 'JP Nagar', pincode: '560076' },
    { name: 'Manipal Hospital, Hebbal', locality: 'Hebbal', pincode: '560092' },
    { name: 'Victoria Hospital (BMCRI)', locality: 'Basavanagudi', pincode: '560002' },
    { name: 'Apollo Hospital, Bannerghatta Road', locality: 'BTM Layout', pincode: '560076' },
    { name: 'MS Ramaiah Memorial Hospital', locality: 'Malleswaram', pincode: '560054' },
    { name: 'Aster CMI Hospital', locality: 'Hebbal', pincode: '560092' },
    { name: 'Sakra World Hospital', locality: 'Bellandur', pincode: '560103' },
    { name: 'Bowring & Lady Curzon Hospital', locality: 'MG Road / Central', pincode: '560001' }
  ];

  const COMMON_CONDITIONS = [
    'None',
    'Mild Hypertension (controlled)',
    'Type 2 Diabetes (oral)',
    'Type 2 Diabetes (insulin)',
    'Asthma (mild)',
    'Thyroid (managed)',
    'Iron Deficiency / Anemia',
    'Recent Dengue / Malaria',
    'Hepatitis B / C',
    'Heart Disease',
    'Tuberculosis (active)'
  ];

  const DEFERRAL_KEYWORDS = [
    { word: 'hepatitis', reason: 'History of Hepatitis — permanent deferral' },
    { word: 'hiv', reason: 'HIV positive — permanent deferral' },
    { word: 'cancer', reason: 'Malignancy / cancer history — medical review required' },
    { word: 'heart disease', reason: 'Cardiac condition — deferred for donor safety' },
    { word: 'insulin', reason: 'Insulin-dependent diabetes — deferred per NBTC norms' },
    { word: 'tuberculosis', reason: 'Active/recent tuberculosis — temporary deferral' },
    { word: 'dengue', reason: 'Recent Dengue — 6-month temporary deferral post recovery' },
    { word: 'malaria', reason: 'Recent Malaria — 3-month temporary deferral post recovery' },
    { word: 'anemia', reason: 'Low Hb / Anemia — temporary deferral until Hb ≥ 12.5 g/dL' },
    { word: 'iron deficiency', reason: 'Iron deficiency — temporary deferral until resolved' }
  ];

  /* ------------------------------------------------------------------
     Inline SVG Brand & Icon Helpers
  ------------------------------------------------------------------ */
  function dropLogoSvg(sizeClass = 'w-5 h-5') {
    return `<svg class="${sizeClass}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2.2C12 2.2 5 9.6 5 14.5C5 18.366 8.134 21.5 12 21.5C15.866 21.5 19 18.366 19 14.5C19 9.6 12 2.2 12 2.2ZM13.5 16.75H10.5V15.25H13.5V16.75ZM12.75 14.25V15.75H11.25V14.25H9.75V12.75H11.25V11.25H12.75V12.75H14.25V14.25H12.75Z"/>
    </svg>`;
  }

  function iconSvg(name, cls = 'w-4 h-4') {
    const paths = {
      user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
      phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
      mail: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
      building: '<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4M10 10h4M10 14h4M10 18h4"/>',
      pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
      shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
      checkCircle: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
      clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
      fileCheck: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="m9 15 2 2 4-4"/>',
      arrowRight: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
      bookmark: '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>',
      trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
      edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
      alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>'
    };
    return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || ''}</svg>`;
  }

  /* ------------------------------------------------------------------
     Seed Data (Authentic Indian & Bengaluru Records)
  ------------------------------------------------------------------ */
  function addDays(isoDate, days) {
    const d = new Date(isoDate + 'T00:00:00');
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  }

  function createSeedData() {
    const d = (offset) => addDays(TODAY_ISO, offset);
    const ts = (offset) => addDays(TODAY_ISO, offset) + 'T09:30:00Z';

    return {
      _seq: { donors: 19, blood_requests: 7, donation_logs: 13, blood_banks: 6, audit_log: 5 },
      donors: [
        { donor_id: 1, full_name: 'Karthik Rao', age: 29, gender: 'Male', blood_group: 'O+', weight_kg: 72, phone: '+91 98450 21432', email: 'karthik.rao@example.in', address_line: '42, 12th Main, HAL 2nd Stage', locality: 'Indiranagar', city: 'Bengaluru', pincode: '560038', medical_conditions: 'None', medications: 'None', is_verified: true, emergency_available: true, last_donated_date: d(-142), total_donations: 6, status: 'active', notes: 'Prefers evening or weekend calls near Indiranagar Metro.', created_at: ts(-400), updated_at: ts(-142) },
        { donor_id: 2, full_name: 'Ananya Nair', age: 26, gender: 'Female', blood_group: 'A+', weight_kg: 56, phone: '+91 99001 44521', email: 'ananya.nair@example.in', address_line: '18, 4th Block, 80 Feet Road', locality: 'Koramangala', city: 'Bengaluru', pincode: '560034', medical_conditions: 'None', medications: 'None', is_verified: true, emergency_available: true, last_donated_date: d(-165), total_donations: 4, status: 'active', notes: 'Works near Sony World Signal; quick availability.', created_at: ts(-360), updated_at: ts(-165) },
        { donor_id: 3, full_name: 'Mohammed Irfan', age: 34, gender: 'Male', blood_group: 'O-', weight_kg: 76, phone: '+91 97402 88310', email: 'm.irfan@example.in', address_line: '215, 27th Cross, 3rd Block', locality: 'Jayanagar', city: 'Bengaluru', pincode: '560041', medical_conditions: 'None', medications: 'None', is_verified: true, emergency_available: true, last_donated_date: d(-118), total_donations: 9, status: 'active', notes: 'Universal donor — verified platelet & whole blood donor.', created_at: ts(-720), updated_at: ts(-118) },
        { donor_id: 4, full_name: 'Priya Deshmukh', age: 31, gender: 'Female', blood_group: 'B+', weight_kg: 58, phone: '+91 98861 77204', email: 'priya.d@example.in', address_line: 'Tower B-404, Prestige Shantiniketan', locality: 'Whitefield', city: 'Bengaluru', pincode: '560066', medical_conditions: 'Thyroid (managed)', medications: 'Thyronorm 50mcg', is_verified: true, emergency_available: true, last_donated_date: d(-48), total_donations: 5, status: 'active', notes: 'On cooldown from last camp at ITPL.', created_at: ts(-510), updated_at: ts(-48) },
        { donor_id: 5, full_name: 'Rohan Kulkarni', age: 24, gender: 'Male', blood_group: 'B-', weight_kg: 68, phone: '+91 96114 30982', email: 'rohan.k@example.in', address_line: '73, Sector 2, 19th Main', locality: 'HSR Layout', city: 'Bengaluru', pincode: '560102', medical_conditions: 'None', medications: 'None', is_verified: true, emergency_available: true, last_donated_date: d(-130), total_donations: 3, status: 'active', notes: 'Available for SDP platelets too.', created_at: ts(-310), updated_at: ts(-130) },
        { donor_id: 6, full_name: 'Divya Hegde', age: 28, gender: 'Female', blood_group: 'AB+', weight_kg: 54, phone: '+91 98443 56129', email: 'divya.hegde@example.in', address_line: '11, 8th Cross, Sampige Road', locality: 'Malleswaram', city: 'Bengaluru', pincode: '560003', medical_conditions: 'None', medications: 'None', is_verified: true, emergency_available: false, last_donated_date: d(-210), total_donations: 3, status: 'active', notes: 'Prefers scheduled morning donations.', created_at: ts(-420), updated_at: ts(-210) },
        { donor_id: 7, full_name: 'Arjun Gowda', age: 36, gender: 'Male', blood_group: 'A-', weight_kg: 80, phone: '+91 99805 63218', email: 'arjun.gowda@example.in', address_line: '94, 5th Phase, 24th Main', locality: 'JP Nagar', city: 'Bengaluru', pincode: '560078', medical_conditions: 'Mild Hypertension (controlled)', medications: 'Amlodipine 5mg', is_verified: true, emergency_available: true, last_donated_date: d(-155), total_donations: 7, status: 'active', notes: 'Cleared by physician; BP consistently 124/80.', created_at: ts(-650), updated_at: ts(-155) },
        { donor_id: 8, full_name: 'Sneha Iyer', age: 22, gender: 'Female', blood_group: 'O+', weight_kg: 51, phone: '+91 97390 12487', email: 'sneha.iyer@example.in', address_line: '302, Greenview Apts, Doddaballapur Rd', locality: 'Yelahanka', city: 'Bengaluru', pincode: '560064', medical_conditions: 'Iron Deficiency / Anemia', medications: 'Ferrous Sulfate', is_verified: false, emergency_available: false, last_donated_date: d(-240), total_donations: 1, status: 'deferred', notes: 'Temporary deferral until Hb retest > 12.5 g/dL.', created_at: ts(-290), updated_at: ts(-30) },
        { donor_id: 9, full_name: 'Vikram Shetty', age: 41, gender: 'Male', blood_group: 'AB-', weight_kg: 79, phone: '+91 98455 90123', email: 'vikram.shetty@example.in', address_line: '14, Phase 1, Neeladri Nagar', locality: 'Electronic City', city: 'Bengaluru', pincode: '560100', medical_conditions: 'None', medications: 'None', is_verified: true, emergency_available: true, last_donated_date: d(-190), total_donations: 11, status: 'active', notes: 'Rare AB- donor; willing to travel to Narayana Health.', created_at: ts(-900), updated_at: ts(-190) },
        { donor_id: 10, full_name: 'Kavitha Reddy', age: 33, gender: 'Female', blood_group: 'B+', weight_kg: 62, phone: '+91 99452 38764', email: 'kavitha.r@example.in', address_line: '60, Near Manyata Tech Park Gate 2', locality: 'Hebbal', city: 'Bengaluru', pincode: '560024', medical_conditions: 'None', medications: 'None', is_verified: true, emergency_available: true, last_donated_date: d(-135), total_donations: 4, status: 'active', notes: 'Weekday availability near Hebbal & Nagavara.', created_at: ts(-480), updated_at: ts(-135) },
        { donor_id: 11, full_name: 'Siddharth Menon', age: 27, gender: 'Male', blood_group: 'A+', weight_kg: 70, phone: '+91 98802 45611', email: 'sid.menon@example.in', address_line: '27, 2nd Stage, Near BDA Complex', locality: 'Banashankari', city: 'Bengaluru', pincode: '560085', medical_conditions: 'Asthma (mild)', medications: 'Salbutamol inhaler PRN', is_verified: true, emergency_available: true, last_donated_date: d(-32), total_donations: 5, status: 'active', notes: 'Recent donation at Victoria Hospital blood camp.', created_at: ts(-530), updated_at: ts(-32) },
        { donor_id: 12, full_name: 'Meera Subramanian', age: 38, gender: 'Female', blood_group: 'O+', weight_kg: 60, phone: '+91 98451 67890', email: 'meera.sub@example.in', address_line: '88, 3rd Block, Dr. Rajkumar Rd', locality: 'Rajajinagar', city: 'Bengaluru', pincode: '560010', medical_conditions: 'None', medications: 'None', is_verified: true, emergency_available: true, last_donated_date: null, total_donations: 0, status: 'active', notes: 'First-time registered donor, eager to help.', created_at: ts(-18), updated_at: ts(-18) },
        { donor_id: 13, full_name: 'Suresh Naidu', age: 52, gender: 'Male', blood_group: 'B+', weight_kg: 78, phone: '+91 94480 22195', email: 'suresh.naidu@example.in', address_line: '5, 16th Main, 2nd Stage', locality: 'BTM Layout', city: 'Bengaluru', pincode: '560076', medical_conditions: 'Type 2 Diabetes (insulin)', medications: 'Insulin Glargine', is_verified: true, emergency_available: false, last_donated_date: d(-410), total_donations: 12, status: 'deferred', notes: 'Deferred from donating since starting insulin therapy.', created_at: ts(-1100), updated_at: ts(-220) },
        { donor_id: 14, full_name: 'Ayesha Khan', age: 25, gender: 'Female', blood_group: 'A+', weight_kg: 55, phone: '+91 96203 71945', email: 'ayesha.khan@example.in', address_line: '109, Spice Garden Layout', locality: 'Marathahalli', city: 'Bengaluru', pincode: '560037', medical_conditions: 'None', medications: 'None', is_verified: true, emergency_available: true, last_donated_date: d(-150), total_donations: 2, status: 'active', notes: 'Covers Marathahalli, Bellandur & Brookefield.', created_at: ts(-240), updated_at: ts(-150) },
        { donor_id: 15, full_name: 'Pranav Joshi', age: 30, gender: 'Male', blood_group: 'B+', weight_kg: 74, phone: '+91 98459 11208', email: 'pranav.joshi@example.in', address_line: '31, Gandhi Bazaar Main Rd', locality: 'Basavanagudi', city: 'Bengaluru', pincode: '560004', medical_conditions: 'None', medications: 'None', is_verified: true, emergency_available: true, last_donated_date: d(-101), total_donations: 6, status: 'active', notes: 'Active Rashtrotthana volunteer donor.', created_at: ts(-610), updated_at: ts(-101) },
        { donor_id: 16, full_name: 'Deepa Bhat', age: 35, gender: 'Female', blood_group: 'B-', weight_kg: 59, phone: '+91 99018 54320', email: 'deepa.bhat@example.in', address_line: '19, Near Southend Bypass', locality: 'Devanahalli', city: 'Bengaluru', pincode: '562110', medical_conditions: 'Recent Dengue / Malaria', medications: 'Recovery multivitamins', is_verified: true, emergency_available: false, last_donated_date: d(-260), total_donations: 3, status: 'deferred', notes: 'Recovered from dengue ~2 months ago; temporary hold.', created_at: ts(-380), updated_at: ts(-60) },
        { donor_id: 17, full_name: 'Nikhil Patil', age: 23, gender: 'Male', blood_group: 'O+', weight_kg: 69, phone: '+91 97415 80932', email: 'nikhil.patil@example.in', address_line: '412, Kudlu Gate, Hosur Main Rd', locality: 'Hosur Road', city: 'Bengaluru', pincode: '560068', medical_conditions: 'None', medications: 'None', is_verified: false, emergency_available: true, last_donated_date: null, total_donations: 0, status: 'active', notes: 'Student volunteer; registered during college drive.', created_at: ts(-9), updated_at: ts(-9) },
        { donor_id: 18, full_name: 'Rajeshwari Murthy', age: 44, gender: 'Female', blood_group: 'AB+', weight_kg: 63, phone: '+91 98440 33287', email: 'rajeshwari.m@example.in', address_line: '78, Satellite Town, Ring Rd', locality: 'Kengeri', city: 'Bengaluru', pincode: '560060', medical_conditions: 'None', medications: 'None', is_verified: true, emergency_available: true, last_donated_date: d(-148), total_donations: 8, status: 'active', notes: 'Available for hospitals along Mysore Road.', created_at: ts(-760), updated_at: ts(-148) }
      ],
      blood_requests: [
        { request_id: 1, patient_name: 'Ramesh Krishnamurthy', blood_group: 'O-', units_needed: 2, units_fulfilled: 0, urgency: 'critical', hospital_name: 'Manipal Hospital, Old Airport Road', locality: 'Indiranagar', pincode: '560017', contact_person: 'Harish K.', contact_phone: '+91 98450 99102', required_by_date: d(0), reason: 'Emergency cardiac bypass surgery', status: 'open', created_at: ts(-1) },
        { request_id: 2, patient_name: 'Lakshmi Venkatesh', blood_group: 'B-', units_needed: 2, units_fulfilled: 1, urgency: 'critical', hospital_name: "St. John's Medical College Hospital", locality: 'Koramangala', pincode: '560034', contact_person: 'Deepak V.', contact_phone: '+91 99002 61458', required_by_date: d(1), reason: 'Post-partum hemorrhage management', status: 'matched', created_at: ts(-2) },
        { request_id: 3, patient_name: 'Aarav Sharma', blood_group: 'A+', units_needed: 3, units_fulfilled: 0, urgency: 'urgent', hospital_name: 'Narayana Health City', locality: 'Electronic City', pincode: '560099', contact_person: 'Neha Sharma', contact_phone: '+91 97411 22984', required_by_date: d(2), reason: 'Platelet support (Dengue shock)', status: 'open', created_at: ts(-1) },
        { request_id: 4, patient_name: 'Venkatachalam S.', blood_group: 'AB-', units_needed: 1, units_fulfilled: 0, urgency: 'urgent', hospital_name: 'Fortis Hospital, Bannerghatta Road', locality: 'JP Nagar', pincode: '560076', contact_person: 'Sudha S.', contact_phone: '+91 98863 40529', required_by_date: d(3), reason: 'Scheduled orthopedic revision', status: 'open', created_at: ts(-2) },
        { request_id: 5, patient_name: 'Farhan Siddiqui', blood_group: 'O+', units_needed: 2, units_fulfilled: 0, urgency: 'routine', hospital_name: 'Manipal Hospital, Hebbal', locality: 'Hebbal', pincode: '560092', contact_person: 'Imran S.', contact_phone: '+91 96118 75412', required_by_date: d(5), reason: 'Chronic anemia transfusion', status: 'open', created_at: ts(-3) },
        { request_id: 6, patient_name: 'Shanthi Bai', blood_group: 'A-', units_needed: 1, units_fulfilled: 1, urgency: 'routine', hospital_name: 'Victoria Hospital (BMCRI)', locality: 'Basavanagudi', pincode: '560002', contact_person: 'Mahesh B.', contact_phone: '+91 94491 83207', required_by_date: d(-2), reason: 'Surgical blood backup (Completed)', status: 'fulfilled', created_at: ts(-6) }
      ],
      donation_logs: [
        { log_id: 1, donor_id: 1, request_id: null, donation_date: d(-142), units_ml: 450, blood_bank_name: 'Manipal Hospital Blood Bank', component: 'Whole Blood', notes: 'Voluntary drive — Indiranagar' },
        { log_id: 2, donor_id: 2, request_id: null, donation_date: d(-165), units_ml: 350, blood_bank_name: 'TTK Blood Bank (BMST)', component: 'Whole Blood', notes: 'Routine donation' },
        { log_id: 3, donor_id: 3, request_id: null, donation_date: d(-118), units_ml: 450, blood_bank_name: 'Rashtrotthana Blood Centre', component: 'Whole Blood', notes: 'Emergency standby call' },
        { log_id: 4, donor_id: 4, request_id: null, donation_date: d(-48), units_ml: 350, blood_bank_name: 'Sakra World Hospital Blood Bank', component: 'Whole Blood', notes: 'ITPL Corporate Blood Camp' },
        { log_id: 5, donor_id: 5, request_id: null, donation_date: d(-130), units_ml: 450, blood_bank_name: 'Lions Blood Bank, Sanjaynagar', component: 'Platelets (SDP)', notes: 'Single Donor Platelets' },
        { log_id: 6, donor_id: 7, request_id: 6, donation_date: d(-155), units_ml: 450, blood_bank_name: 'Red Cross Karnataka Blood Bank', component: 'Whole Blood', notes: 'Cross-matched A- unit' },
        { log_id: 7, donor_id: 9, request_id: null, donation_date: d(-190), units_ml: 450, blood_bank_name: 'Narayana Health Blood Bank', component: 'PRBC', notes: 'Rare AB- reserve' },
        { log_id: 8, donor_id: 10, request_id: null, donation_date: d(-135), units_ml: 350, blood_bank_name: 'Manipal Hospital Blood Bank', component: 'Whole Blood', notes: 'Manyata camp' },
        { log_id: 9, donor_id: 11, request_id: null, donation_date: d(-32), units_ml: 450, blood_bank_name: 'Victoria Hospital Blood Bank', component: 'Whole Blood', notes: 'Walk-in donation' },
        { log_id: 10, donor_id: 14, request_id: null, donation_date: d(-150), units_ml: 350, blood_bank_name: 'Sakra World Hospital Blood Bank', component: 'Whole Blood', notes: 'Community drive' },
        { log_id: 11, donor_id: 15, request_id: null, donation_date: d(-101), units_ml: 450, blood_bank_name: 'Rashtrotthana Blood Centre', component: 'Whole Blood', notes: 'Annual pledge' },
        { log_id: 12, donor_id: 18, request_id: null, donation_date: d(-148), units_ml: 350, blood_bank_name: 'Red Cross Karnataka Blood Bank', component: 'Plasma', notes: 'Kengeri community camp' }
      ],
      blood_banks: [
        { bank_id: 1, name: 'Rashtrotthana Blood Centre', locality: 'Basavanagudi', pincode: '560019', phone: '080-26612730', hours: '24 Hours', component_support: 'Whole Blood, PRBC, Platelets, FFP' },
        { bank_id: 2, name: 'TTK Blood Bank (BMST)', locality: 'Indiranagar', pincode: '560075', phone: '080-25287903', hours: '24 Hours', component_support: 'Whole Blood, PRBC, SDP, Cryo' },
        { bank_id: 3, name: 'Red Cross Karnataka Blood Bank', locality: 'MG Road / Central', pincode: '560001', phone: '080-22268435', hours: '8:00 AM – 8:00 PM', component_support: 'Whole Blood, PRBC, Platelets' },
        { bank_id: 4, name: 'Lions Blood Bank, Sanjaynagar', locality: 'Hebbal', pincode: '560094', phone: '080-23415450', hours: '24 Hours', component_support: 'Whole Blood, PRBC, FFP, SDP' },
        { bank_id: 5, name: 'Narayana Health Blood Bank', locality: 'Electronic City', pincode: '560099', phone: '080-71222222', hours: '24 Hours', component_support: 'Whole Blood, PRBC, Platelets, Plasma' }
      ],
      audit_log: [
        { audit_id: 1, timestamp: ts(-3), action: 'INSERT', table_name: 'donors', record_id: 18, summary: 'Seeded 18 verified & active Bengaluru donor profiles' },
        { audit_id: 2, timestamp: ts(-2), action: 'INSERT', table_name: 'blood_requests', record_id: 6, summary: 'Loaded 6 hospital blood requests across Bengaluru' },
        { audit_id: 3, timestamp: ts(-2), action: 'INSERT', table_name: 'donation_logs', record_id: 12, summary: 'Imported 12 historical donation transactions' },
        { audit_id: 4, timestamp: ts(-1), action: 'INSERT', table_name: 'blood_banks', record_id: 5, summary: 'Connected 5 Bengaluru blood centres & hospitals' }
      ]
    };
  }

  /* ------------------------------------------------------------------
     Relational In-Browser DB + Pseudo-Login Session & Device Presets
  ------------------------------------------------------------------ */
  let db = loadDB();

  function loadDB() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seed = createSeedData();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
        return seed;
      }
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.donors) || !Array.isArray(parsed.blood_requests)) {
        throw new Error('Invalid DB structure');
      }
      parsed.donation_logs = Array.isArray(parsed.donation_logs) ? parsed.donation_logs : [];
      parsed.blood_banks = Array.isArray(parsed.blood_banks) ? parsed.blood_banks : [];
      parsed.audit_log = Array.isArray(parsed.audit_log) ? parsed.audit_log : [];
      parsed._seq = parsed._seq || {
        donors: Math.max(0, ...parsed.donors.map(r => r.donor_id || 0)) + 1,
        blood_requests: Math.max(0, ...parsed.blood_requests.map(r => r.request_id || 0)) + 1,
        donation_logs: Math.max(0, ...parsed.donation_logs.map(r => r.log_id || 0)) + 1,
        blood_banks: Math.max(0, ...parsed.blood_banks.map(r => r.bank_id || 0)) + 1,
        audit_log: Math.max(0, ...parsed.audit_log.map(r => r.audit_id || 0)) + 1
      };
      return parsed;
    } catch (_) {
      const seed = createSeedData();
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(seed)); } catch (_) {}
      return seed;
    }
  }

  function saveDB() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch (_) {
      showToast('Storage quota reached — export JSON backup', 'warn');
    }
  }

  function loadDevicePresets() {
    try {
      const raw = localStorage.getItem(DEVICE_PROFILES_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function saveDevicePreset(profile) {
    try {
      let list = loadDevicePresets();
      list = list.filter(p => !(p.email === profile.email && p.fullName === profile.fullName));
      list.unshift(profile);
      if (list.length > 3) list = list.slice(0, 3);
      localStorage.setItem(DEVICE_PROFILES_KEY, JSON.stringify(list));
    } catch (_) {}
  }

  function deleteDevicePreset(index) {
    try {
      const list = loadDevicePresets().filter((_, i) => i !== index);
      localStorage.setItem(DEVICE_PROFILES_KEY, JSON.stringify(list));
    } catch (_) {}
  }

  function loadActiveSession() {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.userCategory && parsed.fullName) return parsed;
      return null;
    } catch (_) {
      return null;
    }
  }

  function saveActiveSession(profile) {
    try {
      if (profile) sessionStorage.setItem(SESSION_KEY, JSON.stringify(profile));
      else sessionStorage.removeItem(SESSION_KEY);
    } catch (_) {}
  }

  function logAudit(action, table_name, record_id, summary) {
    db.audit_log.unshift({
      audit_id: db._seq.audit_log++,
      timestamp: new Date().toISOString(),
      action,
      table_name,
      record_id,
      summary
    });
    if (db.audit_log.length > 200) db.audit_log.length = 200;
  }

  function nextId(table) {
    const id = db._seq[table] || 1;
    db._seq[table] = id + 1;
    return id;
  }

  /* ------------------------------------------------------------------
     Business Logic: Eligibility, Compatibility, Proximity, Helpers
  ------------------------------------------------------------------ */
  function esc(val) {
    return String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function daysBetween(isoA, isoB) {
    const a = new Date(isoA + 'T00:00:00').getTime();
    const b = new Date(isoB + 'T00:00:00').getTime();
    return Math.round((b - a) / 86400000);
  }

  function formatDate(iso) {
    if (!iso) return 'Never';
    const d = new Date(iso + 'T00:00:00');
    if (isNaN(d)) return iso;
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function formatDateTime(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (isNaN(d)) return iso;
    return d.toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  }

  function getZone(localityName) {
    const found = LOCALITIES.find(l => l.name.toLowerCase() === String(localityName || '').toLowerCase());
    return found ? found.zone : 'Other';
  }

  function getRoleLabel(roleId) {
    return (ROLE_OPTIONS.find(r => r.id === roleId) || {}).short || 'Visitor';
  }

  function getPurposeLabel(purposeId) {
    return (PURPOSE_OPTIONS.find(p => p.id === purposeId) || {}).short || 'General';
  }

  function getAssignedInterfaceInfo(roleId) {
    if (roleId === 'patient') {
      return {
        defaultView: 'request',
        title: "Patient / Family Support Console (Request Portal)",
        allowed: [
          'Post Hospital Blood Requests & Copy Appeals',
          'Live Compatible Donor Matcher (ABO/Rh + Locality)',
          'ABO/Rh Compatibility Chart & Partner Blood Centres'
        ],
        restricted: [
          'Admin Console & Full Database Manager (LifeLink Employee Only)'
        ]
      };
    }
    if (roleId === 'donor') {
      return {
        defaultView: 'donor',
        title: 'Volunteer Donor Console (Donor Portal)',
        allowed: [
          'New Donor Registration & Live NBTC Eligibility Check',
          'Profile Lookup, Digital Donor Card & Donation Logging',
          'View Active Hospital Requests & Respond to Appeals'
        ],
        restricted: [
          'Admin Console & Full Database Manager (LifeLink Employee Only)'
        ]
      };
    }
    return {
      defaultView: 'admin',
      title: 'LifeLink Core Operations & Admin Console',
      allowed: [
        'Full Platform Access (Donor Portal, Request Blood & Admin Console)',
        'Complete CRUD on Donors, Requests, Donation Logs & Blood Banks',
        'Relational ER Schema, Saved Queries & Transaction Audit Log',
        'SQL Dump, CSV & JSON Backup / Restore Tools'
      ],
      restricted: []
    };
  }

  function getGateSubmitLabel(roleId) {
    if (roleId === 'donor') return 'Continue to Donor Portal';
    if (roleId === 'patient') return 'Continue to Request Portal';
    if (roleId === 'employee') return 'Submit Details & Enter Waiting Area';
    return 'Submit Details & Continue';
  }

  function computeEligibility(donor) {
    const reasons = [];
    const age = Number(donor.age);
    const weight = Number(donor.weight_kg);
    const conds = String(donor.medical_conditions || '').toLowerCase();
    const cooldownDays = donor.gender === 'Female' ? 120 : 90;

    if (donor.status === 'inactive') {
      return { eligible: false, code: 'inactive', label: 'Inactive', badgeClass: 'll-neutral-soft', reasons: ['Donor paused / inactive'], nextDate: null, daysLeft: null };
    }
    if (donor.status === 'deferred') {
      reasons.push('Manually marked medically deferred');
    }
    if (!age || age < 18 || age > 65) {
      reasons.push(`Age ${age || '—'} outside 18–65 yrs range`);
    }
    if (!weight || weight < 45) {
      reasons.push(`Weight ${weight || '—'} kg below 45 kg minimum`);
    }

    let medicalDeferral = false;
    if (conds && conds !== 'none') {
      for (const rule of DEFERRAL_KEYWORDS) {
        if (conds.includes(rule.word)) {
          reasons.push(rule.reason);
          medicalDeferral = true;
        }
      }
    }

    if (donor.status === 'deferred' || medicalDeferral || reasons.length > 0) {
      return {
        eligible: false,
        code: 'deferred',
        label: 'Deferred',
        badgeClass: 'll-pink-soft',
        reasons: reasons.length ? reasons : ['Medical screening hold'],
        nextDate: null,
        daysLeft: null
      };
    }

    if (donor.last_donated_date) {
      const elapsed = daysBetween(donor.last_donated_date, TODAY_ISO);
      if (elapsed < cooldownDays) {
        const left = cooldownDays - elapsed;
        const nextDate = addDays(donor.last_donated_date, cooldownDays);
        return {
          eligible: false,
          code: 'cooldown',
          label: `Cooldown · ${left}d`,
          badgeClass: 'll-warn-soft',
          reasons: [`${cooldownDays}-day gap (${donor.gender === 'Female' ? 'Female' : 'Male'} standard). Eligible on ${formatDate(nextDate)}`],
          nextDate,
          daysLeft: left
        };
      }
    }

    return {
      eligible: true,
      code: 'eligible',
      label: 'Eligible Now',
      badgeClass: 'll-eligible-soft',
      reasons: ['Meets age, weight, medical & cooldown criteria'],
      nextDate: TODAY_ISO,
      daysLeft: 0
    };
  }

  function getCompatibilityStats(neededGroup) {
    return COMPATIBILITY_MAP[neededGroup] || [];
  }

  function scoreDonorMatch(donor, targetGroup, targetLocality, targetPincode) {
    const compat = getCompatibilityStats(targetGroup);
    const exact = donor.blood_group === targetGroup;
    const compatible = compat.includes(donor.blood_group);
    if (!compatible) return null;

    const elig = computeEligibility(donor);
    const donorZone = getZone(donor.locality);
    const reqZone = getZone(targetLocality);

    let proximity = 0;
    let proximityLabel = 'Citywide';
    if (targetPincode && donor.pincode === targetPincode) {
      proximity = 30;
      proximityLabel = 'Same Pincode';
    } else if (targetLocality && donor.locality.toLowerCase() === targetLocality.toLowerCase()) {
      proximity = 26;
      proximityLabel = 'Same Locality';
    } else if (donorZone !== 'Other' && donorZone === reqZone) {
      proximity = 15;
      proximityLabel = `Same Zone (${donorZone})`;
    }

    let score = 0;
    if (elig.eligible) score += 100;
    else if (elig.code === 'cooldown') score += 20;
    if (exact) score += 40;
    score += proximity;
    if (donor.is_verified) score += 10;
    if (donor.emergency_available) score += 8;

    return { donor, elig, exact, proximityLabel, score };
  }

  function computeInventory() {
    const counts = {};
    BLOOD_GROUPS.forEach(g => {
      counts[g] = { total: 0, eligible: 0, cooldown: 0, deferred: 0, inactive: 0 };
    });
    db.donors.forEach(d => {
      if (!counts[d.blood_group]) return;
      counts[d.blood_group].total++;
      const e = computeEligibility(d);
      counts[d.blood_group][e.code]++;
    });
    return counts;
  }

  function getOpenRequestCount() {
    return db.blood_requests.filter(r => r.status === 'open' || r.status === 'matched').length;
  }

  function bloodGroupBadge(bg) {
    const isRare = bg.endsWith('-');
    return `<span class="inline-flex items-center justify-center gap-1 min-w-[2.6rem] px-2 py-0.5 rounded font-mono font-semibold text-xs tabular border ${isRare ? 'll-pink-soft' : 'll-neutral-soft text-[var(--foreground)]'}">${isRare ? '<span class="w-1.5 h-1.5 rounded-full ll-bg-brand"></span>' : ''}${esc(bg)}</span>`;
  }

  function urgencyBadge(u) {
    if (u === 'critical') return `<span class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ll-pink-soft">Critical</span>`;
    if (u === 'urgent') return `<span class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ll-warn-soft">Urgent</span>`;
    return `<span class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ll-neutral-soft">Routine</span>`;
  }

  function statusBadge(s) {
    const map = {
      open: 'll-info-soft',
      matched: 'll-warn-soft',
      fulfilled: 'll-eligible-soft',
      cancelled: 'll-neutral-soft',
      active: 'll-eligible-soft',
      deferred: 'll-pink-soft',
      inactive: 'll-neutral-soft'
    };
    const label = s ? s.charAt(0).toUpperCase() + s.slice(1) : '—';
    return `<span class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${map[s] || 'll-neutral-soft'}">${esc(label)}</span>`;
  }

  /* ------------------------------------------------------------------
     UI & Gate State
  ------------------------------------------------------------------ */
  const restoredSession = loadActiveSession();

  function emptyIntakeDraft() {
    return {
      userCategory: '',
      fullName: '',
      phoneWhatsapp: '',
      email: '',
      workOrganisation: '',
      city: '',
      purposeOfVisit: ''
    };
  }

  const state = {
    // Pseudo-login gate mirrors PulseLink: starts blank at 'intake' until cleared in this session
    gateStatus: restoredSession ? 'approved' : 'intake', // 'intake' | 'waiting' | 'approved'
    gateGuardError: '',
    gateFormError: '',
    intakeDraft: emptyIntakeDraft(),
    session: restoredSession,

    view: restoredSession ? getAssignedInterfaceInfo(restoredSession.userCategory).defaultView : 'donor',
    donorSubTab: 'register',
    donorLookupQuery: '',
    selectedDonorId: null,
    requestMatchFilter: { blood_group: 'O-', locality: 'Indiranagar', showIneligible: false },
    requestListFilter: { status: 'active_all', urgency: 'all', blood_group: 'all' },
    activeMatchRequestId: null,
    adminTab: 'donors',
    adminDonorFilter: { search: '', blood_group: 'all', locality: 'all', eligibility: 'all', sortBy: 'donor_id', sortDir: 'asc' },
    adminRequestFilter: { search: '', status: 'all' },
    sqlQueryResult: null
  };

  /* ------------------------------------------------------------------
     Toasts & Modals
  ------------------------------------------------------------------ */
  function showToast(message, type = 'success') {
    const root = document.getElementById('toast-root');
    const cls = type === 'error' ? 'll-pink-soft' : type === 'warn' ? 'll-warn-soft' : type === 'info' ? 'll-info-soft' : 'll-eligible-soft';
    const el = document.createElement('div');
    el.className = `pointer-events-auto rounded-lg border px-3.5 py-2.5 text-xs sm:text-sm font-medium shadow-lg bg-[var(--card)] ll-animate-in flex items-center justify-between gap-2 ${cls}`;
    el.innerHTML = `<span class="text-[var(--foreground)]">${esc(message)}</span>`;
    root.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 200ms ease';
      setTimeout(() => el.remove(), 220);
    }, 3200);
  }

  function openModal(html, maxWidthClass = 'max-w-2xl') {
    const root = document.getElementById('modal-root');
    const panel = document.getElementById('modal-panel');
    panel.className = `w-full ${maxWidthClass} max-h-[90vh] overflow-y-auto ll-scroll-thin rounded-xl border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] shadow-2xl ll-animate-in`;
    panel.innerHTML = html;
    root.classList.remove('hidden');
    root.classList.add('flex');
  }

  function closeModal() {
    const root = document.getElementById('modal-root');
    root.classList.add('hidden');
    root.classList.remove('flex');
    document.getElementById('modal-panel').innerHTML = '';
  }

  document.getElementById('modal-root').addEventListener('click', (e) => {
    if (e.target.id === 'modal-root') closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !document.getElementById('modal-root').classList.contains('hidden')) {
      closeModal();
    }
  });

  function openConfirmModal(title, body, confirmLabel, onConfirm) {
    openModal(`
      <div class="p-5 sm:p-6 space-y-4">
        <div class="flex items-start justify-between gap-3">
          <h2 class="ll-serif text-lg font-bold">${esc(title)}</h2>
          <button id="m-close-x" type="button" class="ll-btn-ghost p-1 rounded-lg" aria-label="Close">✕</button>
        </div>
        <p class="text-sm text-[var(--muted-foreground)] leading-relaxed">${esc(body)}</p>
        <div class="flex justify-end gap-2 pt-2 border-t border-[var(--border)]">
          <button id="m-cancel" type="button" class="ll-btn ll-btn-secondary">Cancel</button>
          <button id="m-confirm" type="button" class="ll-btn ll-pink-bg">${esc(confirmLabel)}</button>
        </div>
      </div>
    `, 'max-w-md');
    document.getElementById('m-close-x').onclick = closeModal;
    document.getElementById('m-cancel').onclick = closeModal;
    document.getElementById('m-confirm').onclick = () => {
      closeModal();
      onConfirm();
    };
  }

  function copyText(text, label = 'Copied to clipboard') {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast(label, 'info')).catch(() => fallbackCopy(text, label));
    } else {
      fallbackCopy(text, label);
    }
  }
  function fallbackCopy(text, label) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); showToast(label, 'info'); } catch (_) { showToast('Select & copy text manually', 'warn'); }
    ta.remove();
  }

  /* ------------------------------------------------------------------
     Header, Route Guards & Shortage Banner Updates
  ------------------------------------------------------------------ */
  function canAccessView(view) {
    if (state.gateStatus !== 'approved' || !state.session) return false;
    if (view === 'admin') return state.session.userCategory === 'employee';
    return true;
  }

  function updateChrome() {
    const approved = state.gateStatus === 'approved' && Boolean(state.session);
    const isEmployee = approved && state.session.userCategory === 'employee';

    document.querySelectorAll('nav [data-view]').forEach(btn => {
      const target = btn.dataset.view;
      const isActive = approved && target === state.view;
      if (isActive) {
        btn.classList.add('ll-tab-active');
        btn.classList.remove('text-[var(--muted-foreground)]');
      } else {
        btn.classList.remove('ll-tab-active');
        btn.classList.add('text-[var(--muted-foreground)]');
      }
      if (!approved || (target === 'admin' && !isEmployee)) {
        btn.classList.add('opacity-70');
      } else {
        btn.classList.remove('opacity-70');
      }
    });

    const lockEl = document.getElementById('nav-admin-lock');
    if (lockEl) {
      if (approved && !isEmployee) lockEl.classList.remove('hidden');
      else lockEl.classList.add('hidden');
    }

    const openCnt = getOpenRequestCount();
    const badge = document.getElementById('nav-open-badge');
    badge.textContent = String(openCnt);
    badge.className = openCnt > 0
      ? 'ml-0.5 px-1.5 py-0.2 rounded text-xs tabular font-semibold ll-pink-soft border'
      : 'ml-0.5 px-1.5 py-0.2 rounded text-xs tabular font-semibold ll-neutral-soft border';

    const eligibleTotal = db.donors.filter(d => computeEligibility(d).eligible).length;
    document.getElementById('header-db-summary').textContent = `${db.donors.length} donors · ${eligibleTotal} eligible`;

    const userArea = document.getElementById('header-user-area');
    const gatePill = document.getElementById('header-gate-pill');
    if (approved) {
      userArea.classList.remove('hidden');
      userArea.classList.add('flex');
      gatePill.classList.add('hidden');
      document.getElementById('header-user-badge').textContent = `${state.session.fullName} · ${getRoleLabel(state.session.userCategory)}`;
    } else {
      userArea.classList.add('hidden');
      userArea.classList.remove('flex');
      gatePill.classList.remove('hidden');
    }

    // Shortage banner (only inside approved Request/Admin views)
    const inv = computeInventory();
    const lowGroups = BLOOD_GROUPS.filter(g => inv[g].eligible <= 1);
    const banner = document.getElementById('shortage-banner');
    if (approved && lowGroups.length > 0 && state.view !== 'donor') {
      banner.classList.remove('hidden');
      banner.innerHTML = `
        <div class="flex flex-wrap items-center gap-2">
          <strong class="font-semibold text-[var(--foreground)]">Low Eligible Supply:</strong>
          <span class="text-[var(--muted-foreground)]">Only 0–1 eligible donors currently available for</span>
          <span class="flex flex-wrap gap-1">${lowGroups.map(g => `<span class="px-1.5 py-0.5 rounded text-xs font-bold tabular bg-[var(--card)] border border-[var(--ll-brand-border)] text-[var(--ll-brand-text)]">${esc(g)} (${inv[g].eligible})</span>`).join('')}</span>
        </div>
        <button id="banner-add-donor" type="button" class="underline font-semibold text-[var(--ll-brand-text)] cursor-pointer">Register donor</button>
      `;
      document.getElementById('banner-add-donor').onclick = () => switchView('donor', 'register');
    } else {
      banner.classList.add('hidden');
    }
  }

  function switchView(view, subTab) {
    if (state.gateStatus !== 'approved' || !state.session) {
      state.gateGuardError = 'Please complete the intake verification form below and enter through the waiting area before accessing LifeLink consoles.';
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (!canAccessView(view)) {
      showToast('Admin Console is restricted to LifeLink Employees. Use Switch Role to change profile.', 'error');
      return;
    }
    state.view = view;
    if (view === 'donor' && subTab) state.donorSubTab = subTab;
    if (view === 'admin' && subTab) state.adminTab = subTab;
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function signOutToGate() {
    saveActiveSession(null);
    state.session = null;
    state.gateStatus = 'intake';
    state.gateGuardError = '';
    state.gateFormError = '';
    state.intakeDraft = emptyIntakeDraft();
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast('Signed out — select a role to re-enter LifeLink', 'info');
  }

  /* ------------------------------------------------------------------
     Main Render Dispatcher
  ------------------------------------------------------------------ */
  function render() {
    updateChrome();
    const root = document.getElementById('view-root');
    root.classList.remove('ll-animate-in');
    void root.offsetWidth;
    root.classList.add('ll-animate-in');

    if (state.gateStatus !== 'approved') {
      if (state.gateStatus === 'waiting') renderWaitingArea(root);
      else renderPseudoLoginGate(root);
      return;
    }

    if (state.view === 'donor') renderDonorView(root);
    else if (state.view === 'request') renderRequestView(root);
    else renderAdminView(root);
  }

  /* ------------------------------------------------------------------
     PSEUDO-LOGIN GATE (PulseLink VerificationGatePage structure)
  ------------------------------------------------------------------ */
  function renderPseudoLoginGate(root) {
    const draft = state.intakeDraft;
    const presets = loadDevicePresets();

    root.innerHTML = `
      <div class="min-h-[78vh] flex flex-col items-center justify-center py-4 sm:py-8 px-1 sm:px-4">

        ${state.gateGuardError ? `
          <div class="w-full max-w-xl mx-auto mb-5 p-4 rounded-xl border-2 border-[var(--ll-brand)] ll-pink-soft flex items-start gap-3 shadow-md">
            <span class="text-[var(--ll-brand-text)] shrink-0 mt-0.5">${iconSvg('alert', 'w-5 h-5')}</span>
            <div class="text-xs space-y-1">
              <p class="font-bold uppercase tracking-wider font-mono text-[var(--ll-brand-text)]">Mandatory Gate Clearance Required</p>
              <p class="text-[var(--foreground)] leading-relaxed">${esc(state.gateGuardError)}</p>
            </div>
          </div>
        ` : ''}

        <div class="w-full max-w-xl mx-auto space-y-5">
          <!-- Brand Header -->
          <div class="flex flex-col items-center justify-center text-center space-y-2.5">
            <div class="inline-flex items-center gap-3 px-5 py-3 rounded-xl bg-[var(--card)] border border-[var(--border)] shadow-sm">
              <span class="w-10 h-10 rounded-lg ll-brown-bg flex items-center justify-center text-[var(--ll-brand)] ring-2 ring-[var(--ll-brand)]/35">
                ${dropLogoSvg('w-5 h-5')}
              </span>
              <div class="text-left">
                <div class="ll-serif text-2xl font-bold leading-none text-[var(--foreground)]">LifeLink</div>
                <div class="text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--ll-brand-text)] font-semibold mt-0.5">Bengaluru Blood Grid</div>
              </div>
            </div>
            <p class="text-xs sm:text-sm text-[var(--muted-foreground)] font-mono tracking-wide max-w-md">
              Bengaluru Blood Donor &amp; Emergency Request Network
            </p>
          </div>

          <!-- Saved On This Device Presets -->
          ${presets.length > 0 ? `
            <div class="bg-[var(--card)]/85 border border-[var(--border)] rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-2 shadow-sm">
              <span class="font-mono text-[11px] text-[var(--muted-foreground)] flex items-center gap-1.5 pl-1 shrink-0">
                <span class="text-[var(--ll-brand-text)]">${iconSvg('bookmark', 'w-3.5 h-3.5')}</span>
                <span>Saved on this device:</span>
              </span>
              <div class="flex flex-wrap gap-1.5">
                ${presets.map((p, idx) => `
                  <div data-apply-preset="${idx}" class="group inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--background)] border border-[var(--border-strong)] hover:border-[var(--ll-brand)] text-[var(--foreground)] text-[11px] transition cursor-pointer" title="Click to fill form with saved details">
                    <span class="font-medium max-w-[165px] truncate">${esc(p.fullName)} (${esc(p.workOrganisation || p.city)})</span>
                    <button type="button" data-delete-preset="${idx}" class="text-[var(--muted-foreground)] hover:text-[var(--ll-brand-text)] ml-0.5 p-0.5 rounded transition cursor-pointer" title="Remove this profile from this device">
                      ${iconSvg('trash', 'w-3 h-3')}
                    </button>
                  </div>
                `).join('')}
              </div>
            </div>
          ` : ''}

          <!-- Intake Verification Form Card -->
          <form id="ll-gate-form" class="space-y-5 bg-[var(--card)] border border-[var(--border)] ll-accent-top rounded-xl p-6 sm:p-8 shadow-xl">

            ${state.gateFormError ? `
              <div class="p-3 rounded-lg border ll-pink-soft text-xs font-medium flex items-center gap-2">
                <span class="text-[var(--ll-brand-text)] shrink-0">${iconSvg('alert', 'w-4 h-4')}</span>
                <span class="text-[var(--foreground)]">${esc(state.gateFormError)}</span>
              </div>
            ` : ''}

            <!-- STEP 1: Are you? (Only Patient / LifeLink Employee / Donor) -->
            <div class="space-y-2">
              <div class="flex items-center justify-between text-xs">
                <label class="font-semibold text-[var(--foreground)] text-sm">Are you?</label>
                <span class="text-[var(--ll-brand-text)] font-semibold text-[11px]">* Required</span>
              </div>
              <div class="flex flex-wrap gap-2 pt-1" role="radiogroup" aria-label="Are you?">
                ${ROLE_OPTIONS.map(opt => {
                  const selected = draft.userCategory === opt.id;
                  return `<button type="button" data-role-opt="${opt.id}" aria-pressed="${selected}" class="ll-choice-pill ${selected ? 'll-choice-pill-active' : ''}">${esc(opt.label)}</button>`;
                }).join('')}
              </div>
            </div>

            <!-- STEP 2: Full Name -->
            <div class="space-y-1.5 pt-3 border-t border-[var(--border)]">
              <div class="flex items-center justify-between text-xs">
                <label for="gate-fullName" class="font-medium text-[var(--foreground)] flex items-center gap-1.5">
                  <span class="text-[var(--muted-foreground)]">${iconSvg('user', 'w-3.5 h-3.5')}</span>
                  <span>Full Name</span>
                </label>
                <span class="text-[var(--ll-brand-text)] font-semibold text-[11px]">* Required</span>
              </div>
              <input id="gate-fullName" name="fullName" type="text" required value="${esc(draft.fullName)}" placeholder="e.g. Dr. Ananya Rao / Rajesh Sharma" class="ll-input !py-2.5 !bg-[var(--background)]/70" />
            </div>

            <!-- STEP 3: Contact Number (WhatsApp number is preferable) -->
            <div class="space-y-1.5">
              <div class="flex items-center justify-between text-xs">
                <label for="gate-phone" class="font-medium text-[var(--foreground)] flex items-center gap-1.5">
                  <span class="text-[var(--muted-foreground)]">${iconSvg('phone', 'w-3.5 h-3.5')}</span>
                  <span>Contact Number (WhatsApp number is preferable)</span>
                </label>
                <span class="text-[var(--ll-brand-text)] font-semibold text-[11px]">* Required</span>
              </div>
              <input id="gate-phone" name="phoneWhatsapp" type="tel" required value="${esc(draft.phoneWhatsapp)}" placeholder="e.g. +91 98860 12345" class="ll-input !py-2.5 !bg-[var(--background)]/70 tabular" />
            </div>

            <!-- STEP 4: Corporate / Business Email ID -->
            <div class="space-y-1.5">
              <div class="flex items-center justify-between text-xs">
                <label for="gate-email" class="font-medium text-[var(--foreground)] flex items-center gap-1.5">
                  <span class="text-[var(--muted-foreground)]">${iconSvg('mail', 'w-3.5 h-3.5')}</span>
                  <span>Corporate / Business Email ID</span>
                </label>
                <span class="text-[var(--ll-brand-text)] font-semibold text-[11px]">* Required</span>
              </div>
              <input id="gate-email" name="email" type="email" required value="${esc(draft.email)}" placeholder="e.g. coordinator@manipal.edu" class="ll-input !py-2.5 !bg-[var(--background)]/70" />
            </div>

            <!-- STEP 5: Name of the Organisation -->
            <div class="space-y-1.5">
              <div class="flex items-center justify-between text-xs">
                <label for="gate-org" class="font-medium text-[var(--foreground)] flex items-center gap-1.5">
                  <span class="text-[var(--muted-foreground)]">${iconSvg('building', 'w-3.5 h-3.5')}</span>
                  <span>Name of the Organisation</span>
                </label>
                <span class="text-[var(--ll-brand-text)] font-semibold text-[11px]">* Required</span>
              </div>
              <input id="gate-org" name="workOrganisation" type="text" required value="${esc(draft.workOrganisation)}" placeholder="e.g. Manipal Hospital, City Blood Bank, Apollo Clinic" class="ll-input !py-2.5 !bg-[var(--background)]/70" />
            </div>

            <!-- STEP 6: City -->
            <div class="space-y-1.5">
              <div class="flex items-center justify-between text-xs">
                <label for="gate-city" class="font-medium text-[var(--foreground)] flex items-center gap-1.5">
                  <span class="text-[var(--muted-foreground)]">${iconSvg('pin', 'w-3.5 h-3.5')}</span>
                  <span>City</span>
                </label>
                <span class="text-[var(--ll-brand-text)] font-semibold text-[11px]">* Required</span>
              </div>
              <input id="gate-city" name="city" type="text" required value="${esc(draft.city)}" placeholder="e.g. Bengaluru, Mumbai, Delhi" class="ll-input !py-2.5 !bg-[var(--background)]/70" />
            </div>

            <!-- STEP 7: What brings you to LifeLink? -->
            <div class="space-y-2 pt-3 border-t border-[var(--border)]">
              <div class="flex items-center justify-between text-xs gap-2">
                <div class="flex items-center gap-2">
                  <span class="w-6 h-6 rounded-md ll-brown-bg text-[var(--ll-brand)] flex items-center justify-center shrink-0">
                    ${dropLogoSvg('w-3.5 h-3.5')}
                  </span>
                  <label class="font-semibold text-[var(--foreground)] text-sm">What brings you to LifeLink?</label>
                </div>
                <span class="text-[var(--ll-brand-text)] font-semibold text-[11px] shrink-0">* Required</span>
              </div>
              <div class="flex flex-wrap gap-2 pt-1" role="radiogroup" aria-label="What brings you to LifeLink?">
                ${PURPOSE_OPTIONS.map(opt => {
                  const selected = draft.purposeOfVisit === opt.id;
                  return `<button type="button" data-purpose-opt="${opt.id}" aria-pressed="${selected}" class="ll-choice-pill ${selected ? 'll-choice-pill-active' : ''}">${esc(opt.label)}</button>`;
                }).join('')}
              </div>
            </div>

            <!-- Submit Button -->
            <div class="pt-3">
              <button type="submit" class="w-full ll-btn ll-pink-bg !py-3.5 !rounded-xl !text-sm font-bold tracking-wider uppercase shadow-lg group">
                ${iconSvg('shield', 'w-4 h-4')}
                <span id="gate-submit-label">${esc(getGateSubmitLabel(draft.userCategory))}</span>
                <span class="transition-transform group-hover:translate-x-1">${iconSvg('arrowRight', 'w-4 h-4')}</span>
              </button>
              <p class="text-[11px] text-center text-[var(--muted-foreground)] mt-2.5">
                Pseudo-login prototype — details are stored only in your browser on this device.
              </p>
            </div>
          </form>
        </div>
      </div>
    `;

    // Wire text inputs to draft so switching pills preserves typed values
    const form = document.getElementById('ll-gate-form');
    ['fullName', 'phoneWhatsapp', 'email', 'workOrganisation', 'city'].forEach(field => {
      const inp = form.elements[field];
      if (inp) {
        inp.addEventListener('input', () => {
          state.intakeDraft[field] = inp.value;
          if (state.gateFormError) state.gateFormError = '';
        });
      }
    });

    // Role pill buttons
    root.querySelectorAll('[data-role-opt]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.intakeDraft.userCategory = btn.dataset.roleOpt;
        state.gateFormError = '';
        root.querySelectorAll('[data-role-opt]').forEach(b => {
          const active = b.dataset.roleOpt === state.intakeDraft.userCategory;
          b.setAttribute('aria-pressed', String(active));
          b.className = `ll-choice-pill ${active ? 'll-choice-pill-active' : ''}`;
        });
        const submitLabel = document.getElementById('gate-submit-label');
        if (submitLabel) submitLabel.textContent = getGateSubmitLabel(state.intakeDraft.userCategory);
      });
    });

    // Purpose pill buttons
    root.querySelectorAll('[data-purpose-opt]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.intakeDraft.purposeOfVisit = btn.dataset.purposeOpt;
        state.gateFormError = '';
        root.querySelectorAll('[data-purpose-opt]').forEach(b => {
          const active = b.dataset.purposeOpt === state.intakeDraft.purposeOfVisit;
          b.setAttribute('aria-pressed', String(active));
          b.className = `ll-choice-pill ${active ? 'll-choice-pill-active' : ''}`;
        });
      });
    });

    // Apply saved device preset
    root.querySelectorAll('[data-apply-preset]').forEach(el => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('[data-delete-preset]')) return;
        const p = presets[Number(el.dataset.applyPreset)];
        if (!p) return;
        state.intakeDraft = {
          userCategory: p.userCategory || '',
          fullName: p.fullName || '',
          phoneWhatsapp: p.phoneWhatsapp || '',
          email: p.email || '',
          workOrganisation: p.workOrganisation || '',
          city: p.city || 'Bengaluru',
          purposeOfVisit: p.purposeOfVisit || ''
        };
        state.gateFormError = '';
        renderPseudoLoginGate(root);
      });
    });

    // Delete saved device preset
    root.querySelectorAll('[data-delete-preset]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        deleteDevicePreset(Number(btn.dataset.deletePreset));
        renderPseudoLoginGate(root);
      });
    });

    // Form submit: Donors go directly to Donor Portal, Patients/Families directly to Request Portal, Employees to Waiting Area
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!state.intakeDraft.userCategory) {
        state.gateFormError = "Please select an option under \"Are you?\" (Patient / Patient's family, LifeLink Employee, or Donor).";
        renderPseudoLoginGate(root);
        return;
      }
      if (!state.intakeDraft.purposeOfVisit) {
        state.gateFormError = 'Please select an option under "What brings you to LifeLink?".';
        renderPseudoLoginGate(root);
        return;
      }

      const submission = {
        userCategory: state.intakeDraft.userCategory,
        fullName: state.intakeDraft.fullName.trim(),
        phoneWhatsapp: state.intakeDraft.phoneWhatsapp.trim(),
        email: state.intakeDraft.email.trim(),
        workOrganisation: state.intakeDraft.workOrganisation.trim(),
        city: state.intakeDraft.city.trim(),
        purposeOfVisit: state.intakeDraft.purposeOfVisit,
        verifiedAt: new Date().toISOString()
      };

      state.intakeDraft = { ...submission };
      state.gateGuardError = '';
      state.gateFormError = '';
      saveDevicePreset(submission);

      if (submission.userCategory === 'donor') {
        state.session = { ...submission };
        saveActiveSession(state.session);
        state.gateStatus = 'approved';
        state.view = 'donor';
        state.donorSubTab = 'register';
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        showToast(`Welcome, ${submission.fullName} — opened Donor Portal`, 'success');
        return;
      }

      if (submission.userCategory === 'patient') {
        state.session = { ...submission };
        saveActiveSession(state.session);
        state.gateStatus = 'approved';
        state.view = 'request';
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        showToast(`Welcome, ${submission.fullName} — opened Request Blood Portal`, 'success');
        return;
      }

      state.gateStatus = 'waiting';
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ------------------------------------------------------------------
     WAITING AREA SCREEN (PulseLink VerificationGatePage Waiting State)
  ------------------------------------------------------------------ */
  function renderWaitingArea(root) {
    const d = state.intakeDraft;
    const roleInfo = getAssignedInterfaceInfo(d.userCategory);
    const isEmployee = d.userCategory === 'employee';

    root.innerHTML = `
      <div class="min-h-[78vh] flex flex-col items-center justify-center py-6 sm:py-10 px-1 sm:px-4">
        <div class="w-full max-w-2xl mx-auto space-y-6">

          <!-- Header -->
          <div class="flex flex-col items-center justify-center text-center space-y-2.5">
            <div class="inline-flex items-center gap-2.5 px-4 py-2 rounded-xl bg-[var(--card)] border border-[var(--border)] shadow-sm">
              <span class="w-8 h-8 rounded-md ll-brown-bg flex items-center justify-center text-[var(--ll-brand)]">
                ${dropLogoSvg('w-4 h-4')}
              </span>
              <span class="ll-serif text-xl font-bold text-[var(--foreground)]">LifeLink</span>
            </div>
            <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full border ll-eligible-soft text-xs font-mono font-semibold">
              ${iconSvg('clock', 'w-3.5 h-3.5')}
              <span>Intake Verified — Clearance Waiting Area</span>
            </div>
            <h1 class="ll-serif text-2xl sm:text-3xl font-bold text-[var(--foreground)]">
              Verification Clearance Status
            </h1>
            <p class="text-xs sm:text-sm text-[var(--muted-foreground)] max-w-lg">
              Details gathered successfully. Review your assigned LifeLink interface permissions and proceed into your designated console.
            </p>
          </div>

          <!-- Persona & Checklist Card -->
          <div class="bg-[var(--card)] border border-[var(--border)] ll-accent-top rounded-xl p-6 sm:p-7 shadow-xl space-y-5">
            <div class="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border)] pb-4">
              <div class="space-y-0.5">
                <span class="text-[11px] font-mono uppercase tracking-wider text-[var(--muted-foreground)] block">
                  Intake Profile Identification
                </span>
                <h2 class="ll-serif text-xl font-bold text-[var(--foreground)]">${esc(d.fullName)}</h2>
                <p class="text-xs text-[var(--muted-foreground)] font-mono">
                  ${esc(d.workOrganisation)} • ${esc(d.city)}
                </p>
                <div class="pt-1 flex flex-wrap gap-1.5">
                  <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ll-eligible-soft">${esc(getRoleLabel(d.userCategory))}</span>
                  <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ll-info-soft">${esc(getPurposeLabel(d.purposeOfVisit))}</span>
                </div>
              </div>
              <button id="gate-edit-btn" type="button" class="ll-btn ll-btn-secondary !text-xs">
                ${iconSvg('edit', 'w-3.5 h-3.5')}
                <span>Edit Details</span>
              </button>
            </div>

            <!-- Verification Checklist -->
            <div class="space-y-2.5">
              <span class="text-xs font-mono uppercase tracking-wider text-[var(--muted-foreground)] block">
                Protocol &amp; Access Verification
              </span>

              <div class="space-y-2">
                <div class="flex items-start gap-2.5 p-3 rounded-lg bg-[var(--background)] border border-[var(--border)]">
                  <span class="text-[var(--ll-brown)] shrink-0 mt-0.5">${iconSvg('checkCircle', 'w-4 h-4')}</span>
                  <div class="text-xs">
                    <span class="font-semibold text-[var(--foreground)] block">Identity &amp; Communication Protocol Cleared</span>
                    <span class="text-[var(--muted-foreground)] font-mono text-[11px]">Contact: ${esc(d.phoneWhatsapp)} • ${esc(d.email)}</span>
                  </div>
                </div>

                <div class="flex items-start gap-2.5 p-3 rounded-lg bg-[var(--background)] border border-[var(--border)]">
                  <span class="text-[var(--ll-brown)] shrink-0 mt-0.5">${iconSvg('fileCheck', 'w-4 h-4')}</span>
                  <div class="text-xs">
                    <span class="font-semibold text-[var(--foreground)] block">Community Blood Network Handshake (NBTC / Bengaluru Grid)</span>
                    <span class="text-[var(--muted-foreground)] font-mono text-[11px]">Purpose: ${esc(getPurposeLabel(d.purposeOfVisit))} • City Grid: ${esc(d.city)}</span>
                  </div>
                </div>

                <div class="flex items-start gap-2.5 p-3 rounded-lg bg-[var(--background)] border border-[var(--border)]">
                  <span class="text-[var(--ll-brand-text)] shrink-0 mt-0.5">${iconSvg('shield', 'w-4 h-4')}</span>
                  <div class="text-xs">
                    <span class="font-semibold text-[var(--foreground)] block">Assigned Interface Designation</span>
                    <span class="text-[var(--ll-brand-text)] font-semibold block mt-0.5">${esc(roleInfo.title)}</span>
                  </div>
                </div>
              </div>
            </div>

            <!-- Allowed & Restricted Permissions Box -->
            <div class="p-4 rounded-lg bg-[var(--background)] border border-[var(--border)] space-y-3">
              <div>
                <span class="text-[11px] font-mono text-[var(--ll-brown)] uppercase font-bold tracking-wider block mb-1.5">
                  Active Features in Your Interface:
                </span>
                <ul class="text-xs text-[var(--foreground)] space-y-1 list-disc list-inside">
                  ${roleInfo.allowed.map(item => `<li>${esc(item)}</li>`).join('')}
                </ul>
              </div>

              ${roleInfo.restricted.length > 0 ? `
                <div class="pt-2.5 border-t border-[var(--border)]">
                  <span class="text-[11px] font-mono text-[var(--ll-brand-text)] uppercase font-bold tracking-wider block mb-1">
                    Role Exclusions Enforced:
                  </span>
                  <ul class="text-xs text-[var(--muted-foreground)] space-y-1 list-disc list-inside">
                    ${roleInfo.restricted.map(item => `<li>${esc(item)}</li>`).join('')}
                  </ul>
                </div>
              ` : ''}
            </div>

            <!-- Enter Button -->
            <div class="pt-1">
              <button id="gate-enter-btn" type="button" class="w-full ll-btn ${isEmployee ? 'll-brown-bg' : 'll-pink-bg'} !py-3.5 !rounded-xl !text-sm font-bold tracking-wider uppercase shadow-lg group">
                <span>Enter Designated Interface</span>
                <span class="transition-transform group-hover:translate-x-1">${iconSvg('arrowRight', 'w-4 h-4')}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    document.getElementById('gate-edit-btn').onclick = () => {
      state.gateStatus = 'intake';
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    document.getElementById('gate-enter-btn').onclick = () => {
      state.session = { ...state.intakeDraft };
      saveActiveSession(state.session);
      state.gateStatus = 'approved';
      state.view = roleInfo.defaultView;
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast(`Welcome, ${state.session.fullName} — entered ${getRoleLabel(state.session.userCategory)} view`, 'success');
    };
  }

  /* ------------------------------------------------------------------
     INTERFACE 1: DONOR PORTAL
  ------------------------------------------------------------------ */
  function renderDonorView(root) {
    const eligibleCount = db.donors.filter(d => computeEligibility(d).eligible).length;
    root.innerHTML = `
      <div class="space-y-5">
        <!-- Hero Header -->
        <section class="rounded-lg border border-[var(--border)] bg-[var(--card)] p-5 sm:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div class="space-y-1.5 max-w-2xl">
            <h1 class="text-xl sm:text-2xl font-bold tracking-tight">Donor Portal — Give Blood in Bengaluru</h1>
            <p class="text-sm text-[var(--muted-foreground)] leading-relaxed">
              Register as a volunteer donor, check your medical eligibility instantly under NBTC guidelines, or look up your existing profile to update your address, health notes, or last donation date.
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2 shrink-0">
            <button id="donor-tab-register" type="button" class="ll-btn ${state.donorSubTab === 'register' ? 'll-pink-bg' : 'll-btn-secondary'}">Register New Donor</button>
            <button id="donor-tab-lookup" type="button" class="ll-btn ${state.donorSubTab === 'lookup' ? 'll-pink-bg' : 'll-btn-secondary'}">My Profile / Update</button>
          </div>
        </section>

        <!-- Compact Live Snapshot -->
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div class="rounded-lg border border-[var(--border)] bg-[var(--card)] p-3.5">
            <div class="text-xs text-[var(--muted-foreground)]">Registered Donors</div>
            <div class="text-2xl font-bold tabular mt-0.5 text-[var(--foreground)]">${db.donors.length}</div>
          </div>
          <div class="rounded-lg border border-[var(--border)] bg-[var(--card)] p-3.5">
            <div class="text-xs text-[var(--muted-foreground)]">Eligible Right Now</div>
            <div class="text-2xl font-bold tabular mt-0.5 ll-text-eligible">${eligibleCount}</div>
          </div>
          <div class="rounded-lg border border-[var(--border)] bg-[var(--card)] p-3.5">
            <div class="text-xs text-[var(--muted-foreground)]">Active Requests</div>
            <div class="text-2xl font-bold tabular mt-0.5 ll-text-brand">${getOpenRequestCount()}</div>
          </div>
          <div class="rounded-lg border border-[var(--border)] bg-[var(--card)] p-3.5">
            <div class="text-xs text-[var(--muted-foreground)]">Units Logged</div>
            <div class="text-2xl font-bold tabular mt-0.5 text-[var(--foreground)]">${db.donation_logs.length}</div>
          </div>
        </div>

        <div id="donor-subview"></div>

        <!-- Bengaluru Partner Blood Banks Strip -->
        <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="ll-serif text-base font-bold">Partner Blood Centres in Bengaluru</h2>
            <span class="text-xs text-[var(--muted-foreground)]">${db.blood_banks.length} centres in database</span>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            ${db.blood_banks.map(b => `
              <div class="rounded-lg border border-[var(--border)] bg-[var(--background)] p-3.5 space-y-1">
                <div class="font-semibold text-sm text-[var(--foreground)]">${esc(b.name)}</div>
                <div class="text-xs text-[var(--muted-foreground)]">${esc(b.locality)} · ${esc(b.pincode)} · ${esc(b.hours)}</div>
                <div class="text-xs text-[var(--muted-foreground)]">${esc(b.component_support)}</div>
                <div class="text-xs font-mono pt-0.5 ll-text-brand font-semibold">${esc(b.phone)}</div>
              </div>
            `).join('')}
          </div>
        </section>
      </div>
    `;

    document.getElementById('donor-tab-register').onclick = () => { state.donorSubTab = 'register'; renderDonorView(root); };
    document.getElementById('donor-tab-lookup').onclick = () => { state.donorSubTab = 'lookup'; renderDonorView(root); };

    const sub = document.getElementById('donor-subview');
    if (state.donorSubTab === 'register') renderDonorRegistrationForm(sub);
    else renderDonorLookupPanel(sub);
  }

  function renderDonorRegistrationForm(container) {
    container.innerHTML = `
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <form id="donor-reg-form" class="lg:col-span-2 rounded-xl border border-[var(--border)] bg-[var(--card)] p-5 sm:p-6 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
            <div>
              <h2 class="ll-serif text-base font-bold">New Donor Registration</h2>
              <p class="text-xs text-[var(--muted-foreground)]">Inserts a new record directly into the <code class="font-mono">donors</code> table</p>
            </div>
            <span class="text-xs text-[var(--ll-brand-text)] font-semibold">* Required</span>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div class="sm:col-span-2">
              <label class="block text-xs font-medium mb-1" for="dr-name">Full Name *</label>
              <input id="dr-name" name="full_name" required class="ll-input" placeholder="e.g., Madhavi Kulkarni" />
            </div>
            <div>
              <label class="block text-xs font-medium mb-1" for="dr-age">Age (years) *</label>
              <input id="dr-age" name="age" type="number" min="16" max="80" required value="28" class="ll-input tabular" />
            </div>
            <div>
              <label class="block text-xs font-medium mb-1" for="dr-gender">Gender *</label>
              <select id="dr-gender" name="gender" class="ll-input">
                <option value="Male">Male (90-day donation gap)</option>
                <option value="Female">Female (120-day donation gap)</option>
                <option value="Other">Other (90-day donation gap)</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-medium mb-1" for="dr-bg">Blood Group *</label>
              <select id="dr-bg" name="blood_group" required class="ll-input font-semibold">
                ${BLOOD_GROUPS.map(g => `<option value="${g}">${g}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="block text-xs font-medium mb-1" for="dr-weight">Weight (kg) *</label>
              <input id="dr-weight" name="weight_kg" type="number" min="30" max="200" required value="62" class="ll-input tabular" />
            </div>
            <div>
              <label class="block text-xs font-medium mb-1" for="dr-phone">Phone Number *</label>
              <input id="dr-phone" name="phone" required class="ll-input tabular" placeholder="+91 98450 XXXXX" />
            </div>
            <div>
              <label class="block text-xs font-medium mb-1" for="dr-email">Email</label>
              <input id="dr-email" name="email" type="email" class="ll-input" placeholder="name@example.in" />
            </div>
            <div class="sm:col-span-2">
              <label class="block text-xs font-medium mb-1" for="dr-address">Street Address *</label>
              <input id="dr-address" name="address_line" required class="ll-input" placeholder="House / Flat No., Street, Landmark" />
            </div>
            <div>
              <label class="block text-xs font-medium mb-1" for="dr-locality">Bengaluru Locality *</label>
              <select id="dr-locality" name="locality" required class="ll-input">
                ${LOCALITIES.map(l => `<option value="${esc(l.name)}" data-pin="${l.pincode}">${esc(l.name)} (${l.zone})</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="block text-xs font-medium mb-1" for="dr-pincode">Pincode *</label>
              <input id="dr-pincode" name="pincode" required maxlength="6" pattern="\\d{6}" value="${LOCALITIES[0].pincode}" class="ll-input font-mono tabular" placeholder="560038" />
            </div>
            <div>
              <label class="block text-xs font-medium mb-1" for="dr-lastdate">Last Donated Date (leave blank if never)</label>
              <input id="dr-lastdate" name="last_donated_date" type="date" max="${TODAY_ISO}" class="ll-input tabular" />
            </div>
            <div>
              <label class="block text-xs font-medium mb-1" for="dr-meds">Current Medications</label>
              <input id="dr-meds" name="medications" class="ll-input" placeholder="None, or specify medication" />
            </div>
            <div class="sm:col-span-2">
              <label class="block text-xs font-medium mb-1" for="dr-conditions">Known Diseases / Medical Conditions</label>
              <div class="flex flex-wrap gap-1.5 mb-2" id="dr-cond-chips">
                ${COMMON_CONDITIONS.slice(0, 8).map(c => `
                  <button type="button" data-cond="${esc(c)}" class="px-2 py-1 rounded-md border border-[var(--border)] bg-[var(--background)] text-xs hover:ll-border-brand cursor-pointer">${esc(c)}</button>
                `).join('')}
              </div>
              <input id="dr-conditions" name="medical_conditions" class="ll-input" value="None" placeholder="Type any disease/condition or 'None'" />
            </div>
            <div class="sm:col-span-2">
              <label class="block text-xs font-medium mb-1" for="dr-notes">Notes / Preferred Timing</label>
              <input id="dr-notes" name="notes" class="ll-input" placeholder="e.g., Available after 6 PM on weekdays" />
            </div>
            <div class="sm:col-span-2 flex flex-wrap gap-5 pt-1">
              <label class="inline-flex items-center gap-2 text-xs sm:text-sm cursor-pointer">
                <input id="dr-emergency" name="emergency_available" type="checkbox" checked class="w-4 h-4" />
                Available for urgent emergency calls
              </label>
              <label class="inline-flex items-center gap-2 text-xs sm:text-sm cursor-pointer">
                <input id="dr-consent" type="checkbox" required class="w-4 h-4" />
                I confirm these details are accurate for donation matching *
              </label>
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-[var(--border)]">
            <button type="reset" class="ll-btn ll-btn-secondary">Clear</button>
            <button type="submit" class="ll-btn ll-pink-bg">Save Donor to Database</button>
          </div>
        </form>

        <!-- Live Eligibility Preview & Guide -->
        <aside class="space-y-4">
          <div id="dr-elig-preview" class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5 space-y-3"></div>
          <div class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5 space-y-2.5 text-xs leading-relaxed">
            <h3 class="ll-serif text-sm font-bold">Quick Eligibility Guide (India / NBTC)</h3>
            <ul class="space-y-1.5 text-[var(--muted-foreground)] list-disc pl-4">
              <li>Age between <strong class="text-[var(--foreground)]">18 and 65 years</strong></li>
              <li>Minimum weight <strong class="text-[var(--foreground)]">45 kg</strong> (350 ml) / 55 kg (450 ml)</li>
              <li>Minimum gap: <strong class="text-[var(--foreground)]">90 days (Men)</strong> / <strong class="text-[var(--foreground)]">120 days (Women)</strong></li>
              <li>Hemoglobin at least <strong class="text-[var(--foreground)]">12.5 g/dL</strong> at screening</li>
              <li>No recent Dengue (6 mo), Malaria (3 mo), Hepatitis, HIV, or insulin-dependent diabetes</li>
            </ul>
            <p class="pt-1 text-[var(--muted-foreground)]">Tip: Final screening is always completed by the blood bank medical officer before donation.</p>
          </div>
        </aside>
      </div>
    `;

    const form = document.getElementById('donor-reg-form');
    const locSel = document.getElementById('dr-locality');
    const pinInp = document.getElementById('dr-pincode');
    const condInp = document.getElementById('dr-conditions');

    locSel.addEventListener('change', () => {
      const opt = locSel.options[locSel.selectedIndex];
      if (opt && opt.dataset.pin) pinInp.value = opt.dataset.pin;
    });

    document.querySelectorAll('#dr-cond-chips button').forEach(btn => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.cond;
        if (val === 'None') {
          condInp.value = 'None';
        } else {
          const cur = condInp.value.trim();
          if (!cur || cur.toLowerCase() === 'none') condInp.value = val;
          else if (!cur.toLowerCase().includes(val.toLowerCase())) condInp.value = `${cur}, ${val}`;
        }
        updateLivePreview();
      });
    });

    function updateLivePreview() {
      const sample = {
        age: Number(form.age.value || 0),
        weight_kg: Number(form.weight_kg.value || 0),
        gender: form.gender.value,
        blood_group: form.blood_group.value,
        medical_conditions: form.medical_conditions.value || 'None',
        last_donated_date: form.last_donated_date.value || null,
        status: 'active'
      };
      const e = computeEligibility(sample);
      const openMatches = db.blood_requests.filter(r =>
        (r.status === 'open' || r.status === 'matched') &&
        getCompatibilityStats(r.blood_group).includes(sample.blood_group)
      ).length;

      document.getElementById('dr-elig-preview').innerHTML = `
        <div class="flex items-center justify-between gap-2">
          <h3 class="ll-serif text-sm font-bold">Live Eligibility Check</h3>
          ${bloodGroupBadge(sample.blood_group)}
        </div>
        <div>
          <span class="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${e.badgeClass}">${esc(e.label)}</span>
        </div>
        <ul class="text-xs text-[var(--muted-foreground)] space-y-1">
          ${e.reasons.map(r => `<li>• ${esc(r)}</li>`).join('')}
        </ul>
        <div class="pt-2.5 border-t border-[var(--border)] text-xs">
          <span class="text-[var(--muted-foreground)]">Current Bengaluru requests you could match: </span>
          <strong class="ll-text-brand tabular">${openMatches}</strong>
        </div>
      `;
    }

    ['input', 'change'].forEach(ev => form.addEventListener(ev, updateLivePreview));
    form.addEventListener('reset', () => setTimeout(updateLivePreview, 0));
    updateLivePreview();

    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const f = new FormData(form);
      const newDonor = {
        donor_id: nextId('donors'),
        full_name: String(f.get('full_name')).trim(),
        age: Number(f.get('age')),
        gender: String(f.get('gender')),
        blood_group: String(f.get('blood_group')),
        weight_kg: Number(f.get('weight_kg')),
        phone: String(f.get('phone')).trim(),
        email: String(f.get('email') || '').trim(),
        address_line: String(f.get('address_line')).trim(),
        locality: String(f.get('locality')),
        city: 'Bengaluru',
        pincode: String(f.get('pincode')).trim(),
        medical_conditions: String(f.get('medical_conditions') || 'None').trim() || 'None',
        medications: String(f.get('medications') || 'None').trim() || 'None',
        is_verified: false,
        emergency_available: Boolean(f.get('emergency_available')),
        last_donated_date: f.get('last_donated_date') ? String(f.get('last_donated_date')) : null,
        total_donations: f.get('last_donated_date') ? 1 : 0,
        status: 'active',
        notes: String(f.get('notes') || '').trim(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      const eCheck = computeEligibility(newDonor);
      if (eCheck.code === 'deferred') newDonor.status = 'deferred';

      db.donors.unshift(newDonor);
      logAudit('INSERT', 'donors', newDonor.donor_id, `Registered ${newDonor.full_name} (${newDonor.blood_group}, ${newDonor.locality})`);
      saveDB();
      showToast(`Registered ${newDonor.full_name} as Donor #LL-${String(newDonor.donor_id).padStart(4, '0')}`, 'success');
      state.selectedDonorId = newDonor.donor_id;
      state.donorSubTab = 'lookup';
      renderDonorView(document.getElementById('view-root'));
    });
  }

  function renderDonorLookupPanel(container) {
    const q = state.donorLookupQuery.trim().toLowerCase();
    const matches = db.donors.filter(d => {
      if (!q) return true;
      const idStr = `ll-${String(d.donor_id).padStart(4, '0')}`;
      return d.full_name.toLowerCase().includes(q)
        || d.phone.toLowerCase().includes(q)
        || d.locality.toLowerCase().includes(q)
        || idStr.includes(q)
        || String(d.donor_id) === q;
    }).slice(0, 12);

    const selected = db.donors.find(d => d.donor_id === state.selectedDonorId) || matches[0] || null;
    if (selected) state.selectedDonorId = selected.donor_id;

    container.innerHTML = `
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-3">
          <div>
            <h2 class="ll-serif text-sm font-bold">Find Your Donor Record</h2>
            <p class="text-xs text-[var(--muted-foreground)]">Search by name, phone, locality, or ID</p>
          </div>
          <input id="lookup-search" type="search" value="${esc(state.donorLookupQuery)}" class="ll-input" placeholder="e.g., Karthik, 98450, Jayanagar" />
          <div class="space-y-1.5 max-h-[420px] overflow-y-auto ll-scroll-thin pr-1">
            ${matches.length === 0 ? `<div class="text-xs text-[var(--muted-foreground)] py-6 text-center">No matching donors found.</div>` : matches.map(d => {
              const active = selected && selected.donor_id === d.donor_id;
              const e = computeEligibility(d);
              return `
                <button type="button" data-pick-donor="${d.donor_id}" class="w-full text-left rounded-lg border p-3 transition cursor-pointer ${active ? 'll-border-brand bg-[var(--background)] shadow-sm' : 'border-[var(--border)] hover:bg-[var(--background)]'}">
                  <div class="flex items-center justify-between gap-2">
                    <span class="font-semibold text-sm truncate">${esc(d.full_name)}</span>
                    ${bloodGroupBadge(d.blood_group)}
                  </div>
                  <div class="flex items-center justify-between gap-2 mt-1 text-xs text-[var(--muted-foreground)]">
                    <span class="truncate">${esc(d.locality)} · LL-${String(d.donor_id).padStart(4, '0')}</span>
                    <span class="font-semibold ${e.eligible ? 'll-text-eligible' : e.code === 'cooldown' ? 'll-text-cocoa' : 'll-text-brand'}">${esc(e.label)}</span>
                  </div>
                </button>
              `;
            }).join('')}
          </div>
        </div>

        <div class="lg:col-span-2" id="lookup-detail"></div>
      </div>
    `;

    const searchEl = document.getElementById('lookup-search');
    searchEl.addEventListener('input', (e) => {
      state.donorLookupQuery = e.target.value;
      const pos = e.target.selectionStart;
      renderDonorLookupPanel(container);
      const next = document.getElementById('lookup-search');
      next.focus();
      next.setSelectionRange(pos, pos);
    });

    container.querySelectorAll('[data-pick-donor]').forEach(btn => {
      btn.onclick = () => {
        state.selectedDonorId = Number(btn.dataset.pickDonor);
        renderDonorLookupPanel(container);
      };
    });

    const detail = document.getElementById('lookup-detail');
    if (!selected) {
      detail.innerHTML = `<div class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-8 text-center text-sm text-[var(--muted-foreground)]">Select a donor profile on the left to view, edit, or log a donation.</div>`;
      return;
    }
    const e = computeEligibility(selected);
    const logs = db.donation_logs.filter(l => l.donor_id === selected.donor_id).sort((a, b) => b.donation_date.localeCompare(a.donation_date));

    detail.innerHTML = `
      <div class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5 sm:p-6 space-y-5">
        <div class="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[var(--border)]">
          <div class="space-y-1">
            <div class="flex flex-wrap items-center gap-2">
              <h2 class="ll-serif text-lg font-bold">${esc(selected.full_name)}</h2>
              ${bloodGroupBadge(selected.blood_group)}
              <span class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${e.badgeClass}">${esc(e.label)}</span>
              ${selected.is_verified ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ll-info-soft">✓ Verified</span>` : ''}
            </div>
            <p class="text-xs text-[var(--muted-foreground)] font-mono">ID: LL-${String(selected.donor_id).padStart(4, '0')} · ${esc(selected.phone)} ${selected.email ? '· ' + esc(selected.email) : ''}</p>
          </div>
          <div class="flex flex-wrap gap-2">
            <button id="d-view-card" type="button" class="ll-btn ll-btn-secondary">Digital Card</button>
            <button id="d-log-don" type="button" class="ll-btn ll-pink-bg">Log Donation</button>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 text-sm">
          <div class="rounded-lg border border-[var(--border)] bg-[var(--background)] p-3">
            <div class="text-xs text-[var(--muted-foreground)]">Age / Gender / Weight</div>
            <div class="font-medium mt-0.5 tabular">${selected.age} yrs · ${esc(selected.gender)} · ${selected.weight_kg} kg</div>
          </div>
          <div class="rounded-lg border border-[var(--border)] bg-[var(--background)] p-3">
            <div class="text-xs text-[var(--muted-foreground)]">Last Donated</div>
            <div class="font-medium mt-0.5 tabular">${formatDate(selected.last_donated_date)}</div>
          </div>
          <div class="rounded-lg border border-[var(--border)] bg-[var(--background)] p-3">
            <div class="text-xs text-[var(--muted-foreground)]">Total Donations</div>
            <div class="font-medium mt-0.5 tabular">${selected.total_donations} donation(s)</div>
          </div>
          <div class="sm:col-span-2 rounded-lg border border-[var(--border)] bg-[var(--background)] p-3">
            <div class="text-xs text-[var(--muted-foreground)]">Address (Bengaluru)</div>
            <div class="font-medium mt-0.5">${esc(selected.address_line)}, ${esc(selected.locality)}, ${esc(selected.city)} - ${esc(selected.pincode)}</div>
          </div>
          <div class="rounded-lg border border-[var(--border)] bg-[var(--background)] p-3">
            <div class="text-xs text-[var(--muted-foreground)]">Emergency Calls</div>
            <div class="font-medium mt-0.5">${selected.emergency_available ? 'Yes · On Call' : 'Scheduled Only'}</div>
          </div>
          <div class="sm:col-span-2 rounded-lg border border-[var(--border)] bg-[var(--background)] p-3">
            <div class="text-xs text-[var(--muted-foreground)]">Medical Conditions / Diseases</div>
            <div class="font-medium mt-0.5">${esc(selected.medical_conditions)}</div>
          </div>
          <div class="rounded-lg border border-[var(--border)] bg-[var(--background)] p-3">
            <div class="text-xs text-[var(--muted-foreground)]">Medications</div>
            <div class="font-medium mt-0.5">${esc(selected.medications || 'None')}</div>
          </div>
        </div>

        <div class="text-xs text-[var(--muted-foreground)] rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2">
          <strong class="text-[var(--foreground)]">Eligibility note:</strong> ${esc(e.reasons.join(' · '))}
          ${selected.notes ? ` · <span>${esc(selected.notes)}</span>` : ''}
        </div>

        <!-- Donation History -->
        <div class="space-y-2">
          <h3 class="ll-serif text-sm font-bold">Donation History (${logs.length})</h3>
          ${logs.length === 0 ? `<p class="text-xs text-[var(--muted-foreground)]">No logged donations yet.</p>` : `
            <div class="overflow-x-auto ll-scroll-thin rounded-lg border border-[var(--border)]">
              <table class="w-full text-xs text-left min-w-[440px]">
                <thead class="bg-[var(--background)] text-[var(--muted-foreground)] border-b border-[var(--border)]">
                  <tr>
                    <th class="px-3 py-2 font-semibold">Date</th>
                    <th class="px-3 py-2 font-semibold">Blood Bank / Hospital</th>
                    <th class="px-3 py-2 font-semibold">Component</th>
                    <th class="px-3 py-2 font-semibold">Volume</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-[var(--border)]">
                  ${logs.map(l => `
                    <tr>
                      <td class="px-3 py-2 tabular font-medium">${formatDate(l.donation_date)}</td>
                      <td class="px-3 py-2">${esc(l.blood_bank_name)}</td>
                      <td class="px-3 py-2">${esc(l.component)}</td>
                      <td class="px-3 py-2 tabular">${l.units_ml} ml</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--border)]">
          <button id="d-delete-self" type="button" class="ll-btn border ll-pink-soft">Remove Profile</button>
          <button id="d-edit-self" type="button" class="ll-btn ll-btn-secondary">Modify Details</button>
        </div>
      </div>
    `;

    document.getElementById('d-view-card').onclick = () => openDonorCardModal(selected);
    document.getElementById('d-log-don').onclick = () => openLogDonationModal(selected.donor_id);
    document.getElementById('d-edit-self').onclick = () => openDonorFormModal(selected);
    document.getElementById('d-delete-self').onclick = () => deleteDonorFlow(selected);
  }

  /* ------------------------------------------------------------------
     INTERFACE 2: REQUEST BLOOD PAGE
  ------------------------------------------------------------------ */
  function renderRequestView(root) {
    const mf = state.requestMatchFilter;
    const compatGroups = getCompatibilityStats(mf.blood_group);
    const rankedMatches = db.donors
      .map(d => scoreDonorMatch(d, mf.blood_group, mf.locality, ''))
      .filter(Boolean)
      .filter(m => mf.showIneligible || m.elig.eligible)
      .sort((a, b) => b.score - a.score);

    const rf = state.requestListFilter;
    const filteredRequests = db.blood_requests
      .filter(r => {
        if (rf.status === 'active_all') return r.status === 'open' || r.status === 'matched';
        if (rf.status !== 'all') return r.status === rf.status;
        return true;
      })
      .filter(r => rf.urgency === 'all' || r.urgency === rf.urgency)
      .filter(r => rf.blood_group === 'all' || r.blood_group === rf.blood_group)
      .sort((a, b) => {
        const ord = { critical: 0, urgent: 1, routine: 2 };
        return (ord[a.urgency] ?? 3) - (ord[b.urgency] ?? 3) || a.required_by_date.localeCompare(b.required_by_date);
      });

    root.innerHTML = `
      <div class="space-y-5">
        <!-- Header -->
        <section class="rounded-lg border border-[var(--border)] bg-[var(--card)] p-5 sm:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div class="space-y-1.5 max-w-2xl">
            <h1 class="text-xl sm:text-2xl font-bold tracking-tight">Request Blood &amp; Match Donors</h1>
            <p class="text-sm text-[var(--muted-foreground)] leading-relaxed">
              Post an urgent hospital request or immediately search compatible Bengaluru donors ranked by ABO/Rh match, locality zone proximity, eligibility, and emergency availability.
            </p>
          </div>
          <div class="flex flex-wrap gap-2 shrink-0">
            <button id="req-compat-btn" type="button" class="ll-btn ll-btn-secondary">Compatibility Chart</button>
            <button id="req-new-btn" type="button" class="ll-btn ll-pink-bg">+ New Blood Request</button>
          </div>
        </section>

        <!-- Live Compatible Donor Matcher -->
        <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--border)]">
            <div>
              <h2 class="ll-serif text-base font-bold">Live Compatible Donor Matcher</h2>
              <p class="text-xs text-[var(--muted-foreground)]">
                Accepts: ${compatGroups.map(g => `<strong class="text-[var(--foreground)]">${g}</strong>`).join(', ')}
                ${state.activeMatchRequestId ? ` · Matching for Request #REQ-${String(state.activeMatchRequestId).padStart(3, '0')}` : ''}
              </p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <select id="match-bg" class="ll-input !w-auto font-semibold" aria-label="Needed blood group">
                ${BLOOD_GROUPS.map(g => `<option value="${g}" ${mf.blood_group === g ? 'selected' : ''}>Need: ${g}</option>`).join('')}
              </select>
              <select id="match-loc" class="ll-input !w-auto" aria-label="Hospital locality">
                ${LOCALITIES.map(l => `<option value="${esc(l.name)}" ${mf.locality === l.name ? 'selected' : ''}>${esc(l.name)} (${l.zone})</option>`).join('')}
              </select>
              <label class="inline-flex items-center gap-1.5 text-xs text-[var(--muted-foreground)] cursor-pointer">
                <input id="match-show-all" type="checkbox" ${mf.showIneligible ? 'checked' : ''} />
                Include cooldown/deferred
              </label>
            </div>
          </div>

          ${rankedMatches.length === 0 ? `
            <div class="py-8 text-center text-sm text-[var(--muted-foreground)]">
              No eligible compatible donors found for <strong>${esc(mf.blood_group)}</strong>. Try toggling "Include cooldown/deferred" or check partner blood banks.
            </div>
          ` : `
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              ${rankedMatches.map(m => `
                <article class="rounded-lg border border-[var(--border)] bg-[var(--background)] p-4 flex flex-col justify-between gap-3">
                  <div class="space-y-2">
                    <div class="flex items-start justify-between gap-2">
                      <div class="min-w-0">
                        <div class="font-semibold text-sm truncate flex items-center gap-1.5">
                          ${esc(m.donor.full_name)}
                          ${m.donor.is_verified ? '<span class="ll-text-plum" title="Verified">✓</span>' : ''}
                        </div>
                        <div class="text-xs text-[var(--muted-foreground)] truncate">${esc(m.donor.locality)} · ${esc(m.donor.pincode)}</div>
                      </div>
                      ${bloodGroupBadge(m.donor.blood_group)}
                    </div>
                    <div class="flex flex-wrap gap-1.5">
                      <span class="px-2 py-0.5 rounded-full text-xs font-medium border ${m.elig.badgeClass}">${esc(m.elig.label)}</span>
                      <span class="px-2 py-0.5 rounded-full text-xs font-medium border ${m.exact ? 'll-info-soft' : 'll-neutral-soft'}">${m.exact ? 'Exact Match' : 'Compatible'}</span>
                      <span class="px-2 py-0.5 rounded-full text-xs border ll-neutral-soft">${esc(m.proximityLabel)}</span>
                    </div>
                    <div class="text-xs text-[var(--muted-foreground)]">
                      Phone: <span class="font-mono text-[var(--foreground)]">${esc(m.donor.phone)}</span><br/>
                      Last donated: <span class="tabular">${formatDate(m.donor.last_donated_date)}</span>
                      ${m.donor.emergency_available ? ' · <span class="ll-text-eligible font-semibold">On-call</span>' : ''}
                    </div>
                  </div>
                  <div class="flex items-center gap-2 pt-2 border-t border-[var(--border)]">
                    <button type="button" data-copy-phone="${esc(m.donor.phone)}" class="ll-btn ll-btn-secondary flex-1 !py-1.5">Copy Phone</button>
                    <button type="button" data-assign-donor="${m.donor.donor_id}" class="ll-btn ll-pink-bg flex-1 !py-1.5">Log Match</button>
                  </div>
                </article>
              `).join('')}
            </div>
          `}
        </section>

        <!-- Active Blood Requests Board -->
        <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <h2 class="ll-serif text-base font-bold">Hospital Blood Requests (${filteredRequests.length})</h2>
            <div class="flex flex-wrap items-center gap-2">
              <select id="rl-status" class="ll-input !w-auto text-xs" aria-label="Filter by status">
                <option value="active_all" ${rf.status === 'active_all' ? 'selected' : ''}>Active (Open + Matched)</option>
                <option value="open" ${rf.status === 'open' ? 'selected' : ''}>Open Only</option>
                <option value="matched" ${rf.status === 'matched' ? 'selected' : ''}>Matched</option>
                <option value="fulfilled" ${rf.status === 'fulfilled' ? 'selected' : ''}>Fulfilled</option>
                <option value="all" ${rf.status === 'all' ? 'selected' : ''}>All Statuses</option>
              </select>
              <select id="rl-urgency" class="ll-input !w-auto text-xs" aria-label="Filter by urgency">
                <option value="all" ${rf.urgency === 'all' ? 'selected' : ''}>All Urgency</option>
                <option value="critical" ${rf.urgency === 'critical' ? 'selected' : ''}>Critical</option>
                <option value="urgent" ${rf.urgency === 'urgent' ? 'selected' : ''}>Urgent</option>
                <option value="routine" ${rf.urgency === 'routine' ? 'selected' : ''}>Routine</option>
              </select>
              <select id="rl-bg" class="ll-input !w-auto text-xs" aria-label="Filter by blood group">
                <option value="all" ${rf.blood_group === 'all' ? 'selected' : ''}>All Groups</option>
                ${BLOOD_GROUPS.map(g => `<option value="${g}" ${rf.blood_group === g ? 'selected' : ''}>${g}</option>`).join('')}
              </select>
            </div>
          </div>

          ${filteredRequests.length === 0 ? `<p class="text-sm text-[var(--muted-foreground)] py-6 text-center">No requests match these filters.</p>` : `
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              ${filteredRequests.map(r => {
                const pct = Math.min(100, Math.round(((r.units_fulfilled || 0) / Math.max(1, r.units_needed)) * 100));
                const isFocused = state.activeMatchRequestId === r.request_id;
                return `
                  <article class="rounded-lg border ${isFocused ? 'll-border-brand shadow-sm' : 'border-[var(--border)]'} bg-[var(--background)] p-4 space-y-3">
                    <div class="flex items-start justify-between gap-2">
                      <div class="min-w-0">
                        <div class="flex flex-wrap items-center gap-2">
                          <span class="font-semibold text-sm">${esc(r.patient_name)}</span>
                          ${urgencyBadge(r.urgency)}
                          ${statusBadge(r.status)}
                        </div>
                        <div class="text-xs text-[var(--muted-foreground)] mt-0.5">${esc(r.hospital_name)} · ${esc(r.locality)}</div>
                      </div>
                      ${bloodGroupBadge(r.blood_group)}
                    </div>
                    <div class="text-xs text-[var(--muted-foreground)] space-y-1">
                      <div>Reason: <span class="text-[var(--foreground)]">${esc(r.reason)}</span></div>
                      <div>Contact: <span class="text-[var(--foreground)]">${esc(r.contact_person)}</span> (<span class="font-mono">${esc(r.contact_phone)}</span>) · By <span class="tabular font-medium text-[var(--foreground)]">${formatDate(r.required_by_date)}</span></div>
                    </div>
                    <div class="space-y-1">
                      <div class="flex items-center justify-between text-xs tabular">
                        <span class="text-[var(--muted-foreground)]">Fulfillment</span>
                        <span class="font-semibold">${r.units_fulfilled || 0} / ${r.units_needed} units</span>
                      </div>
                      <div class="h-2 rounded-full bg-[var(--card)] border border-[var(--border)] overflow-hidden">
                        <div class="h-full rounded-full ${r.status === 'fulfilled' ? 'll-bg-eligible' : 'll-bg-brand'}" style="width:${pct}%"></div>
                      </div>
                    </div>
                    <div class="flex flex-wrap gap-2 pt-2 border-t border-[var(--border)]">
                      <button type="button" data-match-req="${r.request_id}" class="ll-btn ll-btn-secondary !py-1.5">Find Donors</button>
                      <button type="button" data-share-req="${r.request_id}" class="ll-btn ll-btn-secondary !py-1.5">Copy Appeal</button>
                      <button type="button" data-edit-req="${r.request_id}" class="ll-btn ll-btn-ghost !py-1.5">Edit</button>
                    </div>
                  </article>
                `;
              }).join('')}
            </div>
          `}
        </section>
      </div>
    `;

    document.getElementById('req-compat-btn').onclick = openCompatibilityModal;
    document.getElementById('req-new-btn').onclick = () => openRequestFormModal(null);

    document.getElementById('match-bg').onchange = (e) => {
      state.requestMatchFilter.blood_group = e.target.value;
      state.activeMatchRequestId = null;
      renderRequestView(root);
    };
    document.getElementById('match-loc').onchange = (e) => {
      state.requestMatchFilter.locality = e.target.value;
      renderRequestView(root);
    };
    document.getElementById('match-show-all').onchange = (e) => {
      state.requestMatchFilter.showIneligible = e.target.checked;
      renderRequestView(root);
    };

    document.getElementById('rl-status').onchange = (e) => { state.requestListFilter.status = e.target.value; renderRequestView(root); };
    document.getElementById('rl-urgency').onchange = (e) => { state.requestListFilter.urgency = e.target.value; renderRequestView(root); };
    document.getElementById('rl-bg').onchange = (e) => { state.requestListFilter.blood_group = e.target.value; renderRequestView(root); };

    root.querySelectorAll('[data-copy-phone]').forEach(btn => {
      btn.onclick = () => copyText(btn.dataset.copyPhone, `Copied ${btn.dataset.copyPhone}`);
    });

    root.querySelectorAll('[data-assign-donor]').forEach(btn => {
      btn.onclick = () => {
        const donorId = Number(btn.dataset.assignDonor);
        openLogDonationModal(donorId, state.activeMatchRequestId);
      };
    });

    root.querySelectorAll('[data-match-req]').forEach(btn => {
      btn.onclick = () => {
        const req = db.blood_requests.find(x => x.request_id === Number(btn.dataset.matchReq));
        if (!req) return;
        state.activeMatchRequestId = req.request_id;
        state.requestMatchFilter.blood_group = req.blood_group;
        state.requestMatchFilter.locality = req.locality;
        renderRequestView(root);
        window.scrollTo({ top: 120, behavior: 'smooth' });
        showToast(`Showing compatible donors for ${req.patient_name} (${req.blood_group})`, 'info');
      };
    });

    root.querySelectorAll('[data-share-req]').forEach(btn => {
      btn.onclick = () => {
        const req = db.blood_requests.find(x => x.request_id === Number(btn.dataset.shareReq));
        if (!req) return;
        const appeal =
          `URGENT BLOOD NEEDED (${req.urgency.toUpperCase()}) — LifeLink Bengaluru\n` +
          `Patient: ${req.patient_name}\n` +
          `Blood Group: ${req.blood_group} (${Math.max(1, req.units_needed - (req.units_fulfilled || 0))} unit(s) needed)\n` +
          `Hospital: ${req.hospital_name}, ${req.locality} - ${req.pincode}\n` +
          `Required by: ${formatDate(req.required_by_date)}\n` +
          `Reason: ${req.reason}\n` +
          `Contact: ${req.contact_person} (${req.contact_phone})\n` +
          `Ref: #REQ-${String(req.request_id).padStart(3, '0')}`;
        copyText(appeal, 'WhatsApp / SMS appeal copied!');
      };
    });

    root.querySelectorAll('[data-edit-req]').forEach(btn => {
      btn.onclick = () => {
        const req = db.blood_requests.find(x => x.request_id === Number(btn.dataset.editReq));
        if (req) openRequestFormModal(req);
      };
    });
  }

  /* ------------------------------------------------------------------
     INTERFACE 3: ADMIN CONSOLE (LifeLink Employees Only)
  ------------------------------------------------------------------ */
  function renderAdminView(root) {
    const inv = computeInventory();
    const eligibleTotal = db.donors.filter(d => computeEligibility(d).eligible).length;
    const cooldownTotal = db.donors.filter(d => computeEligibility(d).code === 'cooldown').length;
    const deferredTotal = db.donors.filter(d => computeEligibility(d).code === 'deferred').length;
    const criticalOpen = db.blood_requests.filter(r => r.urgency === 'critical' && (r.status === 'open' || r.status === 'matched')).length;

    root.innerHTML = `
      <div class="space-y-5">
        <!-- Admin Header -->
        <section class="rounded-lg border border-[var(--border)] bg-[var(--card)] p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h1 class="text-xl sm:text-2xl font-bold tracking-tight">Admin Console &amp; Database Manager</h1>
            <p class="text-sm text-[var(--muted-foreground)]">Insert, modify, delete, and inspect all relational tables, eligibility states, donation logs, and SQL backups.</p>
          </div>
          <div class="flex flex-wrap gap-2">
            <button id="adm-export-sql" type="button" class="ll-btn ll-btn-secondary">Export .SQL</button>
            <button id="adm-export-csv" type="button" class="ll-btn ll-btn-secondary">Export Donors CSV</button>
            <button id="adm-add-donor" type="button" class="ll-btn ll-pink-bg">+ Add Donor</button>
          </div>
        </section>

        <!-- KPIs -->
        <div class="grid grid-cols-2 md:grid-cols-5 gap-3">
          <div class="rounded-lg border border-[var(--border)] bg-[var(--card)] p-3.5">
            <div class="text-xs text-[var(--muted-foreground)]">Total Donors</div>
            <div class="text-2xl font-bold tabular mt-0.5">${db.donors.length}</div>
          </div>
          <div class="rounded-lg border border-[var(--border)] bg-[var(--card)] p-3.5">
            <div class="text-xs text-[var(--muted-foreground)]">Eligible Now</div>
            <div class="text-2xl font-bold tabular mt-0.5 ll-text-eligible">${eligibleTotal}</div>
          </div>
          <div class="rounded-lg border border-[var(--border)] bg-[var(--card)] p-3.5">
            <div class="text-xs text-[var(--muted-foreground)]">Cooldown / Deferred</div>
            <div class="text-2xl font-bold tabular mt-0.5 ll-text-cocoa">${cooldownTotal} <span class="text-sm text-[var(--muted-foreground)]">/ ${deferredTotal}</span></div>
          </div>
          <div class="rounded-lg border border-[var(--border)] bg-[var(--card)] p-3.5">
            <div class="text-xs text-[var(--muted-foreground)]">Open Requests</div>
            <div class="text-2xl font-bold tabular mt-0.5">${getOpenRequestCount()} <span class="text-xs ll-text-brand font-semibold">(${criticalOpen} crit)</span></div>
          </div>
          <div class="col-span-2 md:col-span-1 rounded-lg border border-[var(--border)] bg-[var(--card)] p-3.5">
            <div class="text-xs text-[var(--muted-foreground)]">Donations Logged</div>
            <div class="text-2xl font-bold tabular mt-0.5">${db.donation_logs.length}</div>
          </div>
        </div>

        <!-- Inventory Chart (Espresso Brown / Warm Cocoa / Bougainvillea Pink) -->
        <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="ll-serif text-sm font-bold">Blood Group Inventory (Bengaluru Pool)</h2>
            <div class="flex items-center gap-4 text-xs text-[var(--muted-foreground)]">
              <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-sm ll-bg-eligible"></span>Eligible</span>
              <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-sm ll-bg-cocoa"></span>Cooldown</span>
              <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-sm ll-bg-brand"></span>Deferred</span>
            </div>
          </div>
          ${renderInventorySVG(inv)}
        </section>

        <!-- Admin Sub-Tabs -->
        <div class="flex items-center gap-1.5 overflow-x-auto ll-scroll-thin pb-1 border-b border-[var(--border)]">
          ${[
            ['donors', `Donors (${db.donors.length})`],
            ['requests', `Requests (${db.blood_requests.length})`],
            ['logs', `Donation Logs (${db.donation_logs.length})`],
            ['banks', `Blood Banks (${db.blood_banks.length})`],
            ['database', 'DB Schema, SQL & Audit']
          ].map(([id, label]) => `
            <button type="button" data-adm-tab="${id}" class="ll-btn border-0 border-b-2 rounded-none !px-2.5 !py-2 ${state.adminTab === id ? 'll-tab-active' : 'border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]'}">${esc(label)}</button>
          `).join('')}
        </div>

        <div id="admin-tab-body"></div>
      </div>
    `;

    document.getElementById('adm-export-sql').onclick = downloadSQL;
    document.getElementById('adm-export-csv').onclick = () => downloadCSV('donors');
    document.getElementById('adm-add-donor').onclick = () => openDonorFormModal(null);

    root.querySelectorAll('[data-adm-tab]').forEach(btn => {
      btn.onclick = () => { state.adminTab = btn.dataset.admTab; renderAdminView(root); };
    });

    const body = document.getElementById('admin-tab-body');
    if (state.adminTab === 'donors') renderAdminDonorsTable(body);
    else if (state.adminTab === 'requests') renderAdminRequestsTable(body);
    else if (state.adminTab === 'logs') renderAdminLogsTable(body);
    else if (state.adminTab === 'banks') renderAdminBanksTable(body);
    else renderAdminDatabaseInspector(body);
  }

  function renderInventorySVG(inv) {
    const maxTotal = Math.max(4, ...BLOOD_GROUPS.map(g => inv[g].total));
    const W = 720, H = 175, padL = 28, padB = 34, padT = 18;
    const chartH = H - padT - padB;
    const slot = (W - padL - 12) / BLOOD_GROUPS.length;
    const barW = Math.min(46, slot * 0.56);

    const bars = BLOOD_GROUPS.map((g, i) => {
      const item = inv[g];
      const x = padL + i * slot + (slot - barW) / 2;
      const hElig = (item.eligible / maxTotal) * chartH;
      const hCool = (item.cooldown / maxTotal) * chartH;
      const hDef = ((item.deferred + item.inactive) / maxTotal) * chartH;

      const yElig = padT + chartH - hElig;
      const yCool = yElig - hCool;
      const yDef = yCool - hDef;
      const totalY = yDef - 6;

      return `
        <g>
          <rect x="${x}" y="${yElig}" width="${barW}" height="${hElig}" rx="3" fill="#38180A"><title>${g}: ${item.eligible} eligible</title></rect>
          <rect x="${x}" y="${yCool}" width="${barW}" height="${hCool}" rx="2" fill="#8E4C2E"><title>${g}: ${item.cooldown} on cooldown</title></rect>
          <rect x="${x}" y="${yDef}" width="${barW}" height="${hDef}" rx="2" fill="#D8389A"><title>${g}: ${item.deferred + item.inactive} deferred/inactive</title></rect>
          <text x="${x + barW / 2}" y="${Math.max(12, totalY)}" text-anchor="middle" font-size="12" font-weight="600" fill="#38180A">${item.eligible}/${item.total}</text>
          <text x="${x + barW / 2}" y="${H - 12}" text-anchor="middle" font-size="12" font-weight="700" fill="${g.endsWith('-') ? '#9E1C6B' : '#624234'}">${g}</text>
        </g>
      `;
    }).join('');

    return `
      <div class="w-full overflow-x-auto ll-scroll-thin">
        <svg viewBox="0 0 ${W} ${H}" class="w-full min-w-[460px] max-h-[210px]" role="img" aria-label="Blood group availability bar chart showing eligible over total donors">
          <line x1="${padL}" y1="${padT + chartH}" x2="${W - 8}" y2="${padT + chartH}" stroke="#D2C8BE" stroke-width="1" />
          <line x1="${padL}" y1="${padT + chartH / 2}" x2="${W - 8}" y2="${padT + chartH / 2}" stroke="#D2C8BE" stroke-dasharray="4 4" stroke-width="1" opacity="0.65" />
          ${bars}
        </svg>
      </div>
    `;
  }

  function renderAdminDonorsTable(container) {
    const f = state.adminDonorFilter;
    const q = f.search.trim().toLowerCase();
    const rows = db.donors
      .map(d => ({ d, e: computeEligibility(d) }))
      .filter(({ d }) => {
        if (!q) return true;
        return d.full_name.toLowerCase().includes(q)
          || d.locality.toLowerCase().includes(q)
          || d.pincode.includes(q)
          || d.phone.toLowerCase().includes(q)
          || d.medical_conditions.toLowerCase().includes(q)
          || `ll-${String(d.donor_id).padStart(4, '0')}`.includes(q);
      })
      .filter(({ d }) => f.blood_group === 'all' || d.blood_group === f.blood_group)
      .filter(({ d }) => f.locality === 'all' || d.locality === f.locality)
      .filter(({ e }) => f.eligibility === 'all' || e.code === f.eligibility)
      .sort((a, b) => {
        const dir = f.sortDir === 'asc' ? 1 : -1;
        const k = f.sortBy;
        if (k === 'donor_id' || k === 'age' || k === 'total_donations') return ((a.d[k] || 0) - (b.d[k] || 0)) * dir;
        if (k === 'last_donated_date') return String(a.d[k] || '0000').localeCompare(String(b.d[k] || '0000')) * dir;
        return String(a.d[k] || '').localeCompare(String(b.d[k] || '')) * dir;
      });

    const sortArrow = (k) => f.sortBy === k ? (f.sortDir === 'asc' ? ' ↑' : ' ↓') : '';

    container.innerHTML = `
      <div class="rounded-xl border border-[var(--border)] bg-[var(--card)] overflow-hidden">
        <div class="p-4 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2.5">
          <input id="ad-search" type="search" value="${esc(f.search)}" class="ll-input sm:!w-64" placeholder="Search name, locality, disease, phone..." />
          <div class="flex flex-wrap items-center gap-2">
            <select id="ad-bg" class="ll-input !w-auto text-xs">
              <option value="all">All Groups</option>
              ${BLOOD_GROUPS.map(g => `<option value="${g}" ${f.blood_group === g ? 'selected' : ''}>${g}</option>`).join('')}
            </select>
            <select id="ad-loc" class="ll-input !w-auto text-xs">
              <option value="all">All Localities</option>
              ${LOCALITIES.map(l => `<option value="${esc(l.name)}" ${f.locality === l.name ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}
            </select>
            <select id="ad-elig" class="ll-input !w-auto text-xs">
              <option value="all" ${f.eligibility === 'all' ? 'selected' : ''}>All Statuses</option>
              <option value="eligible" ${f.eligibility === 'eligible' ? 'selected' : ''}>Eligible Now</option>
              <option value="cooldown" ${f.eligibility === 'cooldown' ? 'selected' : ''}>Cooldown</option>
              <option value="deferred" ${f.eligibility === 'deferred' ? 'selected' : ''}>Deferred</option>
              <option value="inactive" ${f.eligibility === 'inactive' ? 'selected' : ''}>Inactive</option>
            </select>
            <span class="text-xs text-[var(--muted-foreground)] tabular">${rows.length} rows</span>
          </div>
        </div>

        <div class="overflow-x-auto ll-scroll-thin">
          <table class="w-full text-xs text-left min-w-[920px]">
            <thead class="bg-[var(--background)] text-[var(--muted-foreground)] border-b border-[var(--border)]">
              <tr>
                <th class="px-3.5 py-2.5 font-semibold cursor-pointer hover:text-[var(--foreground)]" data-sort="donor_id">ID${sortArrow('donor_id')}</th>
                <th class="px-3.5 py-2.5 font-semibold cursor-pointer hover:text-[var(--foreground)]" data-sort="full_name">Donor${sortArrow('full_name')}</th>
                <th class="px-3.5 py-2.5 font-semibold cursor-pointer hover:text-[var(--foreground)]" data-sort="blood_group">Group${sortArrow('blood_group')}</th>
                <th class="px-3.5 py-2.5 font-semibold cursor-pointer hover:text-[var(--foreground)]" data-sort="age">Age/Wt${sortArrow('age')}</th>
                <th class="px-3.5 py-2.5 font-semibold cursor-pointer hover:text-[var(--foreground)]" data-sort="locality">Bengaluru Area${sortArrow('locality')}</th>
                <th class="px-3.5 py-2.5 font-semibold">Diseases / Conditions</th>
                <th class="px-3.5 py-2.5 font-semibold cursor-pointer hover:text-[var(--foreground)]" data-sort="last_donated_date">Last Donated${sortArrow('last_donated_date')}</th>
                <th class="px-3.5 py-2.5 font-semibold">Eligibility</th>
                <th class="px-3.5 py-2.5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[var(--border)]">
              ${rows.length === 0 ? `<tr><td colspan="9" class="px-4 py-8 text-center text-[var(--muted-foreground)]">No donors match the current filters.</td></tr>` : rows.map(({ d, e }) => `
                <tr class="hover:bg-[var(--background)]/70 transition">
                  <td class="px-3.5 py-2.5 font-mono text-[var(--muted-foreground)] tabular">#${d.donor_id}</td>
                  <td class="px-3.5 py-2.5">
                    <div class="font-semibold text-[var(--foreground)] flex items-center gap-1">
                      ${esc(d.full_name)}
                      ${d.is_verified ? '<span class="ll-text-plum" title="Verified">✓</span>' : ''}
                    </div>
                    <div class="text-[var(--muted-foreground)] font-mono">${esc(d.phone)}</div>
                  </td>
                  <td class="px-3.5 py-2.5">${bloodGroupBadge(d.blood_group)}</td>
                  <td class="px-3.5 py-2.5 tabular">${d.age}y · ${d.weight_kg}kg</td>
                  <td class="px-3.5 py-2.5">
                    <div>${esc(d.locality)}</div>
                    <div class="text-[var(--muted-foreground)] font-mono">${esc(d.pincode)}</div>
                  </td>
                  <td class="px-3.5 py-2.5 max-w-[180px] truncate" title="${esc(d.medical_conditions)}">${esc(d.medical_conditions)}</td>
                  <td class="px-3.5 py-2.5 tabular">
                    <div>${formatDate(d.last_donated_date)}</div>
                    <div class="text-[var(--muted-foreground)]">${d.total_donations} total</div>
                  </td>
                  <td class="px-3.5 py-2.5">
                    <span class="inline-flex px-2 py-0.5 rounded-full font-semibold border ${e.badgeClass}">${esc(e.label)}</span>
                  </td>
                  <td class="px-3.5 py-2.5 text-right whitespace-nowrap">
                    <button type="button" data-verify-d="${d.donor_id}" class="ll-btn ll-btn-ghost !px-2 !py-1" title="Toggle Verified">${d.is_verified ? 'Unverify' : 'Verify'}</button>
                    <button type="button" data-log-d="${d.donor_id}" class="ll-btn ll-btn-ghost !px-2 !py-1" title="Log Donation">Donate</button>
                    <button type="button" data-card-d="${d.donor_id}" class="ll-btn ll-btn-ghost !px-2 !py-1" title="View Card">Card</button>
                    <button type="button" data-edit-d="${d.donor_id}" class="ll-btn ll-btn-secondary !px-2 !py-1">Edit</button>
                    <button type="button" data-del-d="${d.donor_id}" class="ll-btn border ll-pink-soft !px-2 !py-1">Del</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    const sInput = document.getElementById('ad-search');
    sInput.oninput = (ev) => {
      f.search = ev.target.value;
      const pos = ev.target.selectionStart;
      renderAdminDonorsTable(container);
      const next = document.getElementById('ad-search');
      next.focus();
      next.setSelectionRange(pos, pos);
    };
    document.getElementById('ad-bg').onchange = (ev) => { f.blood_group = ev.target.value; renderAdminDonorsTable(container); };
    document.getElementById('ad-loc').onchange = (ev) => { f.locality = ev.target.value; renderAdminDonorsTable(container); };
    document.getElementById('ad-elig').onchange = (ev) => { f.eligibility = ev.target.value; renderAdminDonorsTable(container); };

    container.querySelectorAll('[data-sort]').forEach(th => {
      th.onclick = () => {
        const k = th.dataset.sort;
        if (f.sortBy === k) f.sortDir = f.sortDir === 'asc' ? 'desc' : 'asc';
        else { f.sortBy = k; f.sortDir = 'asc'; }
        renderAdminDonorsTable(container);
      };
    });

    container.querySelectorAll('[data-verify-d]').forEach(btn => {
      btn.onclick = () => {
        const d = db.donors.find(x => x.donor_id === Number(btn.dataset.verifyD));
        if (!d) return;
        d.is_verified = !d.is_verified;
        d.updated_at = new Date().toISOString();
        logAudit('UPDATE', 'donors', d.donor_id, `${d.is_verified ? 'Verified' : 'Unverified'} ${d.full_name}`);
        saveDB();
        showToast(`${d.full_name} marked ${d.is_verified ? 'verified' : 'unverified'}`, 'info');
        renderAdminDonorsTable(container);
      };
    });

    container.querySelectorAll('[data-log-d]').forEach(btn => btn.onclick = () => openLogDonationModal(Number(btn.dataset.logD)));
    container.querySelectorAll('[data-card-d]').forEach(btn => {
      btn.onclick = () => {
        const d = db.donors.find(x => x.donor_id === Number(btn.dataset.cardD));
        if (d) openDonorCardModal(d);
      };
    });
    container.querySelectorAll('[data-edit-d]').forEach(btn => {
      btn.onclick = () => {
        const d = db.donors.find(x => x.donor_id === Number(btn.dataset.editD));
        if (d) openDonorFormModal(d);
      };
    });
    container.querySelectorAll('[data-del-d]').forEach(btn => {
      btn.onclick = () => {
        const d = db.donors.find(x => x.donor_id === Number(btn.dataset.delD));
        if (d) deleteDonorFlow(d);
      };
    });
  }

  function renderAdminRequestsTable(container) {
    const f = state.adminRequestFilter;
    const q = f.search.trim().toLowerCase();
    const rows = db.blood_requests
      .filter(r => !q || r.patient_name.toLowerCase().includes(q) || r.hospital_name.toLowerCase().includes(q) || r.locality.toLowerCase().includes(q))
      .filter(r => f.status === 'all' || r.status === f.status)
      .sort((a, b) => b.request_id - a.request_id);

    container.innerHTML = `
      <div class="rounded-xl border border-[var(--border)] bg-[var(--card)] overflow-hidden">
        <div class="p-4 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2.5">
          <div class="flex flex-wrap items-center gap-2">
            <input id="ar-search" type="search" value="${esc(f.search)}" class="ll-input sm:!w-64" placeholder="Search patient, hospital, area..." />
            <select id="ar-status" class="ll-input !w-auto text-xs">
              <option value="all" ${f.status === 'all' ? 'selected' : ''}>All Statuses</option>
              <option value="open" ${f.status === 'open' ? 'selected' : ''}>Open</option>
              <option value="matched" ${f.status === 'matched' ? 'selected' : ''}>Matched</option>
              <option value="fulfilled" ${f.status === 'fulfilled' ? 'selected' : ''}>Fulfilled</option>
              <option value="cancelled" ${f.status === 'cancelled' ? 'selected' : ''}>Cancelled</option>
            </select>
          </div>
          <div class="flex gap-2">
            <button id="ar-export" type="button" class="ll-btn ll-btn-secondary">Export CSV</button>
            <button id="ar-new" type="button" class="ll-btn ll-pink-bg">+ New Request</button>
          </div>
        </div>
        <div class="overflow-x-auto ll-scroll-thin">
          <table class="w-full text-xs text-left min-w-[820px]">
            <thead class="bg-[var(--background)] text-[var(--muted-foreground)] border-b border-[var(--border)]">
              <tr>
                <th class="px-3.5 py-2.5 font-semibold">ID</th>
                <th class="px-3.5 py-2.5 font-semibold">Patient</th>
                <th class="px-3.5 py-2.5 font-semibold">Group</th>
                <th class="px-3.5 py-2.5 font-semibold">Units</th>
                <th class="px-3.5 py-2.5 font-semibold">Hospital</th>
                <th class="px-3.5 py-2.5 font-semibold">Urgency</th>
                <th class="px-3.5 py-2.5 font-semibold">Status</th>
                <th class="px-3.5 py-2.5 font-semibold">By Date</th>
                <th class="px-3.5 py-2.5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[var(--border)]">
              ${rows.map(r => `
                <tr class="hover:bg-[var(--background)]/70">
                  <td class="px-3.5 py-2.5 font-mono text-[var(--muted-foreground)]">#${r.request_id}</td>
                  <td class="px-3.5 py-2.5">
                    <div class="font-semibold">${esc(r.patient_name)}</div>
                    <div class="text-[var(--muted-foreground)]">${esc(r.contact_person)} · ${esc(r.contact_phone)}</div>
                  </td>
                  <td class="px-3.5 py-2.5">${bloodGroupBadge(r.blood_group)}</td>
                  <td class="px-3.5 py-2.5 tabular font-medium">${r.units_fulfilled || 0}/${r.units_needed}</td>
                  <td class="px-3.5 py-2.5">
                    <div>${esc(r.hospital_name)}</div>
                    <div class="text-[var(--muted-foreground)]">${esc(r.locality)} · ${esc(r.pincode)}</div>
                  </td>
                  <td class="px-3.5 py-2.5">${urgencyBadge(r.urgency)}</td>
                  <td class="px-3.5 py-2.5">${statusBadge(r.status)}</td>
                  <td class="px-3.5 py-2.5 tabular">${formatDate(r.required_by_date)}</td>
                  <td class="px-3.5 py-2.5 text-right whitespace-nowrap">
                    ${r.status !== 'fulfilled' ? `<button type="button" data-ful-r="${r.request_id}" class="ll-btn ll-btn-ghost !px-2 !py-1">Fulfill</button>` : ''}
                    <button type="button" data-edit-r="${r.request_id}" class="ll-btn ll-btn-secondary !px-2 !py-1">Edit</button>
                    <button type="button" data-del-r="${r.request_id}" class="ll-btn border ll-pink-soft !px-2 !py-1">Del</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    const sEl = document.getElementById('ar-search');
    sEl.oninput = (ev) => {
      f.search = ev.target.value;
      const pos = ev.target.selectionStart;
      renderAdminRequestsTable(container);
      const next = document.getElementById('ar-search');
      next.focus();
      next.setSelectionRange(pos, pos);
    };
    document.getElementById('ar-status').onchange = (ev) => { f.status = ev.target.value; renderAdminRequestsTable(container); };
    document.getElementById('ar-export').onclick = () => downloadCSV('blood_requests');
    document.getElementById('ar-new').onclick = () => openRequestFormModal(null);

    container.querySelectorAll('[data-ful-r]').forEach(btn => {
      btn.onclick = () => {
        const r = db.blood_requests.find(x => x.request_id === Number(btn.dataset.fulR));
        if (!r) return;
        r.status = 'fulfilled';
        r.units_fulfilled = r.units_needed;
        logAudit('UPDATE', 'blood_requests', r.request_id, `Marked request for ${r.patient_name} fulfilled`);
        saveDB();
        showToast(`Request #${r.request_id} marked fulfilled`, 'success');
        render();
      };
    });
    container.querySelectorAll('[data-edit-r]').forEach(btn => {
      btn.onclick = () => {
        const r = db.blood_requests.find(x => x.request_id === Number(btn.dataset.editR));
        if (r) openRequestFormModal(r);
      };
    });
    container.querySelectorAll('[data-del-r]').forEach(btn => {
      btn.onclick = () => {
        const r = db.blood_requests.find(x => x.request_id === Number(btn.dataset.delR));
        if (!r) return;
        openConfirmModal(
          `Delete Request #${r.request_id}?`,
          `Remove blood request for ${r.patient_name} (${r.blood_group}) at ${r.hospital_name}? Linked donation logs will keep their history with request_id set to NULL.`,
          'Delete Request',
          () => {
            db.blood_requests = db.blood_requests.filter(x => x.request_id !== r.request_id);
            db.donation_logs.forEach(l => { if (l.request_id === r.request_id) l.request_id = null; });
            logAudit('DELETE', 'blood_requests', r.request_id, `Deleted request for ${r.patient_name}`);
            saveDB();
            showToast(`Deleted request #${r.request_id}`, 'info');
            render();
          }
        );
      };
    });
  }

  function renderAdminLogsTable(container) {
    const sorted = [...db.donation_logs].sort((a, b) => b.donation_date.localeCompare(a.donation_date) || b.log_id - a.log_id);
    container.innerHTML = `
      <div class="rounded-xl border border-[var(--border)] bg-[var(--card)] overflow-hidden">
        <div class="p-4 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
          <div class="text-sm font-semibold">Donation Transactions (FK → donors, blood_requests)</div>
          <div class="flex gap-2">
            <button id="al-export" type="button" class="ll-btn ll-btn-secondary">Export CSV</button>
            <button id="al-new" type="button" class="ll-btn ll-pink-bg">+ Log Donation</button>
          </div>
        </div>
        <div class="overflow-x-auto ll-scroll-thin">
          <table class="w-full text-xs text-left min-w-[740px]">
            <thead class="bg-[var(--background)] text-[var(--muted-foreground)] border-b border-[var(--border)]">
              <tr>
                <th class="px-3.5 py-2.5 font-semibold">Log ID</th>
                <th class="px-3.5 py-2.5 font-semibold">Date</th>
                <th class="px-3.5 py-2.5 font-semibold">Donor</th>
                <th class="px-3.5 py-2.5 font-semibold">Component</th>
                <th class="px-3.5 py-2.5 font-semibold">Volume</th>
                <th class="px-3.5 py-2.5 font-semibold">Blood Bank / Hospital</th>
                <th class="px-3.5 py-2.5 font-semibold">Linked Request</th>
                <th class="px-3.5 py-2.5 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[var(--border)]">
              ${sorted.map(l => {
                const donor = db.donors.find(d => d.donor_id === l.donor_id);
                return `
                  <tr class="hover:bg-[var(--background)]/70">
                    <td class="px-3.5 py-2.5 font-mono text-[var(--muted-foreground)]">#${l.log_id}</td>
                    <td class="px-3.5 py-2.5 tabular font-medium">${formatDate(l.donation_date)}</td>
                    <td class="px-3.5 py-2.5">${donor ? `${esc(donor.full_name)} ${bloodGroupBadge(donor.blood_group)}` : `<span class="text-[var(--muted-foreground)]">Donor #${l.donor_id}</span>`}</td>
                    <td class="px-3.5 py-2.5">${esc(l.component)}</td>
                    <td class="px-3.5 py-2.5 tabular">${l.units_ml} ml</td>
                    <td class="px-3.5 py-2.5">${esc(l.blood_bank_name)}</td>
                    <td class="px-3.5 py-2.5 font-mono">${l.request_id ? `#REQ-${String(l.request_id).padStart(3, '0')}` : '—'}</td>
                    <td class="px-3.5 py-2.5 text-right">
                      <button type="button" data-del-log="${l.log_id}" class="ll-btn border ll-pink-soft !px-2 !py-1">Del</button>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    document.getElementById('al-export').onclick = () => downloadCSV('donation_logs');
    document.getElementById('al-new').onclick = () => openLogDonationModal(db.donors[0]?.donor_id || null);
    container.querySelectorAll('[data-del-log]').forEach(btn => {
      btn.onclick = () => {
        const log = db.donation_logs.find(x => x.log_id === Number(btn.dataset.delLog));
        if (!log) return;
        openConfirmModal(
          `Delete Donation Log #${log.log_id}?`,
          `Remove donation record from ${formatDate(log.donation_date)} at ${log.blood_bank_name}?`,
          'Delete Log',
          () => {
            db.donation_logs = db.donation_logs.filter(x => x.log_id !== log.log_id);
            logAudit('DELETE', 'donation_logs', log.log_id, `Removed donation log #${log.log_id}`);
            saveDB();
            showToast(`Deleted donation log #${log.log_id}`, 'info');
            render();
          }
        );
      };
    });
  }

  function renderAdminBanksTable(container) {
    container.innerHTML = `
      <div class="rounded-xl border border-[var(--border)] bg-[var(--card)] overflow-hidden">
        <div class="p-4 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
          <div class="text-sm font-semibold">Bengaluru Blood Banks Directory</div>
          <button id="ab-add" type="button" class="ll-btn ll-pink-bg">+ Add Blood Bank</button>
        </div>
        <div class="overflow-x-auto ll-scroll-thin">
          <table class="w-full text-xs text-left min-w-[700px]">
            <thead class="bg-[var(--background)] text-[var(--muted-foreground)] border-b border-[var(--border)]">
              <tr>
                <th class="px-3.5 py-2.5 font-semibold">ID</th>
                <th class="px-3.5 py-2.5 font-semibold">Name</th>
                <th class="px-3.5 py-2.5 font-semibold">Locality</th>
                <th class="px-3.5 py-2.5 font-semibold">Phone</th>
                <th class="px-3.5 py-2.5 font-semibold">Hours</th>
                <th class="px-3.5 py-2.5 font-semibold">Components</th>
                <th class="px-3.5 py-2.5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[var(--border)]">
              ${db.blood_banks.map(b => `
                <tr class="hover:bg-[var(--background)]/70">
                  <td class="px-3.5 py-2.5 font-mono text-[var(--muted-foreground)]">#${b.bank_id}</td>
                  <td class="px-3.5 py-2.5 font-semibold">${esc(b.name)}</td>
                  <td class="px-3.5 py-2.5">${esc(b.locality)} · ${esc(b.pincode)}</td>
                  <td class="px-3.5 py-2.5 font-mono">${esc(b.phone)}</td>
                  <td class="px-3.5 py-2.5">${esc(b.hours)}</td>
                  <td class="px-3.5 py-2.5">${esc(b.component_support)}</td>
                  <td class="px-3.5 py-2.5 text-right whitespace-nowrap">
                    <button type="button" data-edit-bank="${b.bank_id}" class="ll-btn ll-btn-secondary !px-2 !py-1">Edit</button>
                    <button type="button" data-del-bank="${b.bank_id}" class="ll-btn border ll-pink-soft !px-2 !py-1">Del</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    document.getElementById('ab-add').onclick = () => openBankFormModal(null);
    container.querySelectorAll('[data-edit-bank]').forEach(btn => {
      btn.onclick = () => {
        const b = db.blood_banks.find(x => x.bank_id === Number(btn.dataset.editBank));
        if (b) openBankFormModal(b);
      };
    });
    container.querySelectorAll('[data-del-bank]').forEach(btn => {
      btn.onclick = () => {
        const b = db.blood_banks.find(x => x.bank_id === Number(btn.dataset.delBank));
        if (!b) return;
        openConfirmModal(`Delete ${b.name}?`, 'Remove this blood centre from the directory?', 'Delete', () => {
          db.blood_banks = db.blood_banks.filter(x => x.bank_id !== b.bank_id);
          logAudit('DELETE', 'blood_banks', b.bank_id, `Removed ${b.name}`);
          saveDB();
          showToast(`Deleted ${b.name}`, 'info');
          render();
        });
      };
    });
  }

  function renderAdminDatabaseInspector(container) {
    const erSVG = `
      <div class="w-full overflow-x-auto ll-scroll-thin">
        <svg viewBox="0 0 820 265" class="w-full min-w-[660px]" role="img" aria-label="Relational Database Entity Relationship Diagram">
          <!-- FK lines -->
          <path d="M 215 95 L 285 95" stroke="#624234" stroke-width="1.5" fill="none" />
          <text x="249" y="88" font-size="12" fill="#624234" text-anchor="middle">1:N</text>

          <path d="M 525 95 L 455 95" stroke="#624234" stroke-width="1.5" fill="none" />
          <text x="490" y="88" font-size="12" fill="#624234" text-anchor="middle">0..1:N</text>

          <!-- Table: donors -->
          <rect x="15" y="16" width="200" height="228" rx="10" fill="#EBE7E2" stroke="#D2C8BE" stroke-width="1.5"/>
          <rect x="15" y="16" width="200" height="32" rx="10" fill="#38180A"/>
          <text x="115" y="37" font-size="12" font-weight="700" fill="#F7F4F0" text-anchor="middle">donors (${db.donors.length})</text>
          <g font-size="12" fill="#38180A" font-family="ui-monospace, monospace">
            <text x="27" y="68" font-weight="700">PK donor_id</text>
            <text x="27" y="87" fill="#624234">full_name, age, gender</text>
            <text x="27" y="106" fill="#624234">blood_group, weight_kg</text>
            <text x="27" y="125" fill="#624234">phone, email</text>
            <text x="27" y="144" fill="#624234">address_line, locality</text>
            <text x="27" y="163" fill="#624234">city, pincode</text>
            <text x="27" y="182" fill="#624234">medical_conditions</text>
            <text x="27" y="201" fill="#624234">last_donated_date</text>
            <text x="27" y="220" fill="#624234">is_verified, status</text>
          </g>

          <!-- Table: donation_logs -->
          <rect x="285" y="34" width="170" height="162" rx="10" fill="#EBE7E2" stroke="#D2C8BE" stroke-width="1.5"/>
          <rect x="285" y="34" width="170" height="32" rx="10" fill="#C42886"/>
          <text x="370" y="55" font-size="12" font-weight="700" fill="#F7F4F0" text-anchor="middle">donation_logs (${db.donation_logs.length})</text>
          <g font-size="12" fill="#38180A" font-family="ui-monospace, monospace">
            <text x="297" y="86" font-weight="700">PK log_id</text>
            <text x="297" y="105" fill="#9E1C6B">FK donor_id</text>
            <text x="297" y="124" fill="#9E1C6B">FK request_id (null)</text>
            <text x="297" y="143" fill="#624234">donation_date</text>
            <text x="297" y="162" fill="#624234">units_ml, component</text>
            <text x="297" y="181" fill="#624234">blood_bank_name</text>
          </g>

          <!-- Table: blood_requests -->
          <rect x="525" y="16" width="195" height="196" rx="10" fill="#EBE7E2" stroke="#D2C8BE" stroke-width="1.5"/>
          <rect x="525" y="16" width="195" height="32" rx="10" fill="#8E4C2E"/>
          <text x="622" y="37" font-size="12" font-weight="700" fill="#F7F4F0" text-anchor="middle">blood_requests (${db.blood_requests.length})</text>
          <g font-size="12" fill="#38180A" font-family="ui-monospace, monospace">
            <text x="537" y="68" font-weight="700">PK request_id</text>
            <text x="537" y="87" fill="#624234">patient_name</text>
            <text x="537" y="106" fill="#624234">blood_group, urgency</text>
            <text x="537" y="125" fill="#624234">units_needed/fulfilled</text>
            <text x="537" y="144" fill="#624234">hospital_name</text>
            <text x="537" y="163" fill="#624234">locality, pincode</text>
            <text x="537" y="182" fill="#624234">contact_phone</text>
            <text x="537" y="201" fill="#624234">status, required_by</text>
          </g>

          <!-- Small reference tables -->
          <rect x="285" y="208" width="170" height="44" rx="8" fill="#EBE7E2" stroke="#D2C8BE" stroke-width="1.2"/>
          <text x="370" y="234" font-size="12" font-weight="600" fill="#38180A" text-anchor="middle">audit_log (${db.audit_log.length} events)</text>

          <rect x="525" y="220" width="195" height="32" rx="8" fill="#EBE7E2" stroke="#D2C8BE" stroke-width="1.2"/>
          <text x="622" y="241" font-size="12" font-weight="600" fill="#38180A" text-anchor="middle">blood_banks (${db.blood_banks.length} sites)</text>
        </svg>
      </div>
    `;

    const presets = [
      { id: 'eligible_neg', label: 'Eligible Negative Groups', run: () => db.donors.filter(d => d.blood_group.endsWith('-') && computeEligibility(d).eligible).map(d => ({ ID: d.donor_id, Name: d.full_name, Group: d.blood_group, Locality: d.locality, Phone: d.phone })) },
      { id: 'critical_req', label: 'Critical Open Requests', run: () => db.blood_requests.filter(r => r.urgency === 'critical' && r.status !== 'fulfilled').map(r => ({ ID: r.request_id, Patient: r.patient_name, Group: r.blood_group, Hospital: r.hospital_name, Remaining: r.units_needed - (r.units_fulfilled || 0) })) },
      { id: 'medical_hold', label: 'Medical / Disease Flags', run: () => db.donors.filter(d => d.medical_conditions.toLowerCase() !== 'none').map(d => ({ ID: d.donor_id, Name: d.full_name, Group: d.blood_group, Condition: d.medical_conditions, Status: computeEligibility(d).label })) },
      { id: 'by_zone', label: 'Donors by Bengaluru Zone', run: () => {
        const m = {};
        db.donors.forEach(d => {
          const z = getZone(d.locality);
          m[z] = m[z] || { Zone: z, Total: 0, Eligible: 0 };
          m[z].Total++;
          if (computeEligibility(d).eligible) m[z].Eligible++;
        });
        return Object.values(m).sort((a, b) => b.Total - a.Total);
      }}
    ];

    const qRes = state.sqlQueryResult;

    container.innerHTML = `
      <div class="space-y-5">
        <!-- ER Schema -->
        <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="ll-serif text-base font-bold">Normalized Relational Schema (ER Diagram)</h2>
              <p class="text-xs text-[var(--muted-foreground)]">5 tables with primary/foreign key constraints, persisted automatically in <code class="font-mono">localStorage</code></p>
            </div>
            <div class="flex flex-wrap gap-2">
              <button id="db-exp-sql" type="button" class="ll-btn ll-pink-bg">Download SQL Dump</button>
              <button id="db-exp-json" type="button" class="ll-btn ll-btn-secondary">Backup JSON</button>
              <label class="ll-btn ll-btn-secondary cursor-pointer">
                Restore JSON
                <input id="db-imp-json" type="file" accept="application/json,.json" class="hidden" />
              </label>
              <button id="db-reset" type="button" class="ll-btn border ll-pink-soft">Reset Seed Data</button>
            </div>
          </div>
          ${erSVG}
        </section>

        <!-- Preset Queries -->
        <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5 space-y-3">
          <h2 class="ll-serif text-base font-bold">Saved Database Queries</h2>
          <div class="flex flex-wrap gap-2">
            ${presets.map(p => `<button type="button" data-preset="${p.id}" class="ll-btn ll-btn-secondary">${esc(p.label)}</button>`).join('')}
          </div>
          ${qRes ? `
            <div class="pt-2 space-y-2">
              <div class="flex items-center justify-between text-xs text-[var(--muted-foreground)]">
                <span class="font-semibold text-[var(--foreground)]">${esc(qRes.label)} (${qRes.rows.length} rows)</span>
                <button id="db-clear-q" type="button" class="underline cursor-pointer">Clear</button>
              </div>
              ${qRes.rows.length === 0 ? `<p class="text-xs text-[var(--muted-foreground)]">0 rows returned.</p>` : `
                <div class="overflow-x-auto ll-scroll-thin rounded-lg border border-[var(--border)]">
                  <table class="w-full text-xs text-left">
                    <thead class="bg-[var(--background)] text-[var(--muted-foreground)] border-b border-[var(--border)]">
                      <tr>${Object.keys(qRes.rows[0]).map(k => `<th class="px-3 py-2 font-semibold">${esc(k)}</th>`).join('')}</tr>
                    </thead>
                    <tbody class="divide-y divide-[var(--border)]">
                      ${qRes.rows.map(row => `<tr>${Object.values(row).map(v => `<td class="px-3 py-2">${esc(v)}</td>`).join('')}</tr>`).join('')}
                    </tbody>
                  </table>
                </div>
              `}
            </div>
          ` : `<p class="text-xs text-[var(--muted-foreground)]">Run a saved query above to inspect joined/aggregated slices of the database.</p>`}
        </section>

        <!-- Audit Log -->
        <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5 space-y-3">
          <h2 class="ll-serif text-base font-bold">Recent Transaction Audit Log (${db.audit_log.length})</h2>
          <div class="overflow-x-auto ll-scroll-thin rounded-lg border border-[var(--border)] max-h-[300px]">
            <table class="w-full text-xs text-left min-w-[600px]">
              <thead class="bg-[var(--background)] text-[var(--muted-foreground)] border-b border-[var(--border)] sticky top-0">
                <tr>
                  <th class="px-3 py-2 font-semibold">Time</th>
                  <th class="px-3 py-2 font-semibold">Action</th>
                  <th class="px-3 py-2 font-semibold">Table</th>
                  <th class="px-3 py-2 font-semibold">Summary</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[var(--border)]">
                ${db.audit_log.slice(0, 40).map(a => `
                  <tr>
                    <td class="px-3 py-2 tabular text-[var(--muted-foreground)] whitespace-nowrap">${formatDateTime(a.timestamp)}</td>
                    <td class="px-3 py-2"><span class="px-1.5 py-0.5 rounded font-mono font-semibold border ${a.action === 'DELETE' ? 'll-pink-soft' : a.action === 'INSERT' ? 'll-eligible-soft' : 'll-info-soft'}">${esc(a.action)}</span></td>
                    <td class="px-3 py-2 font-mono">${esc(a.table_name)} #${a.record_id ?? '—'}</td>
                    <td class="px-3 py-2">${esc(a.summary)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    `;

    document.getElementById('db-exp-sql').onclick = downloadSQL;
    document.getElementById('db-exp-json').onclick = downloadJSON;
    document.getElementById('db-imp-json').onchange = handleImportJSON;
    document.getElementById('db-reset').onclick = () => {
      openConfirmModal(
        'Reset Database to Bengaluru Seed Data?',
        'This replaces any added or edited records with the original 18 donors, 6 requests, 12 donation logs, and 5 blood banks.',
        'Reset Database',
        () => {
          db = createSeedData();
          logAudit('RESET', 'database', 0, 'Restored default Bengaluru sample dataset');
          saveDB();
          state.sqlQueryResult = null;
          showToast('Database restored to sample Bengaluru data', 'info');
          render();
        }
      );
    };

    container.querySelectorAll('[data-preset]').forEach(btn => {
      btn.onclick = () => {
        const p = presets.find(x => x.id === btn.dataset.preset);
        if (!p) return;
        state.sqlQueryResult = { label: p.label, rows: p.run() };
        renderAdminDatabaseInspector(container);
      };
    });
    const clearBtn = document.getElementById('db-clear-q');
    if (clearBtn) clearBtn.onclick = () => { state.sqlQueryResult = null; renderAdminDatabaseInspector(container); };
  }

  /* ------------------------------------------------------------------
     Modals: Add/Edit Donor, Delete Donor, Log Donation, Request Form,
             Bank Form, Digital Donor Card, Compatibility Matrix
  ------------------------------------------------------------------ */
  function deleteDonorFlow(donor) {
    const linked = db.donation_logs.filter(l => l.donor_id === donor.donor_id).length;
    openConfirmModal(
      `Delete Donor ${donor.full_name}?`,
      `This permanently removes Donor #LL-${String(donor.donor_id).padStart(4, '0')} (${donor.blood_group}, ${donor.locality})${linked ? ` and cascades removal of ${linked} linked donation log record(s)` : ''}.`,
      'Delete Donor',
      () => {
        db.donors = db.donors.filter(x => x.donor_id !== donor.donor_id);
        db.donation_logs = db.donation_logs.filter(l => l.donor_id !== donor.donor_id);
        if (state.selectedDonorId === donor.donor_id) state.selectedDonorId = null;
        logAudit('DELETE', 'donors', donor.donor_id, `Deleted donor ${donor.full_name} (${donor.blood_group})`);
        saveDB();
        showToast(`Deleted donor ${donor.full_name}`, 'info');
        render();
      }
    );
  }

  function openDonorFormModal(donor) {
    const isEdit = Boolean(donor);
    const d = donor || {
      full_name: '', age: 27, gender: 'Male', blood_group: 'O+', weight_kg: 65,
      phone: '+91 ', email: '', address_line: '', locality: 'Indiranagar', city: 'Bengaluru',
      pincode: '560038', medical_conditions: 'None', medications: 'None',
      is_verified: true, emergency_available: true, last_donated_date: '', total_donations: 0,
      status: 'active', notes: ''
    };

    openModal(`
      <form id="mf-donor" class="p-5 sm:p-6 space-y-4">
        <div class="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
          <h2 class="ll-serif text-lg font-bold">${isEdit ? `Modify Donor #${d.donor_id}` : 'Insert New Donor'}</h2>
          <button type="button" id="mf-close" class="ll-btn-ghost p-1 rounded-lg">✕</button>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div class="sm:col-span-2">
            <label class="block text-xs font-medium mb-1">Full Name *</label>
            <input name="full_name" required value="${esc(d.full_name)}" class="ll-input" />
          </div>
          <div>
            <label class="block text-xs font-medium mb-1">Age *</label>
            <input name="age" type="number" min="16" max="80" required value="${esc(d.age)}" class="ll-input tabular" />
          </div>
          <div>
            <label class="block text-xs font-medium mb-1">Gender *</label>
            <select name="gender" class="ll-input">
              ${['Male', 'Female', 'Other'].map(g => `<option ${d.gender === g ? 'selected' : ''}>${g}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs font-medium mb-1">Blood Group *</label>
            <select name="blood_group" class="ll-input font-semibold">
              ${BLOOD_GROUPS.map(g => `<option ${d.blood_group === g ? 'selected' : ''}>${g}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs font-medium mb-1">Weight (kg) *</label>
            <input name="weight_kg" type="number" min="30" max="200" required value="${esc(d.weight_kg)}" class="ll-input tabular" />
          </div>
          <div>
            <label class="block text-xs font-medium mb-1">Phone *</label>
            <input name="phone" required value="${esc(d.phone)}" class="ll-input tabular" />
          </div>
          <div>
            <label class="block text-xs font-medium mb-1">Email</label>
            <input name="email" type="email" value="${esc(d.email || '')}" class="ll-input" />
          </div>
          <div class="sm:col-span-2">
            <label class="block text-xs font-medium mb-1">Address *</label>
            <input name="address_line" required value="${esc(d.address_line)}" class="ll-input" />
          </div>
          <div>
            <label class="block text-xs font-medium mb-1">Locality *</label>
            <select name="locality" id="mf-d-loc" class="ll-input">
              ${LOCALITIES.map(l => `<option value="${esc(l.name)}" data-pin="${l.pincode}" ${d.locality === l.name ? 'selected' : ''}>${esc(l.name)} (${l.zone})</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs font-medium mb-1">Pincode *</label>
            <input name="pincode" id="mf-d-pin" required maxlength="6" value="${esc(d.pincode)}" class="ll-input font-mono tabular" />
          </div>
          <div>
            <label class="block text-xs font-medium mb-1">Last Donated Date</label>
            <input name="last_donated_date" type="date" max="${TODAY_ISO}" value="${esc(d.last_donated_date || '')}" class="ll-input tabular" />
          </div>
          <div>
            <label class="block text-xs font-medium mb-1">Account Status</label>
            <select name="status" class="ll-input">
              <option value="active" ${d.status === 'active' ? 'selected' : ''}>Active</option>
              <option value="deferred" ${d.status === 'deferred' ? 'selected' : ''}>Deferred (Medical)</option>
              <option value="inactive" ${d.status === 'inactive' ? 'selected' : ''}>Inactive</option>
            </select>
          </div>
          <div class="sm:col-span-2">
            <label class="block text-xs font-medium mb-1">Diseases / Medical Conditions</label>
            <input name="medical_conditions" value="${esc(d.medical_conditions)}" class="ll-input" />
          </div>
          <div>
            <label class="block text-xs font-medium mb-1">Medications</label>
            <input name="medications" value="${esc(d.medications || 'None')}" class="ll-input" />
          </div>
          <div>
            <label class="block text-xs font-medium mb-1">Total Donations</label>
            <input name="total_donations" type="number" min="0" value="${esc(d.total_donations || 0)}" class="ll-input tabular" />
          </div>
          <div class="sm:col-span-2">
            <label class="block text-xs font-medium mb-1">Notes</label>
            <input name="notes" value="${esc(d.notes || '')}" class="ll-input" />
          </div>
          <div class="sm:col-span-2 flex flex-wrap gap-5 pt-1">
            <label class="inline-flex items-center gap-2 text-xs sm:text-sm cursor-pointer">
              <input name="emergency_available" type="checkbox" ${d.emergency_available ? 'checked' : ''} class="w-4 h-4" />
              Emergency on-call
            </label>
            <label class="inline-flex items-center gap-2 text-xs sm:text-sm cursor-pointer">
              <input name="is_verified" type="checkbox" ${d.is_verified ? 'checked' : ''} class="w-4 h-4" />
              Verified donor
            </label>
          </div>
        </div>
        <div class="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
          <button type="button" id="mf-cancel" class="ll-btn ll-btn-secondary">Cancel</button>
          <button type="submit" class="ll-btn ll-pink-bg">${isEdit ? 'Save Changes' : 'Insert Donor'}</button>
        </div>
      </form>
    `);

    document.getElementById('mf-close').onclick = closeModal;
    document.getElementById('mf-cancel').onclick = closeModal;
    const locSel = document.getElementById('mf-d-loc');
    locSel.onchange = () => {
      const pin = locSel.options[locSel.selectedIndex]?.dataset?.pin;
      if (pin) document.getElementById('mf-d-pin').value = pin;
    };

    document.getElementById('mf-donor').onsubmit = (ev) => {
      ev.preventDefault();
      const f = new FormData(ev.target);
      const payload = {
        full_name: String(f.get('full_name')).trim(),
        age: Number(f.get('age')),
        gender: String(f.get('gender')),
        blood_group: String(f.get('blood_group')),
        weight_kg: Number(f.get('weight_kg')),
        phone: String(f.get('phone')).trim(),
        email: String(f.get('email') || '').trim(),
        address_line: String(f.get('address_line')).trim(),
        locality: String(f.get('locality')),
        city: 'Bengaluru',
        pincode: String(f.get('pincode')).trim(),
        medical_conditions: String(f.get('medical_conditions') || 'None').trim() || 'None',
        medications: String(f.get('medications') || 'None').trim() || 'None',
        is_verified: Boolean(f.get('is_verified')),
        emergency_available: Boolean(f.get('emergency_available')),
        last_donated_date: f.get('last_donated_date') ? String(f.get('last_donated_date')) : null,
        total_donations: Number(f.get('total_donations') || 0),
        status: String(f.get('status')),
        notes: String(f.get('notes') || '').trim(),
        updated_at: new Date().toISOString()
      };
      if (isEdit) {
        Object.assign(donor, payload);
        logAudit('UPDATE', 'donors', donor.donor_id, `Modified donor ${donor.full_name} (${donor.blood_group})`);
        showToast(`Updated ${donor.full_name}`, 'success');
      } else {
        const rec = { donor_id: nextId('donors'), ...payload, created_at: new Date().toISOString() };
        db.donors.unshift(rec);
        logAudit('INSERT', 'donors', rec.donor_id, `Inserted donor ${rec.full_name} (${rec.blood_group})`);
        showToast(`Inserted ${rec.full_name}`, 'success');
      }
      saveDB();
      closeModal();
      render();
    };
  }

  function openLogDonationModal(preselectDonorId = null, preselectRequestId = null) {
    if (db.donors.length === 0) {
      showToast('Add a donor before logging a donation', 'warn');
      return;
    }
    const openReqs = db.blood_requests.filter(r => r.status === 'open' || r.status === 'matched');

    openModal(`
      <form id="mf-log" class="p-5 sm:p-6 space-y-4">
        <div class="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
          <div>
            <h2 class="ll-serif text-lg font-bold">Log Blood Donation Transaction</h2>
            <p class="text-xs text-[var(--muted-foreground)]">Updates <code class="font-mono">donation_logs</code>, donor's <code class="font-mono">last_donated_date</code> &amp; linked request progress</p>
          </div>
          <button type="button" id="mf-close" class="ll-btn-ghost p-1 rounded-lg">✕</button>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div class="sm:col-span-2">
            <label class="block text-xs font-medium mb-1">Donor *</label>
            <select name="donor_id" required class="ll-input">
              ${db.donors.map(d => `<option value="${d.donor_id}" ${d.donor_id === preselectDonorId ? 'selected' : ''}>#${d.donor_id} — ${esc(d.full_name)} (${d.blood_group}, ${esc(d.locality)})</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs font-medium mb-1">Donation Date *</label>
            <input name="donation_date" type="date" required max="${TODAY_ISO}" value="${TODAY_ISO}" class="ll-input tabular" />
          </div>
          <div>
            <label class="block text-xs font-medium mb-1">Volume (ml) *</label>
            <select name="units_ml" class="ll-input tabular">
              <option value="350">350 ml (Standard)</option>
              <option value="450" selected>450 ml (Standard Adult)</option>
              <option value="250">250 ml (Platelets / SDP)</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-medium mb-1">Component *</label>
            <select name="component" class="ll-input">
              <option>Whole Blood</option>
              <option>Platelets (SDP)</option>
              <option>PRBC</option>
              <option>Plasma</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-medium mb-1">Linked Request (Optional)</label>
            <select name="request_id" class="ll-input">
              <option value="">Voluntary / Unlinked</option>
              ${openReqs.map(r => `<option value="${r.request_id}" ${r.request_id === preselectRequestId ? 'selected' : ''}>#REQ-${String(r.request_id).padStart(3, '0')} — ${esc(r.patient_name)} (${r.blood_group})</option>`).join('')}
            </select>
          </div>
          <div class="sm:col-span-2">
            <label class="block text-xs font-medium mb-1">Blood Bank / Hospital *</label>
            <input name="blood_bank_name" list="bank-list" required value="${esc(db.blood_banks[0]?.name || 'Manipal Hospital Blood Bank')}" class="ll-input" />
            <datalist id="bank-list">
              ${db.blood_banks.map(b => `<option value="${esc(b.name)}"></option>`).join('')}
              ${HOSPITALS.map(h => `<option value="${esc(h.name)}"></option>`).join('')}
            </datalist>
          </div>
          <div class="sm:col-span-2">
            <label class="block text-xs font-medium mb-1">Notes</label>
            <input name="notes" class="ll-input" placeholder="e.g., Smooth donation, vitals normal" />
          </div>
        </div>
        <div class="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
          <button type="button" id="mf-cancel" class="ll-btn ll-btn-secondary">Cancel</button>
          <button type="submit" class="ll-btn ll-pink-bg">Commit Donation</button>
        </div>
      </form>
    `, 'max-w-lg');

    document.getElementById('mf-close').onclick = closeModal;
    document.getElementById('mf-cancel').onclick = closeModal;
    document.getElementById('mf-log').onsubmit = (ev) => {
      ev.preventDefault();
      const f = new FormData(ev.target);
      const donorId = Number(f.get('donor_id'));
      const reqId = f.get('request_id') ? Number(f.get('request_id')) : null;
      const date = String(f.get('donation_date'));
      const donor = db.donors.find(x => x.donor_id === donorId);
      if (!donor) return;

      const log = {
        log_id: nextId('donation_logs'),
        donor_id: donorId,
        request_id: reqId,
        donation_date: date,
        units_ml: Number(f.get('units_ml')),
        component: String(f.get('component')),
        blood_bank_name: String(f.get('blood_bank_name')).trim(),
        notes: String(f.get('notes') || '').trim()
      };
      db.donation_logs.unshift(log);

      if (!donor.last_donated_date || date >= donor.last_donated_date) {
        donor.last_donated_date = date;
      }
      donor.total_donations = (donor.total_donations || 0) + 1;
      donor.updated_at = new Date().toISOString();

      if (reqId) {
        const req = db.blood_requests.find(x => x.request_id === reqId);
        if (req) {
          req.units_fulfilled = (req.units_fulfilled || 0) + 1;
          req.status = req.units_fulfilled >= req.units_needed ? 'fulfilled' : 'matched';
          logAudit('MATCH', 'blood_requests', req.request_id, `Matched donation #${log.log_id} (${donor.full_name}) → ${req.units_fulfilled}/${req.units_needed} units`);
        }
      }

      logAudit('DONATION', 'donation_logs', log.log_id, `${donor.full_name} donated ${log.units_ml}ml ${log.component} at ${log.blood_bank_name}`);
      saveDB();
      closeModal();
      showToast(`Logged donation for ${donor.full_name} — cooldown updated`, 'success');
      render();
    };
  }

  function openRequestFormModal(req) {
    const isEdit = Boolean(req);
    const r = req || {
      patient_name: '', blood_group: 'O-', units_needed: 1, units_fulfilled: 0,
      urgency: 'urgent', hospital_name: HOSPITALS[0].name, locality: HOSPITALS[0].locality,
      pincode: HOSPITALS[0].pincode, contact_person: '', contact_phone: '+91 ',
      required_by_date: TODAY_ISO, reason: '', status: 'open'
    };

    openModal(`
      <form id="mf-req" class="p-5 sm:p-6 space-y-4">
        <div class="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
          <h2 class="ll-serif text-lg font-bold">${isEdit ? `Edit Blood Request #${r.request_id}` : 'Post New Blood Request'}</h2>
          <button type="button" id="mf-close" class="ll-btn-ghost p-1 rounded-lg">✕</button>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div class="sm:col-span-2">
            <label class="block text-xs font-medium mb-1">Patient Name *</label>
            <input name="patient_name" required value="${esc(r.patient_name)}" class="ll-input" />
          </div>
          <div>
            <label class="block text-xs font-medium mb-1">Blood Group Needed *</label>
            <select name="blood_group" class="ll-input font-semibold">
              ${BLOOD_GROUPS.map(g => `<option ${r.blood_group === g ? 'selected' : ''}>${g}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs font-medium mb-1">Urgency *</label>
            <select name="urgency" class="ll-input">
              <option value="critical" ${r.urgency === 'critical' ? 'selected' : ''}>Critical (Immediate)</option>
              <option value="urgent" ${r.urgency === 'urgent' ? 'selected' : ''}>Urgent (24–48 hrs)</option>
              <option value="routine" ${r.urgency === 'routine' ? 'selected' : ''}>Routine (Planned)</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-medium mb-1">Units Needed *</label>
            <input name="units_needed" type="number" min="1" max="20" required value="${esc(r.units_needed)}" class="ll-input tabular" />
          </div>
          <div>
            <label class="block text-xs font-medium mb-1">Required By *</label>
            <input name="required_by_date" type="date" required value="${esc(r.required_by_date)}" class="ll-input tabular" />
          </div>
          <div class="sm:col-span-2">
            <label class="block text-xs font-medium mb-1">Hospital (Bengaluru) *</label>
            <input name="hospital_name" list="hosp-list" required value="${esc(r.hospital_name)}" class="ll-input" />
            <datalist id="hosp-list">
              ${HOSPITALS.map(h => `<option value="${esc(h.name)}"></option>`).join('')}
            </datalist>
          </div>
          <div>
            <label class="block text-xs font-medium mb-1">Locality *</label>
            <select name="locality" id="mf-r-loc" class="ll-input">
              ${LOCALITIES.map(l => `<option value="${esc(l.name)}" data-pin="${l.pincode}" ${r.locality === l.name ? 'selected' : ''}>${esc(l.name)} (${l.zone})</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs font-medium mb-1">Pincode *</label>
            <input name="pincode" id="mf-r-pin" required maxlength="6" value="${esc(r.pincode)}" class="ll-input font-mono tabular" />
          </div>
          <div>
            <label class="block text-xs font-medium mb-1">Contact Person *</label>
            <input name="contact_person" required value="${esc(r.contact_person)}" class="ll-input" />
          </div>
          <div>
            <label class="block text-xs font-medium mb-1">Contact Phone *</label>
            <input name="contact_phone" required value="${esc(r.contact_phone)}" class="ll-input tabular" />
          </div>
          <div class="sm:col-span-2">
            <label class="block text-xs font-medium mb-1">Clinical Reason / Component *</label>
            <input name="reason" required value="${esc(r.reason)}" placeholder="e.g., Surgery, Dengue platelets, Trauma" class="ll-input" />
          </div>
          ${isEdit ? `
            <div>
              <label class="block text-xs font-medium mb-1">Units Fulfilled</label>
              <input name="units_fulfilled" type="number" min="0" value="${esc(r.units_fulfilled || 0)}" class="ll-input tabular" />
            </div>
            <div>
              <label class="block text-xs font-medium mb-1">Status</label>
              <select name="status" class="ll-input">
                ${['open', 'matched', 'fulfilled', 'cancelled'].map(s => `<option value="${s}" ${r.status === s ? 'selected' : ''}>${s.charAt(0).toUpperCase() + s.slice(1)}</option>`).join('')}
              </select>
            </div>
          ` : ''}
        </div>
        <div class="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
          <button type="button" id="mf-cancel" class="ll-btn ll-btn-secondary">Cancel</button>
          <button type="submit" class="ll-btn ll-pink-bg">${isEdit ? 'Save Request' : 'Submit & Match Donors'}</button>
        </div>
      </form>
    `);

    document.getElementById('mf-close').onclick = closeModal;
    document.getElementById('mf-cancel').onclick = closeModal;
    const locSel = document.getElementById('mf-r-loc');
    locSel.onchange = () => {
      const pin = locSel.options[locSel.selectedIndex]?.dataset?.pin;
      if (pin) document.getElementById('mf-r-pin').value = pin;
    };

    document.getElementById('mf-req').onsubmit = (ev) => {
      ev.preventDefault();
      const f = new FormData(ev.target);
      const payload = {
        patient_name: String(f.get('patient_name')).trim(),
        blood_group: String(f.get('blood_group')),
        units_needed: Number(f.get('units_needed')),
        urgency: String(f.get('urgency')),
        hospital_name: String(f.get('hospital_name')).trim(),
        locality: String(f.get('locality')),
        pincode: String(f.get('pincode')).trim(),
        contact_person: String(f.get('contact_person')).trim(),
        contact_phone: String(f.get('contact_phone')).trim(),
        required_by_date: String(f.get('required_by_date')),
        reason: String(f.get('reason')).trim()
      };
      if (isEdit) {
        payload.units_fulfilled = Number(f.get('units_fulfilled') || 0);
        payload.status = String(f.get('status'));
        Object.assign(req, payload);
        logAudit('UPDATE', 'blood_requests', req.request_id, `Modified request for ${req.patient_name}`);
        showToast(`Updated request #${req.request_id}`, 'success');
      } else {
        const newReq = {
          request_id: nextId('blood_requests'),
          ...payload,
          units_fulfilled: 0,
          status: 'open',
          created_at: new Date().toISOString()
        };
        db.blood_requests.unshift(newReq);
        state.activeMatchRequestId = newReq.request_id;
        state.requestMatchFilter.blood_group = newReq.blood_group;
        state.requestMatchFilter.locality = newReq.locality;
        logAudit('INSERT', 'blood_requests', newReq.request_id, `Posted ${newReq.urgency} ${newReq.blood_group} request for ${newReq.patient_name}`);
        showToast(`Request posted — matching ${newReq.blood_group} donors near ${newReq.locality}`, 'success');
      }
      saveDB();
      closeModal();
      render();
    };
  }

  function openBankFormModal(bank) {
    const isEdit = Boolean(bank);
    const b = bank || { name: '', locality: 'Indiranagar', pincode: '560038', phone: '080-', hours: '24 Hours', component_support: 'Whole Blood, PRBC, Platelets' };
    openModal(`
      <form id="mf-bank" class="p-5 sm:p-6 space-y-4">
        <div class="flex items-center justify-between pb-3 border-b border-[var(--border)]">
          <h2 class="ll-serif text-lg font-bold">${isEdit ? 'Edit Blood Bank' : 'Add Blood Bank'}</h2>
          <button type="button" id="mf-close" class="ll-btn-ghost p-1 rounded-lg">✕</button>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div class="sm:col-span-2">
            <label class="block text-xs font-medium mb-1">Centre Name *</label>
            <input name="name" required value="${esc(b.name)}" class="ll-input" />
          </div>
          <div>
            <label class="block text-xs font-medium mb-1">Locality *</label>
            <select name="locality" class="ll-input">
              ${LOCALITIES.map(l => `<option ${b.locality === l.name ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs font-medium mb-1">Pincode *</label>
            <input name="pincode" required maxlength="6" value="${esc(b.pincode)}" class="ll-input font-mono" />
          </div>
          <div>
            <label class="block text-xs font-medium mb-1">Phone *</label>
            <input name="phone" required value="${esc(b.phone)}" class="ll-input font-mono" />
          </div>
          <div>
            <label class="block text-xs font-medium mb-1">Operating Hours *</label>
            <input name="hours" required value="${esc(b.hours)}" class="ll-input" />
          </div>
          <div class="sm:col-span-2">
            <label class="block text-xs font-medium mb-1">Component Support *</label>
            <input name="component_support" required value="${esc(b.component_support)}" class="ll-input" />
          </div>
        </div>
        <div class="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
          <button type="button" id="mf-cancel" class="ll-btn ll-btn-secondary">Cancel</button>
          <button type="submit" class="ll-btn ll-pink-bg">${isEdit ? 'Save' : 'Add Centre'}</button>
        </div>
      </form>
    `, 'max-w-lg');
    document.getElementById('mf-close').onclick = closeModal;
    document.getElementById('mf-cancel').onclick = closeModal;
    document.getElementById('mf-bank').onsubmit = (ev) => {
      ev.preventDefault();
      const f = new FormData(ev.target);
      const payload = {
        name: String(f.get('name')).trim(),
        locality: String(f.get('locality')),
        pincode: String(f.get('pincode')).trim(),
        phone: String(f.get('phone')).trim(),
        hours: String(f.get('hours')).trim(),
        component_support: String(f.get('component_support')).trim()
      };
      if (isEdit) {
        Object.assign(bank, payload);
        logAudit('UPDATE', 'blood_banks', bank.bank_id, `Updated ${bank.name}`);
        showToast(`Updated ${bank.name}`, 'success');
      } else {
        const rec = { bank_id: nextId('blood_banks'), ...payload };
        db.blood_banks.push(rec);
        logAudit('INSERT', 'blood_banks', rec.bank_id, `Added ${rec.name}`);
        showToast(`Added ${rec.name}`, 'success');
      }
      saveDB();
      closeModal();
      render();
    };
  }

  function openDonorCardModal(donor) {
    const e = computeEligibility(donor);
    openModal(`
      <div class="p-5 sm:p-6 space-y-4">
        <div class="flex items-center justify-between">
          <h2 class="ll-serif text-base font-bold">Digital Donor Card</h2>
          <button type="button" id="mf-close" class="ll-btn-ghost p-1 rounded-lg">✕</button>
        </div>
        <div id="donor-card-printable" class="rounded-xl overflow-hidden border border-[var(--border)] bg-[var(--background)] shadow-md">
          <div class="ll-donor-card-head px-5 py-4 flex items-center justify-between">
            <div>
              <div class="text-xs uppercase tracking-wider opacity-90 font-semibold">LifeLink · Bengaluru Donor Pass</div>
              <div class="ll-serif text-lg font-bold mt-0.5 text-[#f7f4f0]">${esc(donor.full_name)}</div>
            </div>
            <div class="w-12 h-12 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center text-lg font-extrabold tabular">
              ${esc(donor.blood_group)}
            </div>
          </div>
          <div class="p-5 grid grid-cols-2 gap-3 text-xs">
            <div>
              <div class="text-[var(--muted-foreground)]">Donor ID</div>
              <div class="font-mono font-bold text-sm mt-0.5">LL-${String(donor.donor_id).padStart(4, '0')}</div>
            </div>
            <div>
              <div class="text-[var(--muted-foreground)]">Eligibility</div>
              <div class="mt-0.5"><span class="px-2 py-0.5 rounded-full font-semibold border ${e.badgeClass}">${esc(e.label)}</span></div>
            </div>
            <div>
              <div class="text-[var(--muted-foreground)]">Locality</div>
              <div class="font-medium mt-0.5">${esc(donor.locality)} (${esc(donor.pincode)})</div>
            </div>
            <div>
              <div class="text-[var(--muted-foreground)]">Phone</div>
              <div class="font-mono font-medium mt-0.5">${esc(donor.phone)}</div>
            </div>
            <div>
              <div class="text-[var(--muted-foreground)]">Last Donated</div>
              <div class="font-medium tabular mt-0.5">${formatDate(donor.last_donated_date)}</div>
            </div>
            <div>
              <div class="text-[var(--muted-foreground)]">Total Donations</div>
              <div class="font-medium tabular mt-0.5">${donor.total_donations} donation(s)</div>
            </div>
            <div class="col-span-2 pt-2 border-t border-[var(--border)] flex items-center justify-between text-[var(--muted-foreground)]">
              <span>${donor.is_verified ? '✓ Identity verified' : 'Pending verification'}</span>
              <span>Emergency helpline: 104 / 108</span>
            </div>
          </div>
        </div>
        <div class="flex justify-end gap-2">
          <button type="button" id="card-copy" class="ll-btn ll-btn-secondary">Copy Summary</button>
          <button type="button" id="card-print" class="ll-btn ll-pink-bg">Print Card</button>
        </div>
      </div>
    `, 'max-w-md');
    document.getElementById('mf-close').onclick = closeModal;
    document.getElementById('card-print').onclick = () => window.print();
    document.getElementById('card-copy').onclick = () => {
      copyText(`LifeLink Donor Card\nName: ${donor.full_name}\nID: LL-${String(donor.donor_id).padStart(4, '0')}\nBlood Group: ${donor.blood_group}\nLocality: ${donor.locality}, Bengaluru - ${donor.pincode}\nPhone: ${donor.phone}\nStatus: ${e.label}`, 'Donor card copied');
    };
  }

  function openCompatibilityModal() {
    openModal(`
      <div class="p-5 sm:p-6 space-y-4">
        <div class="flex items-center justify-between pb-3 border-b border-[var(--border)]">
          <div>
            <h2 class="ll-serif text-lg font-bold">ABO / Rh Blood Compatibility Matrix</h2>
            <p class="text-xs text-[var(--muted-foreground)]">Red blood cell (PRBC / Whole Blood) compatibility rules used by the LifeLink matcher</p>
          </div>
          <button type="button" id="mf-close" class="ll-btn-ghost p-1 rounded-lg">✕</button>
        </div>
        <div class="overflow-x-auto ll-scroll-thin rounded-lg border border-[var(--border)]">
          <table class="w-full text-xs text-center">
            <thead class="bg-[var(--background)] border-b border-[var(--border)]">
              <tr>
                <th class="px-2.5 py-2 text-left font-semibold">Recipient</th>
                ${BLOOD_GROUPS.map(g => `<th class="px-2 py-2 font-bold">${g}</th>`).join('')}
              </tr>
            </thead>
            <tbody class="divide-y divide-[var(--border)]">
              ${BLOOD_GROUPS.map(rec => `
                <tr>
                  <td class="px-2.5 py-2 text-left font-bold">${rec}</td>
                  ${BLOOD_GROUPS.map(don => {
                    const ok = COMPATIBILITY_MAP[rec].includes(don);
                    return `<td class="px-2 py-2">${ok ? `<span class="inline-flex w-5 h-5 items-center justify-center rounded-full ll-eligible-soft border font-bold">✓</span>` : `<span class="text-[var(--muted-foreground)] opacity-40">—</span>`}</td>`;
                  }).join('')}
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        <div class="text-xs text-[var(--muted-foreground)] leading-relaxed">
          <strong>O-</strong> is the universal red cell donor · <strong>AB+</strong> is the universal red cell recipient. Always perform laboratory cross-matching before transfusion.
        </div>
      </div>
    `, 'max-w-xl');
    document.getElementById('mf-close').onclick = closeModal;
  }

  /* ------------------------------------------------------------------
     Exports & Backup (SQL, CSV, JSON)
  ------------------------------------------------------------------ */
  function sqlVal(v) {
    if (v === null || v === undefined || v === '') return 'NULL';
    if (typeof v === 'boolean') return v ? '1' : '0';
    if (typeof v === 'number') return String(v);
    return `'${String(v).replace(/'/g, "''")}'`;
  }

  function downloadFile(content, filename, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function downloadSQL() {
    const lines = [
      '-- LifeLink Bengaluru Relational Database Export (SQLite compatible)',
      `-- Generated: ${new Date().toISOString()}`,
      'PRAGMA foreign_keys = ON;',
      '',
      `CREATE TABLE IF NOT EXISTS donors (
  donor_id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  age INTEGER NOT NULL CHECK(age BETWEEN 18 AND 65),
  gender TEXT NOT NULL,
  blood_group TEXT NOT NULL,
  weight_kg INTEGER NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  address_line TEXT NOT NULL,
  locality TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT 'Bengaluru',
  pincode TEXT NOT NULL,
  medical_conditions TEXT DEFAULT 'None',
  medications TEXT DEFAULT 'None',
  is_verified INTEGER DEFAULT 0,
  emergency_available INTEGER DEFAULT 1,
  last_donated_date TEXT,
  total_donations INTEGER DEFAULT 0,
  status TEXT DEFAULT 'active',
  notes TEXT,
  created_at TEXT,
  updated_at TEXT
);`,
      '',
      `CREATE TABLE IF NOT EXISTS blood_requests (
  request_id INTEGER PRIMARY KEY AUTOINCREMENT,
  patient_name TEXT NOT NULL,
  blood_group TEXT NOT NULL,
  units_needed INTEGER NOT NULL,
  units_fulfilled INTEGER DEFAULT 0,
  urgency TEXT NOT NULL,
  hospital_name TEXT NOT NULL,
  locality TEXT NOT NULL,
  pincode TEXT NOT NULL,
  contact_person TEXT NOT NULL,
  contact_phone TEXT NOT NULL,
  required_by_date TEXT NOT NULL,
  reason TEXT,
  status TEXT DEFAULT 'open',
  created_at TEXT
);`,
      '',
      `CREATE TABLE IF NOT EXISTS donation_logs (
  log_id INTEGER PRIMARY KEY AUTOINCREMENT,
  donor_id INTEGER NOT NULL REFERENCES donors(donor_id) ON DELETE CASCADE,
  request_id INTEGER REFERENCES blood_requests(request_id) ON DELETE SET NULL,
  donation_date TEXT NOT NULL,
  units_ml INTEGER NOT NULL,
  blood_bank_name TEXT NOT NULL,
  component TEXT NOT NULL,
  notes TEXT
);`,
      '',
      `CREATE TABLE IF NOT EXISTS blood_banks (
  bank_id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  locality TEXT NOT NULL,
  pincode TEXT NOT NULL,
  phone TEXT,
  hours TEXT,
  component_support TEXT
);`,
      ''
    ];

    const dCols = ['donor_id','full_name','age','gender','blood_group','weight_kg','phone','email','address_line','locality','city','pincode','medical_conditions','medications','is_verified','emergency_available','last_donated_date','total_donations','status','notes','created_at','updated_at'];
    db.donors.forEach(r => lines.push(`INSERT INTO donors (${dCols.join(',')}) VALUES (${dCols.map(k => sqlVal(r[k])).join(',')});`));
    lines.push('');

    const rCols = ['request_id','patient_name','blood_group','units_needed','units_fulfilled','urgency','hospital_name','locality','pincode','contact_person','contact_phone','required_by_date','reason','status','created_at'];
    db.blood_requests.forEach(r => lines.push(`INSERT INTO blood_requests (${rCols.join(',')}) VALUES (${rCols.map(k => sqlVal(r[k])).join(',')});`));
    lines.push('');

    const lCols = ['log_id','donor_id','request_id','donation_date','units_ml','blood_bank_name','component','notes'];
    db.donation_logs.forEach(r => lines.push(`INSERT INTO donation_logs (${lCols.join(',')}) VALUES (${lCols.map(k => sqlVal(r[k])).join(',')});`));
    lines.push('');

    const bCols = ['bank_id','name','locality','pincode','phone','hours','component_support'];
    db.blood_banks.forEach(r => lines.push(`INSERT INTO blood_banks (${bCols.join(',')}) VALUES (${bCols.map(k => sqlVal(r[k])).join(',')});`));

    downloadFile(lines.join('\n'), `lifelink_bengaluru_${TODAY_ISO}.sql`, 'text/sql;charset=utf-8');
    showToast('Downloaded SQL schema + data dump', 'success');
  }

  function csvEscape(v) {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }

  function downloadCSV(tableName) {
    const rows = db[tableName] || [];
    if (rows.length === 0) { showToast('No rows to export', 'warn'); return; }
    const cols = Object.keys(rows[0]);
    const csv = [cols.join(','), ...rows.map(r => cols.map(c => csvEscape(r[c])).join(','))].join('\n');
    downloadFile(csv, `lifelink_${tableName}_${TODAY_ISO}.csv`, 'text/csv;charset=utf-8');
    showToast(`Exported ${rows.length} rows from ${tableName}`, 'success');
  }

  function downloadJSON() {
    downloadFile(JSON.stringify(db, null, 2), `lifelink_backup_${TODAY_ISO}.json`, 'application/json;charset=utf-8');
    showToast('Downloaded full JSON database backup', 'success');
  }

  function handleImportJSON(ev) {
    const file = ev.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed.donors) || !Array.isArray(parsed.blood_requests)) {
          throw new Error('Missing donors or blood_requests arrays');
        }
        db = parsed;
        db.donation_logs = Array.isArray(db.donation_logs) ? db.donation_logs : [];
        db.blood_banks = Array.isArray(db.blood_banks) ? db.blood_banks : [];
        db.audit_log = Array.isArray(db.audit_log) ? db.audit_log : [];
        logAudit('INSERT', 'database', 0, `Restored JSON backup (${db.donors.length} donors)`);
        saveDB();
        showToast(`Restored backup (${db.donors.length} donors)`, 'success');
        render();
      } catch (_) {
        showToast('Invalid JSON backup file', 'error');
      }
    };
    reader.readAsText(file);
    ev.target.value = '';
  }

  /* ------------------------------------------------------------------
     Wire Global Events & Boot
  ------------------------------------------------------------------ */
  document.getElementById('brand-home-btn').onclick = () => {
    if (state.gateStatus !== 'approved' || !state.session) {
      state.gateStatus = 'intake';
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    switchView(getAssignedInterfaceInfo(state.session.userCategory).defaultView);
  };
  document.getElementById('nav-donor').onclick = () => switchView('donor');
  document.getElementById('nav-request').onclick = () => switchView('request');
  document.getElementById('nav-admin').onclick = () => switchView('admin');
  document.getElementById('switch-profile-btn').onclick = signOutToGate;
  document.getElementById('footer-compat-btn').onclick = openCompatibilityModal;

  render();
})();
