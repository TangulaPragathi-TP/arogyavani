'use strict';

/**
 * AROGYAVANI — Lightweight English & Telugu dictionary.
 * Only the UI language choice ("en" or "te") is stored in localStorage.
 * No medical data or conversations are ever saved here.
 */
(function () {
  const STORAGE_KEY = 'arogyavani_lang';

  const TRANSLATIONS = {
    en: {
      skipToMain: 'Skip to main content',
      emergencyPrefix: 'Medical emergency?',
      emergencyAmbulance: 'Call 108 (Ambulance)',
      emergencyNational: 'Call 112 (Emergency)',
      brandSub: 'Team VORTEX · AG077',
      menuBtn: 'Menu',
      navHome: 'Home',
      navAssistant: 'Voice Assistant',
      navLocator: 'Hospital Locator',
      navReports: 'Medical Reports',
      navHelplines: 'Helplines',

      heroEyebrow: 'Telugu & English · Free & Low-Data',
      heroTitle: 'Speak once. Get a safe next step.',
      heroLead:
        'AROGYAVANI helps rural, semi-urban, and urban communities access trustworthy healthcare information, locate nearby government hospitals and PHCs, find verified helplines, and understand medical report terms safely.',
      heroCtaVoice: 'Open Voice Assistant',
      heroCtaLocator: 'Find Govt Hospital / PHC',
      voiceCardTitle: 'Voice-First Care Guidance',
      voiceCardBody:
        'Supports Telugu and English speech when your browser allows it, with a simple text fallback on every device.',
      voiceCardBtn: 'Go to Assistant',

      statusHeading: 'Live System Status',
      statusDesc:
        'Real status reported directly from the backend API (/api/health). No simulated states.',
      statusLoading: 'Checking backend status…',
      statusError: 'Could not reach the backend API. Make sure the server is running.',
      statusServerLabel: 'Backend Server',
      statusDbLabel: 'MongoDB Database',
      statusAiLabel: 'AI Assistant API',

      phase1Heading: 'Phase 1 Modules',
      phase1Desc: 'We are building each module step by step with genuine integrations.',
      badgeUpcoming: 'Coming in next stages',
      badgeStage3: 'Active · Stage 3',
      badgeStage45: 'Active · Stages 4–5',
      badgeStage6: 'Active · Stage 6',
      badgeStage7: 'Active · Stage 7',
      badgePlanned: 'Planned · Phase 2',

      modAssistantTitle: 'Voice & Text Healthcare Assistant',
      modAssistantDesc:
        'Ask healthcare questions in Telugu or English with emergency escalation and trustworthy source links.',
      modLocatorTitle: 'Government Hospital & PHC Locator',
      modLocatorDesc:
        'Find nearby government hospitals and Primary Health Centres powered by OpenStreetMap.',
      modReportsTitle: 'Medical Report Explainer',
      modReportsDesc:
        'Upload a report (synthetic samples included) for safe, plain-language explanations of common terms and reference ranges.',
      modHelplinesTitle: 'Emergency & Healthcare Helplines',
      modHelplinesDesc:
        'Verified national and state helpline numbers with official source links and last-verified dates.',
      openPageLink: 'View module →',

      phase2Heading: 'Planned Phase 2 Roadmap (Not Yet Operational)',
      phase2Desc:
        'These features are architecturally reserved for a future phase. Their API routes currently return HTTP 501 (Not Implemented).',
      phase2Loading: 'Loading roadmap from /api/phase2…',
      phase2Error: 'Unable to load Phase 2 roadmap right now.',

      safetyTitle: 'Important Healthcare Safety Notice',
      safetyBody:
        'AROGYAVANI provides general healthcare information only. It does NOT diagnose diseases, prescribe medicines, or recommend changing dosages. Always consult a qualified doctor for medical decisions. Conversations are not saved by default.',

      footerLine1: 'AROGYAVANI · Team AG077 (VORTEX) · Zero-budget open healthcare assistant',
      footerLine2:
        'Privacy first: No conversation history is stored by default. Only your language choice is remembered in this browser.',

      // Subpage placeholders (honest stage messaging)
      stageShellBadge: 'Frontend Shell Ready (Stage 2)',
      assistantPageTitle: 'Voice & Text Healthcare Assistant',
      assistantPageDesc:
        'Ask general healthcare questions in Telugu or English with safety checks and reliable source citations.',
      assistantActiveBadge: 'Voice & Text Active · Stages 4–5',
      assistantAiReadyTitle: 'AI Assistant Connected (Free Tier)',
      assistantAiReadyBody: 'Backend Gemini API key is configured. Active model:',
      assistantAiMissingTitle: 'AI API Key Not Configured Yet',
      assistantAiMissingBody:
        'Emergency checks and verified public-health source links are LIVE right now. To enable AI answers, add a free GEMINI_API_KEY in your backend .env file.',
      assistantPrivacyBadge: 'Privacy: Not saved by default (in-memory only)',
      assistantClearBtn: 'Clear chat',
      chatEmptyState:
        'Ask a general health question below or pick a starter topic. Messages disappear when you clear chat or refresh.',
      assistantQuickLabel: 'Example topics:',
      assistantInputLabel: 'Your healthcare question',
      assistantInputPlaceholder: 'Type your general health question in English or Telugu…',
      assistantVoiceStage5Btn: 'Mic (Stage 5)',
      assistantSendBtn: 'Ask safely',
      assistantSendingBtn: 'Checking…',
      assistantSendError: 'Could not reach the assistant API. Please check the server and try again.',
      chatYouLabel: 'You',
      chatEmergencyTitle: 'Urgent Safety Escalation',
      chatAiStatusLabel: 'Status',
      chatSourcesLabel: 'Verified Public-Health Sources',
      chatReviewedLabel: 'Reviewed',
      chatNotSavedLabel: 'Not saved to any database.',
      voiceAutoReadLabel: 'Read replies aloud',
      voiceStatusStt: 'Voice input',
      voiceStatusTts: 'Read aloud',
      voiceReady: 'Ready',
      voiceFallbackText: 'Unavailable — use text',
      voiceTePackMissing: 'Telugu voice not installed on this device',
      voiceMicStartBtn: 'Speak',
      voiceMicStopBtn: 'Stop listening',
      voiceMicUnavailableBtn: 'Mic unavailable (use text)',
      voiceListenBtn: 'Listen',
      voiceStopSpeakingBtn: 'Stop audio',
      voiceListeningHint: 'Listening… speak clearly, then pause or press Stop.',
      voiceTranscribedHint: 'Speech captured. Review your text and press "Ask safely".',
      voiceErrUnsupported: 'Voice input is not supported in this browser. Please type your question.',
      voiceErrDenied: 'Microphone permission was denied. Allow mic access in browser settings or type instead.',
      voiceErrNoSpeech: 'No speech detected. Please try again or type your question.',
      voiceErrNoMic: 'No microphone was found on this device. Please type your question.',
      voiceErrNetwork: 'Speech recognition needs internet access in this browser. Please type instead.',
      voiceErrLangUnsupported: 'This browser does not support voice recognition for the selected language. Please type instead.',
      voiceErrVoiceMissing: 'Your device does not have a Telugu voice installed for read-aloud. You can still read the text reply.',
      voiceErrSynthesis: 'Could not read the reply aloud on this device.',
      voiceErrGeneric: 'Voice feature encountered an issue. You can continue using text safely.',

      locatorPageTitle: 'Government Hospital & PHC Locator',
      locatorPageDesc:
        'Locate nearby government hospitals and Primary Health Centres using OpenStreetMap.',
      locatorActiveBadge: 'OpenStreetMap Live · Stage 7',
      locatorHonestyTitle: 'Real OpenStreetMap Data (No Invented Details)',
      locatorHonestyBody:
        'Facilities come directly from OpenStreetMap. Some rural PHCs may not be tagged as "government" yet, so you can toggle between all nearby facilities and government/PHC-tagged ones. In emergencies, always dial 108 or 112.',
      locatorSearchLabel: 'Town, city, village, or PIN code',
      locatorSearchPlaceholder: 'Enter town, city, village, or PIN code (e.g. Guntur, Warangal, 500001)…',
      locatorSearchBtn: 'Search',
      locatorGeoBtn: 'Use my location',
      locatorGovtOnlyLabel: 'Government / PHC tagged only',
      locatorRadiusLabel: 'Radius:',
      locatorSearchingPlace: 'Searching Indian places on OpenStreetMap…',
      locatorLoadingFacilities: 'Finding nearby hospitals and PHCs via OpenStreetMap…',
      locatorNoPlaces: 'No matching places found in India. Try a nearby town name or 6-digit PIN code.',
      locatorChoosePlace: 'Select your location:',
      locatorYourLocation: 'Your current location',
      locatorGeoUnsupported: 'Your browser does not support location access. Please search by town or PIN code.',
      locatorGeoRequesting: 'Requesting your location (never stored)…',
      locatorGeoDenied: 'Location permission denied. You can search by town name or PIN code instead.',
      locatorSearchErr: 'Could not search locations right now.',
      locatorFetchErr: 'Could not load nearby facilities from OpenStreetMap right now.',
      locatorShownLabel: 'facilities shown',
      locatorGovtTaggedCount: 'govt/PHC tagged',
      locatorCachedLabel: 'cached',
      locatorShowMapBtn: 'Show map (uses extra data)',
      locatorPinMapBtn: 'View on map',
      locatorDirectionsBtn: 'Directions',
      locatorBadgeGovt: 'Govt / PHC tagged',
      locatorBadgeUntagged: 'Hospital / Clinic (ownership untagged)',
      locatorTypeLabel: 'Type',
      locatorHoursLabel: 'Hours (OSM)',
      locatorEmergencyTag: 'Emergency tag',
      locatorEmptyTitle: 'No matching facilities found in this radius',
      locatorEmptyBody: ' Try increasing the radius or unchecking "Government / PHC tagged only".',

      reportsPageTitle: 'Medical Report Upload & Safe Explainer',
      reportsPageDesc:
        'Safely understand common medical report terminology and general reference ranges using verified sources.',
      reportActiveBadge: 'Safe Explainer Active · Stage 6',
      reportSafetyTitle: 'Important Privacy & Safety Rule',
      reportSafetyBody:
        'Uploaded files are checked strictly in memory and are NEVER saved or logged. Do NOT upload real sensitive patient reports for demonstrations — use the synthetic sample reports below for testing. Explanations are educational only and NOT a medical diagnosis.',
      reportUploadHeading: 'Option 1: Upload a report file',
      reportUploadHint:
        'Allowed formats: PDF, TXT, CSV, PNG, JPG, JPEG (max 5 MB). Text-based PDF/TXT/CSV files are parsed locally; images are kept private without external cloud OCR.',
      reportFileLabel: 'Select report file',
      reportAnalyzeFileBtn: 'Explain uploaded file',
      reportPasteHeading: 'Option 2: Paste report lines',
      reportPasteHint:
        'Helpful for slow connections or photo reports. Try a clearly marked synthetic sample below:',
      reportSampleCbcBtn: 'Try synthetic CBC sample',
      reportSampleMetBtn: 'Try synthetic sugar/lipid sample',
      reportTextLabel: 'Report text',
      reportTextPlaceholder: 'Paste test lines here (e.g. Hemoglobin: 10.8 g/dL, HbA1c: 5.9 %)…',
      reportAnalyzeTextBtn: 'Explain text safely',
      reportGlossaryTitle: 'Supported common lab terms (MedlinePlus verified)',
      reportAnalyzing: 'Analyzing report safely in memory…',
      reportStatusHeading: 'Extraction note',
      reportFindingsTitle: 'Explained Lab Terms',
      reportRefLabel: 'General adult reference',
      reportStatusBelow: 'Below general range',
      reportStatusAbove: 'Above general range',
      reportStatusWithin: 'Within general range',
      reportStatusTermOnly: 'Term explained',
      reportRangeNoteTitle: 'Important Note About Reference Ranges',
      reportPrivacyConfirm: 'Processed in memory only — NOT stored or logged',
      reportTooLargeErr: 'File is too large. Maximum allowed size is 5 MB.',
      reportGenericErr: 'Could not analyze this report. Please check the file format and try again.',
      reportSampleErr: 'Could not load the synthetic demo sample right now.',

      helplinesPageTitle: 'Emergency & Healthcare Helplines',
      helplinesPageDesc:
        'Verified emergency and public healthcare numbers with click-to-call support and official sources.',
      helplineActiveBadge: 'Verified Directory · Active',
      helplineSearchLabel: 'Search helplines',
      helplineSearchPlaceholder: 'Search by number or keyword (e.g. 108, mental health, poison)…',
      helplineClearBtn: 'Clear',
      helplineLoading: 'Loading verified helplines…',
      helplineError: 'Could not load helplines right now. For immediate emergencies, call 108 or 112.',
      helplineEmptyTitle: 'No matching helplines found',
      helplineEmptyBody: ' Try clearing your search or selecting "All".',
      helplineCountLabel: 'verified entries',
      helplineLastVerified: 'Last verified',
      helplineCallBtn: 'Call',
      helplineAltBtn: 'Alt:',
      helplineSourceLabel: 'Source',
      helplineDisclaimerTitle: 'Emergency Verification Note',
      helplineDisclaimerBody:
        'Numbers listed here come from official Government of India and state health portals. Regional availability can change — in a life-threatening emergency, always call 112 or 108 first.',
      backHome: '← Back to Home',
    },

    te: {
      skipToMain: 'ప్రధాన విషయానికి వెళ్లండి',
      emergencyPrefix: 'వైద్య అత్యవసర పరిస్థితి?',
      emergencyAmbulance: '108 కు కాల్ చేయండి (అంబులెన్స్)',
      emergencyNational: '112 కు కాల్ చేయండి (అత్యవసర)',
      brandSub: 'టీమ్ VORTEX · AG077',
      menuBtn: 'మెనూ',
      navHome: 'హోమ్',
      navAssistant: 'వాయిస్ సహాయకి',
      navLocator: 'ఆసుపత్రి లోకేటర్',
      navReports: 'వైద్య నివేదికలు',
      navHelplines: 'హెల్ప్‌లైన్లు',

      heroEyebrow: 'తెలుగు & ఇంగ్లీష్ · ఉచితం & తక్కువ డేటా',
      heroTitle: 'ఒక్కసారి మాట్లాడండి. సురక్షితమైన తదుపరి అడుగు పొందండి.',
      heroLead:
        'గ్రామీణ, సెమీ-అర్బన్ మరియు పట్టణ ప్రజలు నమ్మకమైన ఆరోగ్య సమాచారాన్ని పొందడానికి, సమీప ప్రభుత్వ ఆసుపత్రులు మరియు PHCలను కనుగొనడానికి, ధృవీకరించిన హెల్ప్‌లైన్లను చూడడానికి మరియు వైద్య నివేదిక పదాలను సురక్షితంగా అర్థం చేసుకోవడానికి AROGYAVANI సహాయపడుతుంది.',
      heroCtaVoice: 'వాయిస్ సహాయకిని తెరవండి',
      heroCtaLocator: 'ప్రభుత్వ ఆసుపత్రి / PHC కనుగొనండి',
      voiceCardTitle: 'వాయిస్ ఆధారిత ఆరోగ్య మార్గదర్శనం',
      voiceCardBody:
        'మీ బ్రౌజర్ మద్దతు ఇచ్చినప్పుడు తెలుగు మరియు ఇంగ్లీష్ మాటలను గుర్తిస్తుంది; ప్రతి పరికరంలో టెక్స్ట్ ప్రత్యామ్నాయం అందుబాటులో ఉంటుంది.',
      voiceCardBtn: 'సహాయకికి వెళ్లండి',

      statusHeading: 'ప్రత్యక్ష సిస్టమ్ స్థితి',
      statusDesc:
        'బ్యాకెండ్ API (/api/health) నుండి నేరుగా పొందిన నిజమైన స్థితి. నకిలీ స్థితులు చూపబడవు.',
      statusLoading: 'బ్యాకెండ్ స్థితిని తనిఖీ చేస్తోంది…',
      statusError: 'బ్యాకెండ్ APIని చేరుకోలేకపోయాము. సర్వర్ నడుస్తుందో లేదో తనిఖీ చేయండి.',
      statusServerLabel: 'బ్యాకెండ్ సర్వర్',
      statusDbLabel: 'MongoDB డేటాబేస్',
      statusAiLabel: 'AI సహాయకి API',

      phase1Heading: 'దశ 1 మాడ్యూల్స్',
      phase1Desc: 'నిజమైన ఇంటిగ్రేషన్లతో ప్రతి మాడ్యూల్‌ను దశలవారీగా నిర్మిస్తున్నాము.',
      badgeUpcoming: 'తదుపరి దశలలో వస్తుంది',
      badgeStage3: 'సిద్ధం · దశ 3',
      badgeStage45: 'సిద్ధం · దశలు 4–5',
      badgeStage6: 'సిద్ధం · దశ 6',
      badgeStage7: 'సిద్ధం · దశ 7',
      badgePlanned: 'ప్రణాళిక · దశ 2',

      modAssistantTitle: 'వాయిస్ & టెక్స్ట్ ఆరోగ్య సహాయకి',
      modAssistantDesc:
        'అత్యవసర హెచ్చరిక మరియు నమ్మకమైన మూలాల లింక్‌లతో తెలుగు లేదా ఇంగ్లీషులో ఆరోగ్య ప్రశ్నలు అడగండి.',
      modLocatorTitle: 'ప్రభుత్వ ఆసుపత్రి & PHC లోకేటర్',
      modLocatorDesc:
        'OpenStreetMap సహాయంతో సమీప ప్రభుత్వ ఆసుపత్రులు మరియు ప్రాథమిక ఆరోగ్య కేంద్రాలను కనుగొనండి.',
      modReportsTitle: 'వైద్య నివేదిక వివరణ',
      modReportsDesc:
        'సాధారణ వైద్య పదాలను మరియు రిఫరెన్స్ విలువలను సురక్షితంగా, సులభమైన భాషలో అర్థం చేసుకోవడానికి నివేదికను అప్‌లోడ్ చేయండి.',
      modHelplinesTitle: 'అత్యవసర & ఆరోగ్య హెల్ప్‌లైన్లు',
      modHelplinesDesc:
        'అధికారిక మూలాల లింక్‌లు మరియు చివరిగా ధృవీకరించిన తేదీలతో జాతీయ, రాష్ట్ర హెల్ప్‌లైన్ నంబర్లు.',
      openPageLink: 'మాడ్యూల్ చూడండి →',

      phase2Heading: 'దశ 2 ప్రణాళిక (ఇంకా అందుబాటులో లేదు)',
      phase2Desc:
        'ఈ ఫీచర్లు భవిష్యత్ దశ కోసం రూపొందించబడ్డాయి. వీటి API రూట్‌లు ప్రస్తుతం HTTP 501 (Not Implemented) చూపుతాయి.',
      phase2Loading: '/api/phase2 నుండి ప్రణాళికను లోడ్ చేస్తోంది…',
      phase2Error: 'ప్రస్తుతం దశ 2 ప్రణాళికను లోడ్ చేయలేకపోయాము.',

      safetyTitle: 'ముఖ్యమైన ఆరోగ్య భద్రతా గమనిక',
      safetyBody:
        'AROGYAVANI సాధారణ ఆరోగ్య సమాచారాన్ని మాత్రమే అందిస్తుంది. ఇది వ్యాధులను నిర్ధారించదు, మందులను సూచించదు లేదా డోసేజీలను మార్చమని చెప్పదు. వైద్య నిర్ణయాల కోసం ఎప్పుడూ అర్హత గల వైద్యుడిని సంప్రదించండి. సంభాషణలు డిఫాల్ట్‌గా సేవ్ చేయబడవు.',

      footerLine1: 'AROGYAVANI · టీమ్ AG077 (VORTEX) · ఉచిత ఓపెన్ ఆరోగ్య సహాయకి',
      footerLine2:
        'గోప్యతకు ప్రాధాన్యత: సంభాషణ చరిత్ర డిఫాల్ట్‌గా నిల్వ చేయబడదు. మీ భాషా ఎంపిక మాత్రమే ఈ బ్రౌజర్‌లో గుర్తుంచుకోబడుతుంది.',

      stageShellBadge: 'ఫ్రంటెండ్ షెల్ సిద్ధంగా ఉంది (దశ 2)',
      assistantPageTitle: 'వాయిస్ & టెక్స్ట్ ఆరోగ్య సహాయకి',
      assistantPageDesc:
        'భద్రతా తనిఖీలు మరియు నమ్మకమైన మూలాలతో తెలుగు లేదా ఇంగ్లీషులో సాధారణ ఆరోగ్య ప్రశ్నలు అడగండి.',
      assistantActiveBadge: 'వాయిస్ & టెక్స్ట్ సిద్ధం · దశలు 4–5',
      assistantAiReadyTitle: 'AI సహాయకి కనెక్ట్ అయింది (ఉచిత టైర్)',
      assistantAiReadyBody: 'బ్యాకెండ్ Gemini API కీ సెట్ చేయబడింది. మోడల్:',
      assistantAiMissingTitle: 'AI API కీ ఇంకా సెట్ చేయబడలేదు',
      assistantAiMissingBody:
        'అత్యవసర తనిఖీలు మరియు ధృవీకరించిన ఆరోగ్య మూలాలు ప్రస్తుతం పని చేస్తున్నాయి. AI సమాధానాల కోసం మీ బ్యాకెండ్ .env ఫైల్‌లో ఉచిత GEMINI_API_KEY జోడించండి.',
      assistantPrivacyBadge: 'గోప్యత: డిఫాల్ట్‌గా సేవ్ చేయబడదు (మెమరీలో మాత్రమే)',
      assistantClearBtn: 'చాట్ క్లియర్ చేయండి',
      chatEmptyState:
        'క్రింద సాధారణ ఆరోగ్య ప్రశ్నను అడగండి లేదా ఒక అంశాన్ని ఎంచుకోండి. రిఫ్రెష్ చేస్తే లేదా క్లియర్ చేస్తే సందేశాలు తొలగించబడతాయి.',
      assistantQuickLabel: 'ఉదాహరణ అంశాలు:',
      assistantInputLabel: 'మీ ఆరోగ్య ప్రశ్న',
      assistantInputPlaceholder: 'తెలుగు లేదా ఇంగ్లీషులో మీ సాధారణ ఆరోగ్య ప్రశ్నను టైప్ చేయండి…',
      assistantVoiceStage5Btn: 'మైక్ (దశ 5)',
      assistantSendBtn: 'సురక్షితంగా అడగండి',
      assistantSendingBtn: 'తనిఖీ చేస్తోంది…',
      assistantSendError: 'సహాయకి APIని చేరుకోలేకపోయాము. దయచేసి సర్వర్‌ను తనిఖీ చేసి మళ్లీ ప్రయత్నించండి.',
      chatYouLabel: 'మీరు',
      chatEmergencyTitle: 'తక్షణ అత్యవసర హెచ్చరిక',
      chatAiStatusLabel: 'స్థితి',
      chatSourcesLabel: 'ధృవీకరించిన ఆరోగ్య మూలాలు',
      chatReviewedLabel: 'సమీక్ష తేదీ',
      chatNotSavedLabel: 'ఏ డేటాబేస్‌లోనూ నిల్వ చేయబడలేదు.',
      voiceAutoReadLabel: 'సమాధానాలను చదివి వినిపించండి',
      voiceStatusStt: 'వాయిస్ ఇన్‌పుట్',
      voiceStatusTts: 'చదివి వినిపించుట',
      voiceReady: 'సిద్ధంగా ఉంది',
      voiceFallbackText: 'అందుబాటులో లేదు — టెక్స్ట్ వాడండి',
      voiceTePackMissing: 'ఈ పరికరంలో తెలుగు వాయిస్ ఇన్‌స్టాల్ కాలేదు',
      voiceMicStartBtn: 'మాట్లాడండి',
      voiceMicStopBtn: 'వినడం ఆపండి',
      voiceMicUnavailableBtn: 'మైక్ లేదు (టెక్స్ట్ వాడండి)',
      voiceListenBtn: 'వినండి',
      voiceStopSpeakingBtn: 'ఆపండి',
      voiceListeningHint: 'వింటున్నాము… స్పష్టంగా మాట్లాడి ఆపండి లేదా "వినడం ఆపండి" నొక్కండి.',
      voiceTranscribedHint: 'మాటలు టెక్స్ట్‌గా నమోదయ్యాయి. సరిచూసి "సురక్షితంగా అడగండి" నొక్కండి.',
      voiceErrUnsupported: 'ఈ బ్రౌజర్ వాయిస్ ఇన్‌పుట్‌కు మద్దతు ఇవ్వదు. దయచేసి టైప్ చేయండి.',
      voiceErrDenied: 'మైక్రోఫోన్ అనుమతి నిరాకరించబడింది. బ్రౌజర్ సెట్టింగ్స్‌లో అనుమతించండి లేదా టైప్ చేయండి.',
      voiceErrNoSpeech: 'మాటలు వినిపించలేదు. మళ్లీ ప్రయత్నించండి లేదా టైప్ చేయండి.',
      voiceErrNoMic: 'ఈ పరికరంలో మైక్రోఫోన్ కనిపించలేదు. దయచేసి టైప్ చేయండి.',
      voiceErrNetwork: 'వాయిస్ గుర్తింపుకు ఇంటర్నెట్ అవసరం కావచ్చు. దయచేసి టైప్ చేయండి.',
      voiceErrLangUnsupported: 'ఎంచుకున్న భాషకు ఈ బ్రౌజర్ వాయిస్ గుర్తింపును అందించడం లేదు. దయచేసి టైప్ చేయండి.',
      voiceErrVoiceMissing: 'ఈ పరికరంలో తెలుగు వాయిస్ ప్యాక్ లేదు. మీరు టెక్స్ట్ సమాధానాన్ని చదువుకోవచ్చు.',
      voiceErrSynthesis: 'ఈ పరికరంలో సమాధానాన్ని చదివి వినిపించలేకపోయాము.',
      voiceErrGeneric: 'వాయిస్ ఫీచర్‌లో సమస్య వచ్చింది. మీరు సురక్షితంగా టెక్స్ట్‌ను ఉపయోగించవచ్చు.',

      locatorPageTitle: 'ప్రభుత్వ ఆసుపత్రి & PHC లోకేటర్',
      locatorPageDesc:
        'OpenStreetMap ఉపయోగించి సమీప ప్రభుత్వ ఆసుపత్రులు మరియు ప్రాథమిక ఆరోగ్య కేంద్రాలను కనుగొనండి.',
      locatorActiveBadge: 'OpenStreetMap లైవ్ · దశ 7',
      locatorHonestyTitle: 'నిజమైన OpenStreetMap డేటా (కల్పిత వివరాలు లేవు)',
      locatorHonestyBody:
        'వివరాలు నేరుగా OpenStreetMap నుండి వస్తాయి. కొన్ని గ్రామీణ PHCలకు ఇంకా "ప్రభుత్వం" ట్యాగ్ ఉండకపోవచ్చు, కాబట్టి మీరు అన్నీ లేదా ప్రభుత్వ/PHC ట్యాగ్ ఉన్న వాటి మధ్య మార్చుకోవచ్చు. అత్యవసర పరిస్థితిలో 108 లేదా 112 కు కాల్ చేయండి.',
      locatorSearchLabel: 'పట్టణం, నగరం, గ్రామం లేదా PIN కోడ్',
      locatorSearchPlaceholder: 'పట్టణం, గ్రామం లేదా PIN కోడ్ నమోదు చేయండి (ఉదా: గుంటూరు, వరంగల్, 500001)…',
      locatorSearchBtn: 'శోధించండి',
      locatorGeoBtn: 'నా స్థానాన్ని వాడండి',
      locatorGovtOnlyLabel: 'ప్రభుత్వ / PHC ట్యాగ్ ఉన్నవి మాత్రమే',
      locatorRadiusLabel: 'పరిధి:',
      locatorSearchingPlace: 'OpenStreetMap లో స్థలాన్ని వెతుకుతోంది…',
      locatorLoadingFacilities: 'OpenStreetMap ద్వారా సమీప ఆసుపత్రులు మరియు PHCలను వెతుకుతోంది…',
      locatorNoPlaces: 'సరిపోలే స్థలాలు కనిపించలేదు. సమీప పట్టణం పేరు లేదా 6 అంకెల PIN కోడ్ ప్రయత్నించండి.',
      locatorChoosePlace: 'మీ స్థానాన్ని ఎంచుకోండి:',
      locatorYourLocation: 'మీ ప్రస్తుత స్థానం',
      locatorGeoUnsupported: 'ఈ బ్రౌజర్ స్థానాన్ని అందించదు. దయచేసి పట్టణం లేదా PIN కోడ్‌తో వెతకండి.',
      locatorGeoRequesting: 'మీ స్థానాన్ని పొందుతోంది (నిల్వ చేయబడదు)…',
      locatorGeoDenied: 'స్థాన అనుమతి నిరాకరించబడింది. పట్టణం లేదా PIN కోడ్‌తో వెతకండి.',
      locatorSearchErr: 'ప్రస్తుతం స్థలాలను శోధించలేకపోయాము.',
      locatorFetchErr: 'OpenStreetMap నుండి సమీప ఆసుపత్రులను పొందలేకపోయాము.',
      locatorShownLabel: 'కేంద్రాలు చూపబడ్డాయి',
      locatorGovtTaggedCount: 'ప్రభుత్వ/PHC ట్యాగ్',
      locatorCachedLabel: 'క్యాష్',
      locatorShowMapBtn: 'మ్యాప్ చూపండి (అదనపు డేటా అవసరం)',
      locatorPinMapBtn: 'మ్యాప్‌లో చూడండి',
      locatorDirectionsBtn: 'దారి చూపండి',
      locatorBadgeGovt: 'ప్రభుత్వ / PHC ట్యాగ్',
      locatorBadgeUntagged: 'ఆసుపత్రి / క్లినిక్ (యాజమాన్య ట్యాగ్ లేదు)',
      locatorTypeLabel: 'రకం',
      locatorHoursLabel: 'సమయాలు (OSM)',
      locatorEmergencyTag: 'అత్యవసర ట్యాగ్',
      locatorEmptyTitle: 'ఈ పరిధిలో కేంద్రాలు కనిపించలేదు',
      locatorEmptyBody: ' పరిధిని పెంచండి లేదా "ప్రభుత్వ / PHC ట్యాగ్ ఉన్నవి మాత్రమే" ఆప్షన్‌ను ఆఫ్ చేయండి.',

      reportsPageTitle: 'వైద్య నివేదిక అప్‌లోడ్ & సురక్షిత వివరణ',
      reportsPageDesc:
        'ధృవీకరించిన మూలాల ఆధారంగా సాధారణ వైద్య నివేదిక పదాలు మరియు రిఫరెన్స్ విలువలను సురక్షితంగా అర్థం చేసుకోండి.',
      reportActiveBadge: 'సురక్షిత వివరణ సిద్ధం · దశ 6',
      reportSafetyTitle: 'ముఖ్యమైన గోప్యత & భద్రతా నియమం',
      reportSafetyBody:
        'అప్‌లోడ్ చేసిన ఫైళ్లు కేవలం మెమరీలో మాత్రమే పరిశీలించబడతాయి మరియు ఎప్పుడూ సేవ్ చేయబడవు. డెమోల కోసం నిజమైన రోగి నివేదికలను అప్‌లోడ్ చేయవద్దు — క్రింది నమూనా (సింథటిక్) నివేదికలను ఉపయోగించండి. వివరణలు అవగాహన కోసం మాత్రమే; ఇది వైద్య నిర్ధారణ కాదు.',
      reportUploadHeading: 'ఎంపిక 1: నివేదిక ఫైల్ అప్‌లోడ్ చేయండి',
      reportUploadHint:
        'అనుమతించబడిన ఫార్మాట్‌లు: PDF, TXT, CSV, PNG, JPG, JPEG (గరిష్టంగా 5 MB). టెక్స్ట్ PDF/TXT/CSV ఫైళ్లు స్థానికంగా చదవబడతాయి; చిత్రాలు బాహ్య క్లౌడ్ OCR కు పంపబడవు.',
      reportFileLabel: 'నివేదిక ఫైల్ ఎంచుకోండి',
      reportAnalyzeFileBtn: 'అప్‌లోడ్ ఫైల్ వివరించండి',
      reportPasteHeading: 'ఎంపిక 2: నివేదిక పంక్తులను పేస్ట్ చేయండి',
      reportPasteHint:
        'నెమ్మది ఇంటర్నెట్ లేదా ఫోటో నివేదికలకు ఉపయోగకరం. క్రింది సింథటిక్ నమూనాను ప్రయత్నించండి:',
      reportSampleCbcBtn: 'సింథటిక్ CBC నమూనా',
      reportSampleMetBtn: 'సింథటిక్ షుగర్/కొలెస్ట్రాల్ నమూనా',
      reportTextLabel: 'నివేదిక టెక్స్ట్',
      reportTextPlaceholder: 'పరీక్ష పంక్తులను ఇక్కడ పేస్ట్ చేయండి (ఉదా: Hemoglobin: 10.8 g/dL)…',
      reportAnalyzeTextBtn: 'సురక్షితంగా వివరించండి',
      reportGlossaryTitle: 'మద్దతు ఉన్న సాధారణ పరీక్ష పదాలు (MedlinePlus ధృవీకరణ)',
      reportAnalyzing: 'నివేదికను మెమరీలో సురక్షితంగా పరిశీలిస్తోంది…',
      reportStatusHeading: 'వెలికితీత గమనిక',
      reportFindingsTitle: 'వివరించిన పరీక్ష పదాలు',
      reportRefLabel: 'సాధారణ పెద్దల పరిధి',
      reportStatusBelow: 'సాధారణ పరిధి కంటే తక్కువ',
      reportStatusAbove: 'సాధారణ పరిధి కంటే ఎక్కువ',
      reportStatusWithin: 'సాధారణ పరిధిలో ఉంది',
      reportStatusTermOnly: 'పదం వివరణ',
      reportRangeNoteTitle: 'రిఫరెన్స్ పరిధులపై ముఖ్య గమనిక',
      reportPrivacyConfirm: 'మెమరీలో మాత్రమే పరిశీలించబడింది — నిల్వ చేయబడలేదు',
      reportTooLargeErr: 'ఫైల్ పరిమాణం ఎక్కువగా ఉంది. గరిష్ట పరిమితి 5 MB.',
      reportGenericErr: 'ఈ నివేదికను విశ్లేషించలేకపోయాము. ఫైల్ ఫార్మాట్ తనిఖీ చేసి మళ్లీ ప్రయత్నించండి.',
      reportSampleErr: 'ప్రస్తుతం సింథటిక్ నమూనాను లోడ్ చేయలేకపోయాము.',

      helplinesPageTitle: 'అత్యవసర & ఆరోగ్య హెల్ప్‌లైన్లు',
      helplinesPageDesc:
        'క్లిక్-టు-కాల్ సౌకర్యం మరియు అధికారిక మూలాలతో ధృవీకరించిన అత్యవసర, ఆరోగ్య హెల్ప్‌లైన్ నంబర్లు.',
      helplineActiveBadge: 'ధృవీకరించిన డైరెక్టరీ · సిద్ధం',
      helplineSearchLabel: 'హెల్ప్‌లైన్లను శోధించండి',
      helplineSearchPlaceholder: 'నంబర్ లేదా పదంతో వెతకండి (ఉదా: 108, మానసిక, విష)…',
      helplineClearBtn: 'క్లియర్',
      helplineLoading: 'ధృవీకరించిన హెల్ప్‌లైన్లను లోడ్ చేస్తోంది…',
      helplineError: 'ప్రస్తుతం హెల్ప్‌లైన్లను లోడ్ చేయలేకపోయాము. అత్యవసర పరిస్థితికి 108 లేదా 112 కు కాల్ చేయండి.',
      helplineEmptyTitle: 'సరిపోలే హెల్ప్‌లైన్లు కనిపించలేదు',
      helplineEmptyBody: ' మీ శోధనను క్లియర్ చేసి లేదా "అన్నీ" ఎంచుకుని మళ్లీ ప్రయత్నించండి.',
      helplineCountLabel: 'ధృవీకరించిన నంబర్లు',
      helplineLastVerified: 'చివరిగా ధృవీకరించబడింది',
      helplineCallBtn: 'కాల్ చేయండి',
      helplineAltBtn: 'ప్రత్యామ్నాయం:',
      helplineSourceLabel: 'మూలం',
      helplineDisclaimerTitle: 'అత్యవసర ధృవీకరణ గమనిక',
      helplineDisclaimerBody:
        'ఈ నంబర్లు అధికారిక భారత ప్రభుత్వం మరియు రాష్ట్ర ఆరోగ్య పోర్టల్‌ల నుండి సేకరించబడ్డాయి. ప్రాంతీయ లభ్యత మారవచ్చు — ప్రాణాపాయ పరిస్థితిలో ఎప్పుడూ ముందుగా 112 లేదా 108 కు కాల్ చేయండి.',
      backHome: '← హోమ్‌కు తిరిగి వెళ్లండి',
    },
  };

  function getLanguage() {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'te' || saved === 'en') {
        return saved;
      }
    } catch (_err) {
      // Ignore storage errors (e.g., restricted browsing mode)
    }
    return 'en';
  }

  function t(key, langOverride) {
    const lang = langOverride || getLanguage();
    const pack = TRANSLATIONS[lang] || TRANSLATIONS.en;
    return pack[key] || TRANSLATIONS.en[key] || key;
  }

  function applyTranslations(lang) {
    const activeLang = lang === 'te' ? 'te' : 'en';
    document.documentElement.lang = activeLang;

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (key) {
        el.textContent = t(key, activeLang);
      }
    });

    document.querySelectorAll('[data-lang-btn]').forEach((btn) => {
      const isMatch = btn.getAttribute('data-lang-btn') === activeLang;
      btn.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
    });
  }

  function setLanguage(lang) {
    const next = lang === 'te' ? 'te' : 'en';
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch (_err) {
      // Safe no-op if storage is unavailable
    }
    applyTranslations(next);
    window.dispatchEvent(new CustomEvent('arogyavani:langchange', { detail: { lang: next } }));
  }

  window.ArogyavaniI18n = {
    getLanguage,
    setLanguage,
    t,
    applyTranslations,
  };
})();
