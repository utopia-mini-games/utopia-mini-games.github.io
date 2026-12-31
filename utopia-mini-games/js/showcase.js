/* Utopia mini games — showcase carousel. No dependencies. */
(function () {
  'use strict';

  var carousel = document.querySelector('[data-carousel]');
  if (!carousel) return;

  var track = carousel.querySelector('[data-carousel-track]');
  var slides = track ? Array.prototype.slice.call(track.querySelectorAll('[data-slide]')) : [];
  if (!track || slides.length < 2) return;

  var dotsWrap = carousel.querySelector('[data-carousel-dots]');
  var prevButton = carousel.querySelector('[data-carousel-prev]');
  var nextButton = carousel.querySelector('[data-carousel-next]');
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var index = 0;
  var paused = false;
  var visible = true;
  var lastManual = 0;
  var scrollTimer = 0;
  var snapTimer = 0;

  function paintDots(nextIndex) {
    index = (nextIndex + slides.length) % slides.length;
    if (!dotsWrap) return;
    Array.prototype.forEach.call(dotsWrap.children, function (dot, dotIndex) {
      if (dotIndex === index) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
  }

  function finishGlide() {
    window.clearTimeout(snapTimer);
    track.classList.remove('is-gliding');
  }

  function releaseSnap() {
    track.classList.add('is-gliding');
    window.clearTimeout(snapTimer);
    snapTimer = window.setTimeout(finishGlide, 2500);
  }

  function goTo(nextIndex) {
    var target = (nextIndex + slides.length) % slides.length;
    var trackRect = track.getBoundingClientRect();
    var slideRect = slides[target].getBoundingClientRect();
    var delta = slideRect.left - trackRect.left;

    if (Math.abs(delta) > 2) {
      if (reduceMotion) {
        track.scrollBy({ left: delta, behavior: 'auto' });
      } else {
        // Mandatory snapping can catch a multi-slide smooth scroll partway
        // through; hold it off until the slide is in place.
        releaseSnap();
        track.scrollBy({ left: delta, behavior: 'smooth' });
      }
    }

    paintDots(target);
  }

  function nearestSlide() {
    var trackRect = track.getBoundingClientRect();
    var center = trackRect.left + trackRect.width / 2;
    var best = 0;
    var bestDistance = Infinity;

    slides.forEach(function (slide, slideIndex) {
      var rect = slide.getBoundingClientRect();
      var distance = Math.abs(rect.left + rect.width / 2 - center);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = slideIndex;
      }
    });

    return best;
  }

  slides.forEach(function (slide, slideIndex) {
    if (!dotsWrap) return;
    var dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'carousel-dot';
    dot.setAttribute('aria-label', 'رفتن به اسلاید ' + (slideIndex + 1) + ': ' + (slide.getAttribute('data-title') || ''));
    dot.addEventListener('click', function () {
      lastManual = Date.now();
      goTo(slideIndex);
    });
    dotsWrap.appendChild(dot);
  });

  if (prevButton) {
    prevButton.addEventListener('click', function () {
      lastManual = Date.now();
      goTo(index - 1);
    });
  }

  if (nextButton) {
    nextButton.addEventListener('click', function () {
      lastManual = Date.now();
      goTo(index + 1);
    });
  }

  track.addEventListener('keydown', function (event) {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      lastManual = Date.now();
      goTo(index + 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      lastManual = Date.now();
      goTo(index - 1);
    }
  });

  track.addEventListener('scroll', function () {
    if (track.classList.contains('is-gliding')) {
      window.clearTimeout(snapTimer);
      snapTimer = window.setTimeout(finishGlide, 200);
    }
    window.clearTimeout(scrollTimer);
    scrollTimer = window.setTimeout(function () {
      paintDots(nearestSlide());
    }, 90);
  }, { passive: true });

  carousel.addEventListener('pointerenter', function () {
    paused = true;
  });

  carousel.addEventListener('pointerleave', function () {
    paused = false;
  });

  carousel.addEventListener('focusin', function () {
    paused = true;
  });

  carousel.addEventListener('focusout', function (event) {
    if (!carousel.contains(event.relatedTarget)) paused = false;
  });

  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
    }, { threshold: 0.35 });
    observer.observe(carousel);
  }

  window.setInterval(function () {
    if (reduceMotion || paused || !visible || document.hidden) return;
    if (Date.now() - lastManual < 12000) return;
    goTo(index + 1);
  }, 7000);

  paintDots(0);
})();
