'use strict';

(() => {
  const $ = id => document.getElementById(id);
  const canvas = $('effect'), play = $('play'), pause = $('pause'), loop = $('loop');
  const rates = document.querySelectorAll('[data-rate]');
  const times = [0, 120, 280, 440, 560, 720, 960, 1200];
  const duration = times.at(-1);
  const cast = { x: 160, y: 170, scale: 1 };
  let time = 0, rate = 1, frame = null, last = 0, selected = null;

  const stops = times.map(ms => {
    const button = document.createElement('button');
    button.textContent = ms;
    button.title = `跳到 ${ms} ms`;
    button.onclick = () => seek(ms);
    $('stops').append(button);
    return button;
  });

  function setSlider(id, value) {
    const input = $(id);
    input.value = value;
    input.style.setProperty('--progress', `${100 * (input.value - input.min) / (input.max - input.min)}%`);
    const label = id === 'scale' ? value.toFixed(2) + '×' : String(Math.round(value));
    const output = document.querySelector(`output[for="${id}"]`);
    if (output.value !== label) output.value = label;
  }
  function updateCast() {
    setSlider('x', cast.x);
    setSlider('y', cast.y);
    setSlider('scale', cast.scale);
  }
  function paint() {
    drawTide(time, cast.x, cast.y, cast.scale);
    setSlider('time', time);
    const active = stops[times.indexOf(Math.round(time))];
    if (selected !== active) {
      selected?.removeAttribute('aria-current');
      active?.setAttribute('aria-current', 'true');
      selected = active;
    }
    const phase = time === 0 ? '起始' : time < 345 ? '聚潮' : time < 510 ? '星爆' :
      time < 720 ? '扩散' : time < duration ? '余辉' : '结束';
    if ($('phase').textContent !== phase) $('phase').textContent = phase;
  }
  function running(on) {
    play.setAttribute('aria-pressed', String(on));
    pause.setAttribute('aria-pressed', String(!on));
  }
  function stop() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    running(false);
  }
  function seek(ms) {
    stop();
    time = Math.min(duration, Math.max(0, ms));
    paint();
  }
  function advance(now) {
    time += Math.max(0, now - last) * rate;
    last = Math.max(last, now);
    if (time >= duration) {
      if (loop.checked) time %= duration;
      else return seek(duration);
    }
    paint();
    frame = requestAnimationFrame(advance);
  }
  function start() {
    if (frame !== null) return;
    if (time >= duration) seek(0);
    last = performance.now();
    running(true);
    frame = requestAnimationFrame(advance);
  }
  play.onclick = start;
  pause.onclick = stop;
  $('replay').onclick = () => { seek(0); start(); };
  $('time').oninput = e => seek(e.target.valueAsNumber);
  for (const button of rates) {
    button.onclick = () => {
      rate = Number(button.dataset.rate);
      for (const other of rates) other.setAttribute('aria-pressed', String(other === button));
    };
  }
  for (const id of Object.keys(cast)) {
    $(id).oninput = e => {
      cast[id] = e.target.valueAsNumber;
      setSlider(id, cast[id]);
      paint();
    };
  }
  $('reset').onclick = () => {
    Object.assign(cast, { x: 160, y: 170, scale: 1 });
    updateCast();
    paint();
  };
  function place(e) {
    const box = canvas.getBoundingClientRect();
    cast.x = Math.max(0, Math.min(320, Math.round((e.clientX - box.left) * 320 / box.width)));
    cast.y = Math.max(0, Math.min(320, Math.round((e.clientY - box.top) * 320 / box.height)));
    updateCast();
    paint();
  }
  canvas.onpointerdown = e => {
    canvas.setPointerCapture(e.pointerId);
    place(e);
  };
  canvas.onpointermove = e => { if (canvas.hasPointerCapture(e.pointerId)) place(e); };

  window.renderAt = (ms, x = 160, y = 170, scale = 1) => {
    Object.assign(cast, { x, y, scale });
    updateCast();
    seek(ms);
  };
  updateCast();
  start();
})();
