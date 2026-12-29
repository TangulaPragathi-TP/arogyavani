'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createVoiceController, mapLangTag } = require('../public/js/voice');

describe('Stage 5 — Web Speech API Voice Controller', () => {
  it('maps languages to Indian speech locale tags', () => {
    assert.equal(mapLangTag('en'), 'en-IN');
    assert.equal(mapLangTag('te'), 'te-IN');
  });

  it('gracefully falls back when browser has no STT or TTS support', () => {
    const voice = createVoiceController({});
    assert.equal(voice.isRecognitionSupported(), false);
    assert.equal(voice.isSynthesisSupported(), false);

    const caps = voice.getCapabilities('te');
    assert.equal(caps.sttSupported, false);
    assert.equal(caps.ttsSupported, false);
    assert.equal(caps.hasLanguageVoice, false);

    let sttError = null;
    assert.equal(
      voice.startListening({ lang: 'te', onError: (code) => { sttError = code; } }),
      false
    );
    assert.equal(sttError, 'unsupported');

    let ttsError = null;
    assert.equal(
      voice.speak('నమస్కారం', 'te', { onError: (code) => { ttsError = code; } }),
      false
    );
    assert.equal(ttsError, 'unsupported');
  });

  it('selects matching te-IN/en-IN voices and refuses garbled fallback when Telugu voice is missing', () => {
    let spokenUtterance = null;

    class MockUtterance {
      constructor(text) {
        this.text = text;
        this.lang = '';
        this.voice = null;
      }
    }

    const mockWindow = {
      SpeechSynthesisUtterance: MockUtterance,
      speechSynthesis: {
        getVoices: () => [
          { name: 'English India', lang: 'en-IN' },
          { name: 'English US', lang: 'en-US' },
        ],
        speak: (u) => {
          spokenUtterance = u;
        },
        cancel: () => {},
      },
    };

    const voice = createVoiceController(mockWindow);
    assert.equal(voice.hasVoiceForLang('en'), true);
    assert.equal(voice.hasVoiceForLang('te'), false);

    // Telugu voice missing should report voice-missing instead of speaking with English voice
    let teError = null;
    const teOk = voice.speak('నమస్కారం', 'te', { onError: (e) => { teError = e; } });
    assert.equal(teOk, false);
    assert.equal(teError, 'voice-missing');
    assert.equal(spokenUtterance, null);

    // English should pick en-IN over en-US
    const enOk = voice.speak('Hello', 'en');
    assert.equal(enOk, true);
    assert.equal(spokenUtterance.voice.name, 'English India');
    assert.equal(spokenUtterance.lang, 'en-IN');
  });

  it('uses SpeechRecognition with correct locale and emits final transcripts', () => {
    let instance = null;

    class MockRecognition {
      constructor() {
        instance = this;
      }
      start() {
        this.onstart();
        this.onresult({
          resultIndex: 0,
          results: [{ isFinal: true, 0: { transcript: 'How does ORS work?' } }],
        });
        this.onend();
      }
      stop() {
        this.onend();
      }
    }

    const voice = createVoiceController({ SpeechRecognition: MockRecognition });
    let finalText = '';
    const states = [];

    const started = voice.startListening({
      lang: 'en',
      onStateChange: (s) => states.push(s),
      onFinal: (t) => { finalText = t; },
    });

    assert.equal(started, true);
    assert.equal(instance.lang, 'en-IN');
    assert.equal(finalText, 'How does ORS work?');
    assert.deepEqual(states, [true, false]);
  });
});
