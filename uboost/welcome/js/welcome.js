/* ЮБуст — welcome-страница: попапы, год в футере, видео.
   Кнопку #openExtension обрабатывает само расширение (content script),
   здесь только гасим переход по href="#". */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;

  // ---------- Кнопка «Открыть ЮБуст» ----------
  var openExtension = doc.getElementById('openExtension');
  if (openExtension) {
    openExtension.addEventListener('click', function (event) {
      event.preventDefault();
    });
  }

  // ---------- Попапы (iOS, Смарт-ТВ) ----------
  var supportsDialog = typeof HTMLDialogElement === 'function' &&
    typeof doc.createElement('dialog').showModal === 'function';
  if (!supportsDialog) root.classList.add('no-dialog');

  var overlay = null;
  var lastTrigger = null;

  function openModal(dialog, trigger) {
    lastTrigger = trigger || null;
    if (supportsDialog) {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
      overlay = doc.createElement('div');
      overlay.className = 'modal-overlay';
      overlay.addEventListener('click', function () { closeModal(dialog); });
      doc.body.appendChild(overlay);
      var closeBtn = dialog.querySelector('[data-close]');
      if (closeBtn) closeBtn.focus();
    }
    root.classList.add('modal-open');
  }

  function closeModal(dialog) {
    if (supportsDialog) {
      if (dialog.open) dialog.close();
    } else {
      dialog.removeAttribute('open');
      if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
      overlay = null;
      onClosed();
    }
  }

  function onClosed() {
    root.classList.remove('modal-open');
    if (lastTrigger && typeof lastTrigger.focus === 'function') lastTrigger.focus();
    lastTrigger = null;
  }

  var triggers = doc.querySelectorAll('[data-modal]');
  for (var i = 0; i < triggers.length; i++) {
    triggers[i].addEventListener('click', function (event) {
      event.preventDefault();
      var dialog = doc.getElementById(this.getAttribute('data-modal'));
      if (dialog) openModal(dialog, this);
    });
  }

  var dialogs = doc.querySelectorAll('dialog.modal');
  for (var j = 0; j < dialogs.length; j++) {
    (function (dialog) {
      var closeBtn = dialog.querySelector('[data-close]');
      if (closeBtn) {
        closeBtn.addEventListener('click', function () { closeModal(dialog); });
      }
      // Клик по затемнению вокруг карточки закрывает попап
      dialog.addEventListener('click', function (event) {
        if (event.target === dialog) closeModal(dialog);
      });
      if (supportsDialog) dialog.addEventListener('close', onClosed);
    })(dialogs[j]);
  }

  if (!supportsDialog) {
    doc.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape' && event.key !== 'Esc') return;
      var opened = doc.querySelector('dialog.modal[open]');
      if (opened) closeModal(opened);
    });
  }

  // ---------- Год в футере ----------
  var year = String(new Date().getFullYear());
  var yearNodes = doc.querySelectorAll('[data-year]');
  for (var k = 0; k < yearNodes.length; k++) {
    if (Number(year) >= 2026) yearNodes[k].textContent = year;
  }

  // ---------- Видео ----------
  var video = doc.querySelector('.pin__video');
  if (video) {
    var reduceMotion = window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      video.removeAttribute('autoplay');
      video.pause();
      video.controls = true;
    } else {
      var playPromise = video.play && video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        // Если автозапуск запрещён браузером — даём запустить вручную
        playPromise.catch(function () { video.controls = true; });
      }
    }
  }
})();
