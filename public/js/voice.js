'use strict';

/**
 * AROGYAVANI — Browser Web Speech API wrapper (Stage 5)
 * Supports Telugu (te-IN) and English (en-IN) STT & TTS with honest
 * capability detection and graceful text fallback on every device.
 * Zero API keys, zero external servers, zero audio stored.
 */
(function (root) {
  function getSpeechRecognitionCtor(win) {
    if (!win) return null;
    return win.SpeechRecognition || win.webkitSpeechRecognition || null;
  }

  function mapLangTag(lang) {
    return lang === 'te' ? 'te-IN' : 'en-IN';
  }

  function createVoiceController(win) {
    const host = win || (typeof window !== 'undefined' ? window : null);
    let recognition = null;
    let listening = false;
    let speaking = false;

    function isRecognitionSupported() {
      return Boolean(getSpeechRecognitionCtor(host));
    }

    function isSynthesisSupported() {
      return Boolean(host && 'speechSynthesis' in host && host.SpeechSynthesisUtterance);
    }

    function getVoices() {
      if (!isSynthesisSupported() || typeof host.speechSynthesis.getVoices !== 'function') {
        return [];
      }
      return host.speechSynthesis.getVoices() || [];
    }

    function findVoiceForLang(lang) {
      const voices = getVoices();
      const targetTag = mapLangTag(lang).toLowerCase();
      const baseCode = lang === 'te' ? 'te' : 'en';

      return (
        voices.find((v) => v.lang && v.lang.toLowerCase() === targetTag) ||
        voices.find((v) => v.lang && v.lang.toLowerCase().startsWith(`${baseCode}-`)) ||
        voices.find((v) => v.lang && v.lang.toLowerCase() === baseCode) ||
        null
      );
    }

    function hasVoiceForLang(lang) {
      return Boolean(findVoiceForLang(lang));
    }

    function getCapabilities(lang) {
      const voices = getVoices();
      return {
        sttSupported: isRecognitionSupported(),
        ttsSupported: isSynthesisSupported(),
        voicesLoaded: voices.length > 0,
        hasLanguageVoice: hasVoiceForLang(lang),
        langTag: mapLangTag(lang),
      };
    }

    function stopListening() {
      if (recognition && listening) {
        try {
          recognition.stop();
        } catch (_err) {
          // Safe no-op if already stopped
        }
      }
      listening = false;
    }

    function startListening(options) {
      const opts = options || {};
      const lang = opts.lang === 'te' ? 'te' : 'en';
      const onStateChange = opts.onStateChange || function () {};
      const onInterim = opts.onInterim || function () {};
      const onFinal = opts.onFinal || function () {};
      const onError = opts.onError || function () {};

      const Ctor = getSpeechRecognitionCtor(host);
      if (!Ctor) {
        onError('unsupported');
        return false;
      }

      if (listening) {
        stopListening();
      }

      // Stop TTS while listening so the mic doesn't transcribe the speaker
      stopSpeaking();

      try {
        recognition = new Ctor();
      } catch (_err) {
        onError('unsupported');
        return false;
      }

      recognition.lang = mapLangTag(lang);
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      let finalTranscript = '';

      recognition.onstart = () => {
        listening = true;
        onStateChange(true);
      };

      recognition.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          const text = result && result[0] ? result[0].transcript : '';
          if (result.isFinal) {
            finalTranscript += text;
          } else {
            interim += text;
          }
        }
        if (interim.trim()) {
          onInterim(interim.trim());
        }
        if (finalTranscript.trim()) {
          onFinal(finalTranscript.trim());
        }
      };

      recognition.onerror = (event) => {
        const code = (event && event.error) || 'unknown';
        listening = false;
        onStateChange(false);
        onError(code);
      };

      recognition.onend = () => {
        listening = false;
        onStateChange(false);
      };

      try {
        recognition.start();
        return true;
      } catch (_err) {
        listening = false;
        onStateChange(false);
        onError('start-failed');
        return false;
      }
    }

    function stopSpeaking() {
      if (isSynthesisSupported() && typeof host.speechSynthesis.cancel === 'function') {
        try {
          host.speechSynthesis.cancel();
        } catch (_err) {
          // Safe no-op
        }
      }
      speaking = false;
    }

    function speak(text, lang, callbacks) {
      const cb = callbacks || {};
      const onStart = cb.onStart || function () {};
      const onEnd = cb.onEnd || function () {};
      const onError = cb.onError || function () {};

      if (!isSynthesisSupported()) {
        onError('unsupported');
        return false;
      }

      const cleanText = String(text || '').trim();
      if (!cleanText) {
        return false;
      }

      const activeLang = lang === 'te' ? 'te' : 'en';
      const voice = findVoiceForLang(activeLang);

      // Avoid silently reading Telugu text with a wrong-language voice
      if (activeLang === 'te' && !voice) {
        onError('voice-missing');
        return false;
      }

      stopSpeaking();

      const utterance = new host.SpeechSynthesisUtterance(cleanText);
      utterance.lang = voice ? voice.lang : mapLangTag(activeLang);
      if (voice) {
        utterance.voice = voice;
      }
      utterance.rate = 0.95;

      utterance.onstart = () => {
        speaking = true;
        onStart();
      };

      utterance.onend = () => {
        speaking = false;
        onEnd();
      };

      utterance.onerror = () => {
        speaking = false;
        onError('synthesis-error');
      };

      try {
        host.speechSynthesis.speak(utterance);
        return true;
      } catch (_err) {
        speaking = false;
        onError('synthesis-error');
        return false;
      }
    }

    function onVoicesChanged(handler) {
      if (isSynthesisSupported() && typeof host.speechSynthesis.addEventListener === 'function') {
        host.speechSynthesis.addEventListener('voiceschanged', handler);
      }
    }

    return {
      mapLangTag,
      isRecognitionSupported,
      isSynthesisSupported,
      findVoiceForLang,
      hasVoiceForLang,
      getCapabilities,
      startListening,
      stopListening,
      speak,
      stopSpeaking,
      onVoicesChanged,
      isListening: () => listening,
      isSpeaking: () => speaking,
    };
  }

  const exported = {
    createVoiceController,
    mapLangTag,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
  if (root && typeof window !== 'undefined') {
    root.ArogyavaniVoice = createVoiceController(window);
  }
})(typeof window !== 'undefined' ? window : globalThis);
