'use strict';

/**
 * Interactive bilingual Healthcare Information Assistant (Stage 4: text mode).
 * Conversations remain strictly in page memory and are never saved by default.
 * Voice controls (STT/TTS) will connect in Stage 5.
 */
(function () {
  const QUICK_PROMPTS = {
    en: [
      'How does ORS help with dehydration?',
      'How can families prevent dengue at home?',
      'What warning signs mean I should visit a PHC or hospital?',
      'Where can I get free mental health support in India?',
    ],
    te: [
      'నిర్జలీకరణం (డీహైడ్రేషన్) లో ORS ఎలా సహాయపడుతుంది?',
      'ఇంట్లో డెంగ్యూ రాకుండా ఎలా జాగ్రత్తలు తీసుకోవాలి?',
      'ఏ లక్షణాలు ఉంటే వెంటనే PHC లేదా ఆసుపత్రికి వెళ్లాలి?',
      'భారతదేశంలో ఉచిత మానసిక ఆరోగ్య సహాయం ఎక్కడ దొరుకుతుంది?',
    ],
  };

  let isSubmitting = false;
  let activeSpeakButton = null;

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (typeof text === 'string') node.textContent = text;
    return node;
  }

  function safeExternalUrl(rawUrl) {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.href;
      }
    } catch (_err) {
      // Ignore invalid URL
    }
    return null;
  }

  function sanitizeTel(number) {
    return String(number || '').replace(/[^0-9+]/g, '');
  }

  async function loadAssistantStatus() {
    const banner = document.getElementById('ai-status-banner');
    if (!banner || !window.ArogyavaniApi || !window.ArogyavaniI18n) return;

    const { t } = window.ArogyavaniI18n;
    try {
      const status = await window.ArogyavaniApi.getJson('/api/assistant/status');
      if (status.aiConfigured) {
        banner.className = 'notice notice--success';
        banner.replaceChildren(
          el('strong', '', t('assistantAiReadyTitle')),
          el('span', '', `${t('assistantAiReadyBody')} (${status.model})`)
        );
      } else {
        banner.className = 'notice notice--warning';
        banner.replaceChildren(
          el('strong', '', t('assistantAiMissingTitle')),
          el('span', '', t('assistantAiMissingBody'))
        );
      }
    } catch (_err) {
      banner.className = 'notice notice--warning';
      banner.replaceChildren(el('strong', '', t('statusError')));
    }
  }

  function renderQuickPrompts() {
    const container = document.getElementById('quick-prompts');
    const input = document.getElementById('assistant-input');
    if (!container || !input || !window.ArogyavaniI18n) return;

    const lang = window.ArogyavaniI18n.getLanguage();
    const prompts = QUICK_PROMPTS[lang] || QUICK_PROMPTS.en;
    const frag = document.createDocumentFragment();

    prompts.forEach((text) => {
      const chip = el('button', 'filter-chip', text);
      chip.type = 'button';
      chip.addEventListener('click', () => {
        input.value = text;
        input.focus();
      });
      frag.appendChild(chip);
    });

    container.replaceChildren(frag);
  }

  function removeEmptyState() {
    const empty = document.getElementById('chat-empty');
    if (empty) empty.remove();
  }

  function appendUserMessage(text) {
    const thread = document.getElementById('chat-thread');
    if (!thread) return;
    removeEmptyState();

    const bubble = el('div', 'chat-msg chat-msg--user');
    bubble.appendChild(el('div', 'chat-msg__role', window.ArogyavaniI18n.t('chatYouLabel')));
    bubble.appendChild(el('p', 'chat-msg__text', text));
    thread.appendChild(bubble);
    thread.scrollTop = thread.scrollHeight;
  }

  function renderSourcesList(sources) {
    const { t } = window.ArogyavaniI18n;
    const box = el('div', 'chat-sources');
    box.appendChild(el('div', 'chat-sources__title', t('chatSourcesLabel')));

    const list = el('ul', 'chat-sources__list');
    sources.forEach((src) => {
      const li = el('li');
      const validUrl = safeExternalUrl(src.url);
      if (validUrl) {
        const link = el('a', '', src.name);
        link.href = validUrl;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        li.appendChild(link);
      } else {
        li.appendChild(el('span', '', src.name));
      }
      if (src.lastReviewed) {
        li.appendChild(el('span', 'chat-sources__date', ` (${t('chatReviewedLabel')}: ${src.lastReviewed})`));
      }
      if (src.description) {
        li.appendChild(el('div', 'chat-sources__desc', src.description));
      }
      list.appendChild(li);
    });
    box.appendChild(list);
    return box;
  }

  function setVoiceFeedback(message) {
    const feedback = document.getElementById('voice-feedback');
    if (feedback) {
      feedback.textContent = message || '';
    }
  }

  function resetSpeakButton() {
    if (activeSpeakButton && window.ArogyavaniI18n) {
      activeSpeakButton.textContent = window.ArogyavaniI18n.t('voiceListenBtn');
      activeSpeakButton.setAttribute('aria-pressed', 'false');
    }
    activeSpeakButton = null;
  }

  function getVoiceErrorMessage(code) {
    const { t } = window.ArogyavaniI18n;
    const map = {
      unsupported: t('voiceErrUnsupported'),
      'not-allowed': t('voiceErrDenied'),
      'service-not-allowed': t('voiceErrDenied'),
      'no-speech': t('voiceErrNoSpeech'),
      'audio-capture': t('voiceErrNoMic'),
      network: t('voiceErrNetwork'),
      'language-not-supported': t('voiceErrLangUnsupported'),
      'voice-missing': t('voiceErrVoiceMissing'),
      'synthesis-error': t('voiceErrSynthesis'),
    };
    return map[code] || t('voiceErrGeneric');
  }

  function updateVoiceStatusBar() {
    const bar = document.getElementById('voice-status-bar');
    const micBtn = document.getElementById('assistant-mic');
    const autoRead = document.getElementById('auto-read-toggle');
    if (!bar || !window.ArogyavaniVoice || !window.ArogyavaniI18n) return;

    const { getLanguage, t } = window.ArogyavaniI18n;
    const lang = getLanguage();
    const caps = window.ArogyavaniVoice.getCapabilities(lang);

    const sttText = caps.sttSupported
      ? `${t('voiceStatusStt')}: ${t('voiceReady')} (${caps.langTag})`
      : `${t('voiceStatusStt')}: ${t('voiceFallbackText')}`;

    let ttsText;
    if (!caps.ttsSupported) {
      ttsText = `${t('voiceStatusTts')}: ${t('voiceFallbackText')}`;
    } else if (lang === 'te' && caps.voicesLoaded && !caps.hasLanguageVoice) {
      ttsText = `${t('voiceStatusTts')}: ${t('voiceTePackMissing')}`;
    } else {
      ttsText = `${t('voiceStatusTts')}: ${t('voiceReady')} (${caps.langTag})`;
    }

    bar.replaceChildren(
      el('span', `voice-pill${caps.sttSupported ? ' voice-pill--ok' : ''}`, sttText),
      el('span', `voice-pill${caps.ttsSupported && (!caps.voicesLoaded || caps.hasLanguageVoice || lang === 'en') ? ' voice-pill--ok' : ''}`, ttsText)
    );

    if (micBtn) {
      micBtn.disabled = !caps.sttSupported;
      if (!caps.sttSupported) {
        micBtn.textContent = t('voiceMicUnavailableBtn');
      } else if (!window.ArogyavaniVoice.isListening()) {
        micBtn.textContent = t('voiceMicStartBtn');
      }
    }

    if (autoRead && !caps.ttsSupported) {
      autoRead.checked = false;
      autoRead.disabled = true;
    }
  }

  function handleSpeakText(text, lang, buttonEl) {
    if (!window.ArogyavaniVoice || !window.ArogyavaniI18n) return;
    const { t } = window.ArogyavaniI18n;

    if (activeSpeakButton === buttonEl && window.ArogyavaniVoice.isSpeaking()) {
      window.ArogyavaniVoice.stopSpeaking();
      resetSpeakButton();
      return;
    }

    resetSpeakButton();
    setVoiceFeedback('');

    const ok = window.ArogyavaniVoice.speak(text, lang, {
      onStart: () => {
        activeSpeakButton = buttonEl || null;
        if (buttonEl) {
          buttonEl.textContent = t('voiceStopSpeakingBtn');
          buttonEl.setAttribute('aria-pressed', 'true');
        }
      },
      onEnd: () => {
        resetSpeakButton();
      },
      onError: (code) => {
        resetSpeakButton();
        setVoiceFeedback(getVoiceErrorMessage(code));
      },
    });

    if (!ok && buttonEl) {
      buttonEl.setAttribute('aria-pressed', 'false');
    }
  }

  function toggleMic() {
    const input = document.getElementById('assistant-input');
    const micBtn = document.getElementById('assistant-mic');
    if (!input || !micBtn || !window.ArogyavaniVoice || !window.ArogyavaniI18n) return;

    const { getLanguage, t } = window.ArogyavaniI18n;
    const lang = getLanguage();

    if (window.ArogyavaniVoice.isListening()) {
      window.ArogyavaniVoice.stopListening();
      return;
    }

    setVoiceFeedback(t('voiceListeningHint'));
    const existingText = input.value.trim();

    window.ArogyavaniVoice.startListening({
      lang,
      onStateChange: (isListening) => {
        micBtn.setAttribute('aria-pressed', isListening ? 'true' : 'false');
        micBtn.classList.toggle('is-listening', isListening);
        micBtn.textContent = isListening ? t('voiceMicStopBtn') : t('voiceMicStartBtn');
        if (!isListening && document.getElementById('voice-feedback')?.textContent === t('voiceListeningHint')) {
          setVoiceFeedback('');
        }
      },
      onInterim: (interim) => {
        input.value = existingText ? `${existingText} ${interim}` : interim;
      },
      onFinal: (finalTranscript) => {
        input.value = existingText ? `${existingText} ${finalTranscript}` : finalTranscript;
        setVoiceFeedback(t('voiceTranscribedHint'));
        input.focus();
      },
      onError: (code) => {
        setVoiceFeedback(getVoiceErrorMessage(code));
      },
    });
  }

  function appendAssistantResponse(data) {
    const thread = document.getElementById('chat-thread');
    if (!thread) return;
    removeEmptyState();

    const { t } = window.ArogyavaniI18n;
    const bubble = el(
      'div',
      `chat-msg chat-msg--assistant${data.emergency ? ' chat-msg--emergency' : ''}`
    );

    bubble.appendChild(el('div', 'chat-msg__role', 'AROGYAVANI'));

    let speakableText = '';

    if (data.emergency && data.emergencyInfo) {
      const alertTitle = el('div', 'chat-emergency-title', t('chatEmergencyTitle'));
      bubble.appendChild(alertTitle);
      bubble.appendChild(el('p', 'chat-msg__text', data.emergencyInfo.instructions));
      speakableText = data.emergencyInfo.instructions;

      const btnRow = el('div', 'helpline-card__actions');
      (data.emergencyInfo.numbers || []).forEach((n) => {
        const link = el('a', 'btn btn--danger', `${t('helplineCallBtn')} ${n.number} — ${n.label}`);
        link.href = `tel:${sanitizeTel(n.number)}`;
        btnRow.appendChild(link);
      });
      bubble.appendChild(btnRow);
    } else {
      if (data.safetyNotice) {
        const caution = el('div', 'notice notice--warning chat-subnotice');
        caution.appendChild(el('span', '', data.safetyNotice));
        bubble.appendChild(caution);
      }

      if (data.answer) {
        speakableText = data.answer;
        data.answer
          .split(/\n{2,}/)
          .map((p) => p.trim())
          .filter(Boolean)
          .forEach((paragraph) => {
            bubble.appendChild(el('p', 'chat-msg__text', paragraph));
          });
      } else if (data.message) {
        speakableText = data.message;
        const info = el('div', 'notice chat-subnotice');
        info.appendChild(el('strong', '', `${t('chatAiStatusLabel')}: ${data.aiStatus}`));
        info.appendChild(el('span', '', data.message));
        bubble.appendChild(info);
      }
    }

    if (Array.isArray(data.sources) && data.sources.length > 0) {
      bubble.appendChild(renderSourcesList(data.sources));
    }

    if (data.disclaimer) {
      bubble.appendChild(el('p', 'chat-disclaimer', data.disclaimer));
    }

    const footerRow = el('div', 'chat-footer-row');
    footerRow.appendChild(el('div', 'chat-meta', t('chatNotSavedLabel')));

    let speakBtn = null;
    if (speakableText && window.ArogyavaniVoice && window.ArogyavaniVoice.isSynthesisSupported()) {
      speakBtn = el('button', 'btn btn--secondary btn--xs', t('voiceListenBtn'));
      speakBtn.type = 'button';
      speakBtn.setAttribute('aria-pressed', 'false');
      const replyLang = data.language || window.ArogyavaniI18n.getLanguage();
      speakBtn.addEventListener('click', () => handleSpeakText(speakableText, replyLang, speakBtn));
      footerRow.appendChild(speakBtn);
    }

    bubble.appendChild(footerRow);

    thread.appendChild(bubble);
    thread.scrollTop = thread.scrollHeight;

    const autoRead = document.getElementById('auto-read-toggle');
    if (autoRead && autoRead.checked && speakableText && speakBtn) {
      const replyLang = data.language || window.ArogyavaniI18n.getLanguage();
      handleSpeakText(speakableText, replyLang, speakBtn);
    }
  }

  function appendErrorMessage(message) {
    const thread = document.getElementById('chat-thread');
    if (!thread) return;
    removeEmptyState();
    const box = el('div', 'notice notice--warning chat-msg');
    box.appendChild(el('strong', '', message));
    thread.appendChild(box);
    thread.scrollTop = thread.scrollHeight;
  }

  function clearChat() {
    if (window.ArogyavaniVoice) {
      window.ArogyavaniVoice.stopSpeaking();
      resetSpeakButton();
    }
    setVoiceFeedback('');
    const thread = document.getElementById('chat-thread');
    if (!thread || !window.ArogyavaniI18n) return;
    const empty = el('p', 'muted', window.ArogyavaniI18n.t('chatEmptyState'));
    empty.id = 'chat-empty';
    thread.replaceChildren(empty);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;

    const input = document.getElementById('assistant-input');
    const sendBtn = document.getElementById('assistant-send');
    if (!input || !window.ArogyavaniApi || !window.ArogyavaniI18n) return;

    const question = input.value.trim();
    const { getLanguage, t } = window.ArogyavaniI18n;
    const language = getLanguage();

    if (!question) {
      input.focus();
      return;
    }

    isSubmitting = true;
    if (sendBtn) {
      sendBtn.disabled = true;
      sendBtn.textContent = t('assistantSendingBtn');
    }

    appendUserMessage(question);
    input.value = '';

    try {
      const response = await window.ArogyavaniApi.postJson('/api/assistant/ask', {
        question,
        language,
      });
      appendAssistantResponse(response);
    } catch (err) {
      appendErrorMessage(err.message || t('assistantSendError'));
    } finally {
      isSubmitting = false;
      if (sendBtn) {
        sendBtn.disabled = false;
        sendBtn.textContent = t('assistantSendBtn');
      }
      input.focus();
    }
  }

  function updatePlaceholders() {
    const input = document.getElementById('assistant-input');
    if (input && window.ArogyavaniI18n) {
      input.placeholder = window.ArogyavaniI18n.t('assistantInputPlaceholder');
    }
  }

  function initAssistant() {
    const form = document.getElementById('assistant-form');
    const clearBtn = document.getElementById('assistant-clear');
    const micBtn = document.getElementById('assistant-mic');

    if (form) form.addEventListener('submit', handleSubmit);
    if (clearBtn) clearBtn.addEventListener('click', clearChat);
    if (micBtn) micBtn.addEventListener('click', toggleMic);

    updatePlaceholders();
    renderQuickPrompts();
    loadAssistantStatus();
    updateVoiceStatusBar();

    if (window.ArogyavaniVoice) {
      window.ArogyavaniVoice.onVoicesChanged(updateVoiceStatusBar);
    }

    window.addEventListener('arogyavani:langchange', () => {
      if (window.ArogyavaniVoice) {
        window.ArogyavaniVoice.stopSpeaking();
        window.ArogyavaniVoice.stopListening();
        resetSpeakButton();
      }
      setVoiceFeedback('');
      updatePlaceholders();
      renderQuickPrompts();
      loadAssistantStatus();
      updateVoiceStatusBar();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAssistant);
  } else {
    initAssistant();
  }
})();
