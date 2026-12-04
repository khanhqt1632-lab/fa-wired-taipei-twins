(function (root) {
  'use strict';
  root.FAWired = root.FAWired || {};

  var ctx = null;
  var enabled = true;

  function getCtx() {
    if (!enabled) return null;
    if (!ctx && (window.AudioContext || window.webkitAudioContext)) {
      var AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, delay) {
    var c = getCtx();
    if (!c) return;
    var t0 = c.currentTime + (delay || 0);
    var osc = c.createOscillator();
    var gain = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(vol || 0.06, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  root.FAWired.Audio = {
    isEnabled: function () { return enabled; },
    setEnabled: function (v) { enabled = !!v; },
    toggle: function () { enabled = !enabled; return enabled; },
    click: function () { tone(760, 0.045, 'triangle', 0.05); },
    relay: function () { tone(240, 0.04, 'square', 0.05); tone(520, 0.03, 'triangle', 0.04, 0.03); },
    beepTrouble: function () { tone(1850, 0.14, 'sine', 0.04); },
    alarmTemporal3: function () {
      tone(2900, 0.18, 'sawtooth', 0.035, 0);
      tone(2900, 0.18, 'sawtooth', 0.035, 0.25);
      tone(2900, 0.18, 'sawtooth', 0.035, 0.50);
    },
    paChime: function () {
      tone(523.25, 0.22, 'sine', 0.05, 0);
      tone(659.25, 0.22, 'sine', 0.05, 0.18);
      tone(783.99, 0.35, 'sine', 0.05, 0.36);
    },
    success: function () {
      tone(587.33, 0.10, 'triangle', 0.04, 0);
      tone(880.00, 0.18, 'triangle', 0.05, 0.09);
    }
  };
})(window);
