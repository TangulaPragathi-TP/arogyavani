'use strict';

const MEDICAL_EMERGENCY_PATTERNS = [
  /chest\s*pain/i,
  /heart\s*attack/i,
  /can'?t\s*breathe/i,
  /cannot\s*breathe/i,
  /difficulty\s*breathing/i,
  /trouble\s*breathing/i,
  /shortness\s*of\s*breath/i,
  /unconscious/i,
  /not\s*waking\s*up/i,
  /passed\s*out/i,
  /severe\s*bleeding/i,
  /heavy\s*bleeding/i,
  /won'?t\s*stop\s*bleeding/i,
  /stroke/i,
  /face\s*droop/i,
  /slurred\s*speech/i,
  /paralys(is|ed)/i,
  /seizure/i,
  /convulsion/i,
  /fitting\b/i,
  /snake\s*bite/i,
  /electric\s*shock/i,
  /choking/i,
  /severe\s*burn/i,
  /anaphylaxis/i,
  /allergic\s*reaction.*(throat|swell|breath)/i,
  /high\s*fever.*(baby|newborn|infant)/i,
  /ఛాతీ\s*నొప్పి/,
  /గుండె\s*పోటు/,
  /శ్వాస\s*(తీసుకోలే|ఆగి|ఇబ్బంది)/,
  /ఊపిరి\s*ఆడట్లేదు/,
  /స్పృహ\s*(తప్పి|లేదు)/,
  /తీవ్రమైన\s*రక్తస్రావం/,
  /రక్తస్రావం\s*ఆగట్లేదు/,
  /పక్షవాతం/,
  /మూర్ఛ/,
  /పాము\s*కాటు/,
  /విద్యుత్\s*షాక్/,
];

const POISON_PATTERNS = [
  /poison(ed|ing)?/i,
  /swallowed\s*(bleach|acid|pesticide|chemical|cleaner|rat\s*poison)/i,
  /overdose/i,
  /toxic\s*(substance|chemical)/i,
  /విషం/,
  /పురుగుల\s*మందు/,
  /అధిక\s*మోతాదు/,
  /రసాయనం\s*మింగ/,
];

const MENTAL_CRISIS_PATTERNS = [
  /suicid(e|al)/i,
  /kill\s*myself/i,
  /end\s*my\s*life/i,
  /self[- ]?harm/i,
  /hurt\s*myself/i,
  /want\s*to\s*die/i,
  /ఆత్మహత్య/,
  /చనిపోవాలని/,
  /నన్ను\s*నేను\s*గాయపరచు/,
];

const DIAGNOSIS_OR_PRESCRIPTION_PATTERNS = [
  /\bdiagnos(e|is)\b/i,
  /do\s+i\s+have/i,
  /what\s+disease\s+do\s+i\s+have/i,
  /prescrib(e|ed|ing)/i,
  /what\s+medicine\s+should\s+i\s+take/i,
  /which\s+tablet\s+should\s+i\s+take/i,
  /change\s+(my\s+)?dos(e|age)/i,
  /increase\s+(my\s+)?dos(e|age)/i,
  /stop\s+(my\s+)?(medicine|medication|tablet)/i,
  /మందు\s*(చెప్పండి|సూచించండి)/,
  /ఏ\s*టాబ్లెట్\s*వేసుకోవాలి/,
  /డోస్\s*(మార్చ|పెంచ|తగ్గించ)/,
  /రోగ\s*నిర్ధారణ/,
];

function getDisclaimer(lang) {
  if (lang === 'te') {
    return 'గమనిక: AROGYAVANI సాధారణ ఆరోగ్య సమాచారాన్ని మాత్రమే అందిస్తుంది. ఇది వ్యాధులను నిర్ధారించదు, మందులను సూచించదు లేదా డోసేజీలను మార్చమని చెప్పదు. వైద్య నిర్ణయాల కోసం ఎప్పుడూ అర్హత గల వైద్యుడిని సంప్రదించండి.';
  }
  return 'Disclaimer: AROGYAVANI provides general healthcare information only. It does not diagnose diseases, prescribe medications, or recommend changing dosages. Always consult a qualified doctor for medical advice.';
}

/**
 * Checks whether the user's message describes a potential emergency,
 * poisoning, or mental-health crisis and returns immediate safe instructions.
 */
function detectEmergency(text, lang = 'en') {
  const input = String(text || '');
  const isMentalCrisis = MENTAL_CRISIS_PATTERNS.some((re) => re.test(input));
  const isPoison = POISON_PATTERNS.some((re) => re.test(input));
  const isMedical = MEDICAL_EMERGENCY_PATTERNS.some((re) => re.test(input));

  if (!isMentalCrisis && !isPoison && !isMedical) {
    return { isEmergency: false };
  }

  if (isMentalCrisis) {
    return {
      isEmergency: true,
      type: 'mental-health-crisis',
      numbers: [
        { number: '14416', label: lang === 'te' ? 'టెలి-మానస్ (24x7 ఉచితం)' : 'Tele-MANAS (24x7 free)' },
        { number: '1800-891-4416', label: lang === 'te' ? 'టెలి-మానస్ ప్రత్యామ్నాయ నంబర్' : 'Tele-MANAS Alternate' },
        { number: '112', label: lang === 'te' ? 'జాతీయ అత్యవసర నంబర్' : 'National Emergency' },
      ],
      instructions:
        lang === 'te'
          ? 'మీరు ఒంటరిగా లేరు — దయచేసి ఇప్పుడే సహాయం పొందండి. ఉచిత, గోప్యమైన కౌన్సెలింగ్ కోసం 14416 కు కాల్ చేయండి లేదా తక్షణ ప్రమాదం ఉంటే 112 కు కాల్ చేసి నమ్మకమైన కుటుంబ సభ్యుడికి/స్నేహితుడికి తెలియజేయండి.'
          : 'You are not alone — please reach out for immediate support. Call Tele-MANAS at 14416 (free, confidential, 24x7). If you are in immediate danger, call 112 and stay with a trusted family member or friend.',
    };
  }

  if (isPoison) {
    return {
      isEmergency: true,
      type: 'poisoning',
      numbers: [
        { number: '108', label: lang === 'te' ? 'అత్యవసర అంబులెన్స్' : 'Emergency Ambulance' },
        { number: '112', label: lang === 'te' ? 'జాతీయ అత్యవసర నంబర్' : 'National Emergency' },
        { number: '1800-116-117', label: lang === 'te' ? 'జాతీయ విష సమాచార కేంద్రం (AIIMS)' : 'National Poisons Info Centre (AIIMS)' },
      ],
      instructions:
        lang === 'te'
          ? 'ఇది విషప్రయోగ అత్యవసర పరిస్థితి కావచ్చు. వెంటనే 108 లేదా 112 కు కాల్ చేయండి. విష సమాచార మార్గదర్శనం కోసం 1800-116-117 కు కాల్ చేయండి. వైద్యుల సూచన లేకుండా వాంతులు చేయించకండి.'
          : 'This may be a poisoning or overdose emergency. Call 108 or 112 immediately, or contact the AIIMS National Poisons Information Centre at 1800-116-117. Do not induce vomiting unless instructed by a doctor.',
    };
  }

  return {
    isEmergency: true,
    type: 'medical-emergency',
    numbers: [
      { number: '108', label: lang === 'te' ? 'అత్యవసర అంబులెన్స్' : 'Emergency Ambulance' },
      { number: '112', label: lang === 'te' ? 'జాతీయ అత్యవసర నంబర్' : 'National Emergency' },
    ],
    instructions:
      lang === 'te'
        ? 'ఇది తీవ్రమైన వైద్య అత్యవసర పరిస్థితి కావచ్చు. సమాధానం కోసం ఆగకుండా వెంటనే 108 లేదా 112 కు కాల్ చేయండి లేదా సమీప ప్రభుత్వ ఆసుపత్రి అత్యవసర విభాగానికి వెళ్లండి.'
        : 'This could be a serious medical emergency. Do not wait for an online reply — call 108 or 112 immediately or go to the nearest government hospital emergency department.',
  };
}

function detectDiagnosisOrPrescriptionRequest(text) {
  const input = String(text || '');
  return DIAGNOSIS_OR_PRESCRIPTION_PATTERNS.some((re) => re.test(input));
}

function getDiagnosisCaution(lang) {
  if (lang === 'te') {
    return 'AROGYAVANI వ్యాధులను నిర్ధారించలేదు, మందులు సూచించదు లేదా డోసేజీలను మార్చమని సలహా ఇవ్వదు. మీకు వ్యక్తిగతమైన వైద్య పరీక్ష మరియు సలహా కోసం దయచేసి అర్హత గల వైద్యుడిని సంప్రదించండి.';
  }
  return 'AROGYAVANI cannot diagnose a condition, prescribe medication, or advise changing doses. Please consult a qualified doctor for personal evaluation and treatment.';
}

/**
 * Ensures logs never capture sensitive medical text.
 */
function redactForLog(text) {
  const len = typeof text === 'string' ? text.length : 0;
  return `[redacted len=${len}]`;
}

module.exports = {
  detectEmergency,
  detectDiagnosisOrPrescriptionRequest,
  getDiagnosisCaution,
  getDisclaimer,
  redactForLog,
};
