document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  function resetStickyInteractiveStates() {
    document.querySelectorAll('.ticket.is-touched').forEach((el) => {
      el.classList.remove('is-touched');
    });

    const activeEl = document.activeElement;
    if (
      activeEl &&
      (activeEl.classList.contains('ticket') ||
        activeEl.classList.contains('ticket-buy') ||
        activeEl.classList.contains('platform-btn') ||
        activeEl.closest('.ticket'))
    ) {
      activeEl.blur();
    }
  }

  window.addEventListener('pageshow', resetStickyInteractiveStates);
  window.addEventListener('focus', resetStickyInteractiveStates);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      resetStickyInteractiveStates();
    }
  });

  // =========================================================================
  // 1. БЕСКОНЕЧНАЯ КАРУСЕЛЬ КЛИПОВ + МОДАЛКА ВИДЕО (YOUTUBE / MP4)
  // =========================================================================
  try {
    const clipsTrack = document.getElementById('clipsTrack');
    const clipsViewport = document.getElementById('clipsViewport');
    const clipPrevBtn = document.getElementById('clipPrev');
    const clipNextBtn = document.getElementById('clipNext');

    const videoModal = document.getElementById('videoModal');
    const videoModalTitle = document.getElementById('videoModalTitle');
    const videoExternalLink = document.getElementById('videoExternalLink');
    const videoStage = document.getElementById('videoStage');
    const videoFileHint = document.getElementById('videoFileHint');
    const closeVideoModalBtn = document.getElementById('closeVideoModal');

    function extractYouTubeId(url) {
      if (!url) return null;
      const match = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
      return match ? match[1] : null;
    }

    function openVideoModal(title, videoUrl) {
      if (!videoModal || !videoStage) return;
      if (videoModalTitle) videoModalTitle.textContent = `MIA BOYKA — ${title}`;

      const ytId = extractYouTubeId(videoUrl);
      const isFileProtocol = window.location.protocol === 'file:';

      if (videoExternalLink) {
        if (ytId) {
          videoExternalLink.href = `https://www.youtube.com/watch?v=${ytId}`;
          videoExternalLink.hidden = false;
        } else {
          videoExternalLink.hidden = true;
        }
      }

      if (videoFileHint) {
        videoFileHint.hidden = !(ytId && isFileProtocol);
      }

      if (ytId) {
        videoStage.innerHTML = `
          <iframe
            src="https://www.youtube.com/embed/${ytId}?autoplay=1&rel=0"
            title="${title}"
            referrerpolicy="strict-origin-when-cross-origin"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
            allowfullscreen
          ></iframe>
        `;
      } else if (videoUrl) {
        videoStage.innerHTML = `
          <video src="${videoUrl}" controls autoplay playsinline></video>
        `;
      }

      videoModal.hidden = false;
    }

    function closeVideoModal() {
      if (!videoModal || !videoStage) return;
      videoModal.hidden = true;
      videoStage.innerHTML = '';
      if (videoFileHint) videoFileHint.hidden = true;
    }

    if (closeVideoModalBtn) {
      closeVideoModalBtn.addEventListener('click', closeVideoModal);
    }

    if (videoModal) {
      videoModal.addEventListener('click', (e) => {
        if (e.target === videoModal) closeVideoModal();
      });
    }

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && videoModal && !videoModal.hidden) {
        closeVideoModal();
      }
    });

    if (clipsTrack && clipsViewport) {
      const originalItems = Array.from(clipsTrack.querySelectorAll('.clip-item'));
      const realCount = originalItems.length;

      if (realCount > 0) {
        let initialRealIdx = originalItems.findIndex((el) => el.classList.contains('active'));
        if (initialRealIdx < 0) initialRealIdx = 1;

        const prependClones = originalItems.map((node) => {
          const clone = node.cloneNode(true);
          clone.classList.remove('active');
          return clone;
        });
        const appendClones = originalItems.map((node) => {
          const clone = node.cloneNode(true);
          clone.classList.remove('active');
          return clone;
        });

        clipsTrack.innerHTML = '';
        prependClones.forEach((clone) => clipsTrack.appendChild(clone));
        originalItems.forEach((node) => {
          node.classList.remove('active');
          clipsTrack.appendChild(node);
        });
        appendClones.forEach((clone) => clipsTrack.appendChild(clone));

        const allClips = Array.from(clipsTrack.querySelectorAll('.clip-item'));
        let currentIdx = realCount + initialRealIdx;
        let currentTranslate = 0;
        let wrapFrameId = null;

        function getClipMetrics() {
          const w = window.innerWidth;
          if (w <= 520) return { side: 200, active: 266, gap: 22 };
          if (w <= 768) return { side: 230, active: 310, gap: 22 };
          if (w <= 1150) return { side: 300, active: 440, gap: 22 };
          return { side: 380, active: 540, gap: 22 };
        }

        function getTranslateForIndex(idx) {
          const { side, active, gap } = getClipMetrics();
          const viewportW = clipsViewport.clientWidth;
          const activeCenter = idx * (side + gap) + active / 2;
          return viewportW / 2 - activeCenter;
        }

        function applyClipPosition(animate = true) {
          if (wrapFrameId) {
            cancelAnimationFrame(wrapFrameId);
            wrapFrameId = null;
          }

          if (!animate) {
            clipsTrack.classList.add('no-transition');
          } else {
            clipsTrack.classList.remove('no-transition');
          }

          allClips.forEach((el, i) => el.classList.toggle('active', i === currentIdx));
          currentTranslate = getTranslateForIndex(currentIdx);
          clipsTrack.style.transform = `translate3d(${currentTranslate.toFixed(1)}px, 0, 0)`;

          if (!animate) {
            void clipsTrack.offsetHeight;
            wrapFrameId = requestAnimationFrame(() => {
              wrapFrameId = requestAnimationFrame(() => {
                clipsTrack.classList.remove('no-transition');
                wrapFrameId = null;
              });
            });
          }
        }

        function normalizeInfiniteIndex() {
          if (currentIdx < realCount) {
            currentIdx += realCount;
            applyClipPosition(false);
          } else if (currentIdx >= realCount * 2) {
            currentIdx -= realCount;
            applyClipPosition(false);
          }
        }

        function goToClip(nextIdx) {
          currentIdx = nextIdx;
          applyClipPosition(true);
        }

        function stepClip(delta) {
          normalizeInfiniteIndex();
          currentIdx += delta;
          applyClipPosition(true);
        }

        clipsTrack.addEventListener('transitionend', (e) => {
          if (e.target !== clipsTrack || e.propertyName !== 'transform') return;
          normalizeInfiniteIndex();
        });

        function findClosestClipToCenter(liveTranslate) {
          const { side, active, gap } = getClipMetrics();
          const viewportCenter = clipsViewport.clientWidth / 2;

          let bestIdx = currentIdx;
          let minDist = Infinity;
          let cursorX = 0;

          for (let i = 0; i < allClips.length; i++) {
            const itemWidth = i === currentIdx ? active : side;
            const itemCenterInViewport = liveTranslate + cursorX + itemWidth / 2;
            const dist = Math.abs(itemCenterInViewport - viewportCenter);
            if (dist < minDist) {
              minDist = dist;
              bestIdx = i;
            }
            cursorX += itemWidth + gap;
          }

          return bestIdx;
        }

        let isClipDragging = false;
        let clipStartX = 0;
        let clipDragDelta = 0;
        let clipMoved = false;

        function startClipDrag(clientX) {
          normalizeInfiniteIndex();
          isClipDragging = true;
          clipStartX = clientX;
          clipDragDelta = 0;
          clipMoved = false;
          clipsViewport.classList.add('dragging');
        }

        function moveClipDrag(clientX) {
          if (!isClipDragging) return;
          clipDragDelta = clientX - clipStartX;
          if (Math.abs(clipDragDelta) > 6) clipMoved = true;
          clipsTrack.style.transform = `translate3d(${(currentTranslate + clipDragDelta).toFixed(1)}px, 0, 0)`;
        }

        function endClipDrag() {
          if (!isClipDragging) return;
          isClipDragging = false;
          clipsViewport.classList.remove('dragging');

          if (!clipMoved || Math.abs(clipDragDelta) < 6) {
            applyClipPosition(true);
            return;
          }

          const liveTranslate = currentTranslate + clipDragDelta;
          const closestIdx = findClosestClipToCenter(liveTranslate);
          goToClip(closestIdx);
        }

        clipsViewport.addEventListener('mousedown', (e) => {
          if (e.button !== 0) return;
          e.preventDefault();
          startClipDrag(e.clientX);
        });
        window.addEventListener('mousemove', (e) => moveClipDrag(e.clientX));
        window.addEventListener('mouseup', endClipDrag);

        clipsViewport.addEventListener('touchstart', (e) => {
          if (e.touches.length === 1) startClipDrag(e.touches[0].clientX);
        }, { passive: true });
        clipsViewport.addEventListener('touchmove', (e) => {
          if (e.touches.length === 1) moveClipDrag(e.touches[0].clientX);
        }, { passive: true });
        clipsViewport.addEventListener('touchend', endClipDrag);

        let wheelAccum = 0;
        let wheelResetTimer = null;
        clipsViewport.addEventListener('wheel', (e) => {
          const horiz = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
          if (Math.abs(horiz) > 4) {
            e.preventDefault();
            wheelAccum += horiz;
            clearTimeout(wheelResetTimer);
            wheelResetTimer = setTimeout(() => {
              wheelAccum = 0;
            }, 130);

            if (Math.abs(wheelAccum) >= 40) {
              const dir = wheelAccum > 0 ? 1 : -1;
              wheelAccum = 0;
              stepClip(dir);
            }
          }
        }, { passive: false });

        allClips.forEach((item, idx) => {
          item.addEventListener('click', () => {
            if (clipMoved) return;
            if (idx === currentIdx) {
              openVideoModal(item.dataset.title || 'Клип', item.dataset.video || '');
            } else {
              goToClip(idx);
            }
          });
        });

        if (clipNextBtn) clipNextBtn.addEventListener('click', () => stepClip(1));
        if (clipPrevBtn) clipPrevBtn.addEventListener('click', () => stepClip(-1));

        window.addEventListener('resize', () => applyClipPosition(false));
        applyClipPosition(false);
      }
    }
  } catch (err) {
    console.error('Ошибка карусели клипов:', err);
  }

  // =========================================================================
  // 2. СТЕК ИЗ 3 ФОТО «ОБ АРТИСТЕ» (КЛИК, DRAG С ОТКЛИКОМ, СКРОЛЛ, СТРЕЛКИ)
  // =========================================================================
  try {
    const photoStack = document.getElementById('photoStack');
    const stackCards = photoStack ? Array.from(photoStack.querySelectorAll('.stack-card')) : [];
    const stackPrevBtn = document.getElementById('stackPrev');
    const stackNextBtn = document.getElementById('stackNext');

    if (photoStack && stackCards.length > 0) {
      let stackIdx = 0;
      const len = stackCards.length;

      function renderStack() {
        stackCards.forEach((el, i) => {
          el.style.transform = '';
          el.classList.remove('active', 'prev', 'next');
          if (i === stackIdx) el.classList.add('active');
          else if (i === (stackIdx - 1 + len) % len) el.classList.add('prev');
          else el.classList.add('next');
        });
      }

      function stepStack(dir) {
        stackIdx = (stackIdx + dir + len) % len;
        renderStack();
      }

      let isStackDragging = false;
      let stackStartX = 0;
      let stackDelta = 0;
      let stackMoved = false;

      function startStackDrag(clientX) {
        isStackDragging = true;
        stackStartX = clientX;
        stackDelta = 0;
        stackMoved = false;
        photoStack.classList.add('dragging');
      }

      function moveStackDrag(clientX) {
        if (!isStackDragging) return;
        stackDelta = clientX - stackStartX;
        if (Math.abs(stackDelta) > 6) stackMoved = true;

        const activeCard = stackCards[stackIdx];
        if (activeCard) {
          const clamped = Math.max(-120, Math.min(120, stackDelta));
          activeCard.style.transform = `translateX(${clamped}px) rotate(${(clamped * 0.06).toFixed(2)}deg)`;
        }
      }

      function endStackDrag() {
        if (!isStackDragging) return;
        isStackDragging = false;
        photoStack.classList.remove('dragging');
        if (Math.abs(stackDelta) > 36) {
          stepStack(stackDelta < 0 ? 1 : -1);
        } else {
          renderStack();
        }
      }

      photoStack.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        startStackDrag(e.clientX);
      });
      window.addEventListener('mousemove', (e) => moveStackDrag(e.clientX));
      window.addEventListener('mouseup', endStackDrag);

      photoStack.addEventListener('touchstart', (e) => {
        if (e.touches.length === 1) startStackDrag(e.touches[0].clientX);
      }, { passive: true });
      photoStack.addEventListener('touchmove', (e) => {
        if (e.touches.length === 1) moveStackDrag(e.touches[0].clientX);
      }, { passive: true });
      photoStack.addEventListener('touchend', endStackDrag);

      let stackWheelLock = false;
      photoStack.addEventListener('wheel', (e) => {
        const horiz = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : 0);
        if (Math.abs(horiz) > 10) {
          e.preventDefault();
          if (stackWheelLock) return;
          stackWheelLock = true;
          stepStack(horiz > 0 ? 1 : -1);
          setTimeout(() => { stackWheelLock = false; }, 320);
        }
      }, { passive: false });

      stackCards.forEach((card, i) => {
        card.addEventListener('click', () => {
          if (stackMoved) return;
          if (i === stackIdx) {
            stepStack(1);
          } else {
            stackIdx = i;
            renderStack();
          }
        });
      });

      if (stackNextBtn) stackNextBtn.addEventListener('click', () => stepStack(1));
      if (stackPrevBtn) stackPrevBtn.addEventListener('click', () => stepStack(-1));

      renderStack();
    }
  } catch (err) {
    console.error('Ошибка стека фото:', err);
  }

  // =========================================================================
  // 3. ГАСТРОЛЬНЫЙ ГРАФИК (12 БИЛЕТОВ, БЕЗ ЦЕНЫ + ПОДСВЕТКА ПРИ КАСАНИИ)
  // =========================================================================
  try {
    const tourCities = [
      { city: 'БАКУ', date: '06/02/2027', ticketUrl: 'https://iticket.az/ru/events/concerts/mia-boyka-' },
      { city: 'ГРОДНО', date: '20/02/2027', ticketUrl: 'https://ticketpro.by/ru/event/mia-boyka-20-oktyabrya-2026' },
      { city: 'ЯРОСЛАВЛЬ', date: '22/02/2027', ticketUrl: 'https://art-concert.intickets.ru/seance/77161030/' },
      { city: 'КОЛОМНА', date: '26/02/2027', ticketUrl: 'https://iframeab-pre8440.intickets.ru/seance/76926072/' },
      { city: 'ЛЮБЕРЦЫ', date: '27/02/2027', ticketUrl: 'https://iframeab-pre2651.intickets.ru/seance/76970782/' },
      { city: 'ТУЛА', date: '03/03/2027', ticketUrl: 'https://moybiletik.intickets.ru/seance/76956775/' },
      { city: 'ВЛАДИВОСТОК', date: '15/03/2027', ticketUrl: 'https://ip-str.ru/event.html?id=mia-boyka-vladivostok-20270315' },
      { city: 'ХАБАРОВСК', date: '16/03/2027', ticketUrl: 'https://ip-str.ru/event.html?id=mia-boyka-khabarovsk-20270316' },
      { city: 'БЛАГОВЕЩЕНСК', date: '18/03/2027', ticketUrl: 'https://ip-str.ru/event.html?id=mia-boyka-blagoveshchensk-20270318' },
      { city: 'ЧЕЛЯБИНСК', date: '07/04/2027', ticketUrl: 'https://artistika.show/event_item/%D0%BC%D0%B8%D0%B0-%D0%B1%D0%BE%D0%B8%D0%BA%D0%B0-%D1%87%D0%B5%D0%BB%D1%8F%D0%B1%D0%B8%D0%BD%D1%81%D0%BA-07-04/' },
      { city: 'ТЮМЕНЬ', date: '08/04/2027', ticketUrl: 'https://artistika.show/event_item/%D0%BC%D0%B8%D0%B0-%D0%B1%D0%BE%D0%B8%D0%BA%D0%B0-%D1%82%D1%8E%D0%BC%D0%B5%D0%BD%D1%8C-08-04/' },
      { city: 'ЕКАТЕРИНБУРГ', date: '09/04/2027', ticketUrl: 'https://artistika.show/event_item/%D0%BC%D0%B8%D0%B0-%D0%B1%D0%BE%D0%B8%D0%BA%D0%B0-%D0%B5%D0%BA%D0%B0%D1%82%D0%B5%D1%80%D0%B8%D0%BD%D0%B1%D1%83%D1%80%D0%B3-09-04/' },
    ];

    const ticketsGrid = document.getElementById('ticketsGrid');
    if (ticketsGrid) {
      ticketsGrid.innerHTML = tourCities.map((item) => `
        <article class="ticket">
          <div class="ticket-body">
            <h3>${item.city}</h3>
            <p class="ticket-date">${item.date}</p>
            <a href="${item.ticketUrl}" target="_blank" rel="noopener" class="ticket-buy">Купить билет</a>
          </div>
          <div class="ticket-stub" aria-hidden="true"></div>
        </article>
      `).join('');

      ticketsGrid.querySelectorAll('.ticket').forEach((ticket) => {
        const clearTouch = () => {
          ticket.classList.remove('is-touched');
          if (document.activeElement && ticket.contains(document.activeElement)) {
            document.activeElement.blur();
          }
        };

        ticket.addEventListener('touchstart', () => {
          ticketsGrid.querySelectorAll('.ticket.is-touched').forEach((other) => {
            if (other !== ticket) other.classList.remove('is-touched');
          });
          ticket.classList.add('is-touched');
        }, { passive: true });

        ticket.addEventListener('touchend', clearTouch);
        ticket.addEventListener('touchcancel', clearTouch);

        const buyLink = ticket.querySelector('.ticket-buy');
        if (buyLink) {
          buyLink.addEventListener('click', () => {
            setTimeout(clearTouch, 60);
          });
        }
      });
    }
  } catch (err) {
    console.error('Ошибка блока гастролей:', err);
  }

  // =========================================================================
  // 4. ТРЕКИ (ИНДИВИДУАЛЬНЫЕ ССЫЛКИ НА КАЖДУЮ ПЕСНЮ И КАЖДУЮ ПЛОЩАДКУ)
  // =========================================================================
  try {
    const tracksData = [
      {
        title: 'Экспонат',
        cover: 'images/album-0.webp',
        links: {
          yandex: 'https://music.yandex.ru/album/41976933',
          apple: 'https://music.apple.com/ru/song/%D1%8D%D0%BA%D1%81%D0%BF%D0%BE%D0%BD%D0%B0%D1%82/6768974712',
          vk: 'https://vk.com/audio?q=MIA%20BOYKA%20%D0%AD%D0%BA%D1%81%D0%BF%D0%BE%D0%BD%D0%B0%D1%82',
          zvuk: 'https://zvuk.com/track/180260193',
        },
      },
      {
        title: 'Базовый минимум',
        cover: 'images/album-1.webp',
        links: {
          yandex: 'https://music.yandex.ru/album/37531069',
          apple: 'https://music.apple.com/ru/song/%D0%B1%D0%B0%D0%B7%D0%BE%D0%B2%D1%8B%D0%B9-%D0%BC%D0%B8%D0%BD%D0%B8%D0%BC%D1%83%D0%BC/6773334417',
          vk: 'https://vk.com/audio?q=SABI%20MIA%20BOYKA%20%D0%91%D0%B0%D0%B7%D0%BE%D0%B2%D1%8B%D0%B9%20%D0%BC%D0%B8%D0%BD%D0%B8%D0%BC%D1%83%D0%BC',
          zvuk: 'https://zvuk.com/track/181324312',
        },
      },
      {
        title: 'Лучшее для меня',
        cover: 'images/album-2.webp',
        links: {
          yandex: 'https://music.yandex.ru/album/43765211/track/155320915',
          apple: 'https://music.apple.com/ru/song/%D0%BB%D1%83%D1%87%D1%88%D0%B5%D0%B5-%D0%B4%D0%BB%D1%8F-%D0%BC%D0%B5%D0%BD%D1%8F/6807014155',
          vk: 'https://vk.com/audio?q=LIZA%20BOYKA%20MIA%20BOYKA%20%D0%9B%D1%83%D1%87%D1%88%D0%B5%D0%B5%20%D0%B4%D0%BB%D1%8F-%D0%BC%D0%B5%D0%BD%D1%8F',
          zvuk: 'https://zvuk.com/track/186647779',
        },
      },
      {
        title: 'Я самая',
        cover: 'images/album-3.webp',
        links: {
          yandex: 'https://music.yandex.ru/album/38861134/track/144440572',
          apple: 'https://music.apple.com/ru/song/%D1%8F-%D1%81%D0%B0%D0%BC%D0%B0%D1%8F/1848926584',
          vk: 'https://vk.com/audio?q=MIA%20BOYKA%20%D0%AF%20%D1%81%D0%B0%D0%BC%D0%B0%D1%8F',
          zvuk: 'https://zvuk.com/track/162949177',
        },
      },
      {
        title: 'Пикачу',
        cover: 'images/album-4.webp',
        links: {
          yandex: 'https://music.yandex.ru/album/11595303',
          apple: 'https://music.apple.com/ru/album/%D0%BF%D0%B8%D0%BA%D0%B0%D1%87%D1%83-single/1613740579',
          vk: 'https://vk.com/audio?q=MIA%20BOYKA%20%D0%95%D0%93%D0%9E%D0%A0%20%D0%A8%D0%98%D0%9F%20%D0%9F%D0%B8%D0%BA%D0%B0%D1%87%D1%83',
          zvuk: 'https://zvuk.com/track/138011020',
        },
      },
      {
        title: 'Prime',
        cover: 'images/album-5.webp',
        links: {
          yandex: 'https://music.yandex.ru/album/42569999/track/152481881',
          apple: 'https://music.apple.com/ru/song/prime/6780771793',
          vk: 'https://vk.com/audio?q=MIA%20BOYKA%20PRIME',
          zvuk: 'https://zvuk.com/track/182363075',
        },
      },
    ];

    const platformsData = [
      { key: 'yandex', name: 'Яндекс Музыка', icon: 'images/platforms/yandex.png' },
      { key: 'apple', name: 'Apple Music', icon: 'images/platforms/apple.webp' },
      { key: 'vk', name: 'VK Музыка', icon: 'images/platforms/vk.webp' },
      { key: 'zvuk', name: 'Звук', icon: 'images/platforms/zvuk.webp' },
    ];

    const tracksRow = document.getElementById('tracksRow');
    const tracksViewport = document.getElementById('tracksViewport');

    if (tracksRow && tracksViewport) {
      tracksRow.innerHTML = tracksData.map((t) => `
        <article class="track-card">
          <div class="track-cover">
            <img src="${t.cover}" alt="${t.title}" draggable="false" />
          </div>
          <h3 class="track-name">${t.title}</h3>
          <div class="platforms-grid">
            ${platformsData.map((p) => `
              <a
                href="${t.links[p.key]}"
                target="_blank"
                rel="noopener"
                class="platform-btn"
                title="${p.name} — ${t.title}"
                aria-label="${p.name} — ${t.title}"
              >
                <img src="${p.icon}" alt="${p.name}" draggable="false" />
              </a>
            `).join('')}
          </div>
        </article>
      `).join('');

      let isDraggingTracks = false;
      let trackStartX = 0;
      let trackStartScrollLeft = 0;
      let trackVelocity = 0;
      let trackLastX = 0;
      let trackDraggedDistance = 0;
      let trackInertiaId = null;

      function stopTrackInertia() {
        if (trackInertiaId) cancelAnimationFrame(trackInertiaId);
      }

      tracksViewport.addEventListener('mousedown', (e) => {
        stopTrackInertia();
        isDraggingTracks = true;
        trackDraggedDistance = 0;
        trackVelocity = 0;
        tracksViewport.classList.add('dragging');
        trackStartX = e.pageX;
        trackLastX = e.pageX;
        trackStartScrollLeft = tracksViewport.scrollLeft;
      });

      window.addEventListener('mouseup', () => {
        if (!isDraggingTracks) return;
        isDraggingTracks = false;
        tracksViewport.classList.remove('dragging');

        const decay = () => {
          if (Math.abs(trackVelocity) < 0.35) return;
          tracksViewport.scrollLeft -= trackVelocity;
          trackVelocity *= 0.92;
          trackInertiaId = requestAnimationFrame(decay);
        };
        trackInertiaId = requestAnimationFrame(decay);
      });

      tracksViewport.addEventListener('mousemove', (e) => {
        if (!isDraggingTracks) return;
        e.preventDefault();
        const dx = e.pageX - trackStartX;
        trackVelocity = (e.pageX - trackLastX) * 1.25;
        trackLastX = e.pageX;
        trackDraggedDistance = Math.max(trackDraggedDistance, Math.abs(dx));
        tracksViewport.scrollLeft = trackStartScrollLeft - dx * 1.2;
      });

      tracksViewport.querySelectorAll('.platform-btn').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          if (trackDraggedDistance > 6) {
            e.preventDefault();
            return;
          }
          btn.blur();
        });
      });
    }
  } catch (err) {
    console.error('Ошибка блока треков:', err);
  }

// =========================================================================
  // 5. SPUTNIK RECORDS: ПЛАВНАЯ ДОРОЖКА КОЛЬЦА БЕЗ ЧЁРНОГО КРЮЧКА
  // =========================================================================
  try {
    const logoRoot = document.querySelector('.sputnik-3d-logo');
    const orbitBackGroup = document.getElementById('orbitBackGroup');
    const orbitFrontGroup = document.getElementById('orbitFrontGroup');
    const tailBackLayer = document.getElementById('tailBackLayer');
    const tailFrontLayer = document.getElementById('tailFrontLayer');

    if (orbitBackGroup && orbitFrontGroup && tailBackLayer && tailFrontLayer) {
      // 1. Убираем чёрные маскирующие линии (#080808), которые давали эффект "крючка" при свечении
      if (logoRoot) {
        logoRoot.querySelectorAll('path[stroke="#080808"], path[stroke="#0f0f0f"]').forEach((maskPath) => {
          maskPath.remove();
        });
      }

      const glowBack = document.getElementById('dotGlowBack');
      const glowFront = document.getElementById('dotGlowFront');
      [glowBack, glowFront].forEach((f) => {
        if (!f) return;
        f.setAttribute('x', '-150%');
        f.setAttribute('y', '-150%');
        f.setAttribute('width', '400%');
        f.setAttribute('height', '400%');
      });

      const svgNS = 'http://www.w3.org/2000/svg';

      const frontPaths = Array.from(orbitFrontGroup.querySelectorAll('path'));
      const backPaths = Array.from(orbitBackGroup.querySelectorAll('path'));

      // 2. Делаем концы дорожки кольца мягкими, чтобы не было резкого обрыва
      const frontSvg = orbitFrontGroup.closest('svg');
      const backSvg = orbitBackGroup.closest('svg');

      function applyTrackFadeGradient(svgEl, pathEl, gradId, isFront) {
        if (!svgEl || !pathEl) return;
        let defs = svgEl.querySelector('defs');
        if (!defs) {
          defs = document.createElementNS(svgNS, 'defs');
          svgEl.insertBefore(defs, svgEl.firstChild);
        }

        const oldGrad = svgEl.querySelector(`#${gradId}`);
        if (oldGrad) oldGrad.remove();

        const grad = document.createElementNS(svgNS, 'linearGradient');
        grad.setAttribute('id', gradId);
        grad.setAttribute('gradientUnits', 'userSpaceOnUse');
        grad.setAttribute('x1', '40');
        grad.setAttribute('y1', '64');
        grad.setAttribute('x2', '340');
        grad.setAttribute('y2', '64');

        // Слева концы дорожки плавно растворяются, справа идут сплошной линией
        const stops = isFront
          ? [
              { offset: '0%', opacity: '0' },
              { offset: '16%', opacity: '0.85' },
              { offset: '100%', opacity: '0.95' },
            ]
          : [
              { offset: '0%', opacity: '0' },
              { offset: '22%', opacity: '0.55' },
              { offset: '100%', opacity: '0.75' },
            ];

        stops.forEach((s) => {
          const stop = document.createElementNS(svgNS, 'stop');
          stop.setAttribute('offset', s.offset);
          stop.setAttribute('stop-color', '#ffffff');
          stop.setAttribute('stop-opacity', s.opacity);
          grad.appendChild(stop);
        });

        defs.appendChild(grad);
        pathEl.setAttribute('stroke', `url(#${gradId})`);
        pathEl.setAttribute('stroke-linecap', 'round');
      }

      if (frontPaths[0]) applyTrackFadeGradient(frontSvg, frontPaths[0], 'ringTrackGradFront', true);
      if (backPaths[0]) applyTrackFadeGradient(backSvg, backPaths[0], 'ringTrackGradBack', false);

      function samplePathPoints(pathEl, steps) {
        const len = pathEl.getTotalLength();
        const pts = [];
        for (let i = 0; i <= steps; i++) {
          const pt = pathEl.getPointAtLength((len * i) / steps);
          pts.push({ x: pt.x, y: pt.y });
        }
        return pts;
      }

      let trackPoints = [];

      if (frontPaths.length > 0 && backPaths.length > 0) {
        let frontPts = samplePathPoints(frontPaths[0], 90);
        let backPts = samplePathPoints(backPaths[0], 90);

        if (frontPts[0].x > frontPts[frontPts.length - 1].x) {
          frontPts.reverse();
        }
        if (backPts[0].x < backPts[backPts.length - 1].x) {
          backPts.reverse();
        }

        frontPts.forEach((p) => trackPoints.push({ x: p.x, y: p.y, inFront: true }));
        backPts.forEach((p) => trackPoints.push({ x: p.x, y: p.y, inFront: false }));
      } else {
        const cx = 190;
        const cy = 64;
        const rx = 150;
        const ry = 24;
        const startA = 2.45;
        const endA = -2.25;
        const steps = 180;
        for (let i = 0; i <= steps; i++) {
          const a = startA + ((endA - startA) * i) / steps;
          trackPoints.push({
            x: cx + rx * Math.cos(a),
            y: cy + ry * Math.sin(a),
            inFront: Math.sin(a) >= 0,
          });
        }
      }

      function getPointAtProgress(u) {
        const clamped = Math.max(0, Math.min(1, u));
        const exactIdx = clamped * (trackPoints.length - 1);
        const idx0 = Math.floor(exactIdx);
        const idx1 = Math.min(trackPoints.length - 1, idx0 + 1);
        const frac = exactIdx - idx0;
        const p0 = trackPoints[idx0];
        const p1 = trackPoints[idx1];
        return {
          x: p0.x + (p1.x - p0.x) * frac,
          y: p0.y + (p1.y - p0.y) * frac,
          inFront: frac < 0.5 ? p0.inFront : p1.inFront,
        };
      }

      function smootherstep(t) {
        const x = Math.max(0, Math.min(1, t));
        return x * x * x * (x * (x * 6 - 15) + 10);
      }

      function getEdgeFade(u) {
        if (u <= 0 || u >= 1) return 0;
        const fadeInLen = 0.22;
        const fadeOutLen = 0.16;
        const smoothIn = smootherstep(u / fadeInLen);
        const smoothOut = smootherstep((1 - u) / fadeOutLen);
        return smoothIn * smoothOut;
      }

      const tailCount = 14;
      const tailLengthU = 0.085;
      const tailSegments = Array.from({ length: tailCount }, () => {
        const line = document.createElementNS(svgNS, 'line');
        line.setAttribute('stroke', '#ffffff');
        line.setAttribute('stroke-linecap', 'round');
        tailFrontLayer.appendChild(line);
        return { el: line, inFront: true };
      });

      const dotGroup = document.createElementNS(svgNS, 'g');
      dotGroup.innerHTML = `
        <circle cx="0" cy="0" r="8.2" fill="rgba(255,255,255,0.28)" />
        <circle cx="0" cy="0" r="4.6" fill="#ffffff" />
      `;
      dotGroup.setAttribute('filter', 'url(#dotGlowFront)');
      orbitFrontGroup.appendChild(dotGroup);

      let dotInFront = true;

      const activeDurationMs = 3600;
      const gapPauseMs = 950;
      const totalCycleMs = activeDurationMs + gapPauseMs;
      const cycleStart = performance.now();

      function animateGlowingDot(now) {
        const elapsed = (now - cycleStart) % totalCycleMs;

        if (elapsed > activeDurationMs) {
          dotGroup.setAttribute('opacity', '0');
          tailSegments.forEach((seg) => seg.el.setAttribute('opacity', '0'));
          requestAnimationFrame(animateGlowingDot);
          return;
        }

        const u = elapsed / activeDurationMs;
        const head = getPointAtProgress(u);
        const headFade = getEdgeFade(u);

        tailSegments.forEach((seg, i) => {
          const f1 = i / tailCount;
          const f2 = (i + 1) / tailCount;
          const u1 = u - f1 * tailLengthU;
          const u2 = u - f2 * tailLengthU;
          const midU = (u1 + u2) * 0.5;

          const segFade = getEdgeFade(midU);
          if (midU <= 0 || midU >= 1 || segFade <= 0.004) {
            seg.el.setAttribute('opacity', '0');
            return;
          }

          const pt1 = getPointAtProgress(u1);
          const pt2 = getPointAtProgress(u2);
          const midPt = getPointAtProgress(midU);

          if (midPt.inFront !== seg.inFront) {
            (midPt.inFront ? tailFrontLayer : tailBackLayer).appendChild(seg.el);
            seg.inFront = midPt.inFront;
          }

          const trail = 1 - f1;
          const strokeW = Math.max(0.7, (0.8 + 3.5 * trail * trail) * (0.55 + 0.45 * segFade));
          const segOpacity = trail * trail * 0.88 * segFade;

          seg.el.setAttribute('x1', pt1.x.toFixed(2));
          seg.el.setAttribute('y1', pt1.y.toFixed(2));
          seg.el.setAttribute('x2', pt2.x.toFixed(2));
          seg.el.setAttribute('y2', pt2.y.toFixed(2));
          seg.el.setAttribute('stroke-width', strokeW.toFixed(2));
          seg.el.setAttribute('opacity', segOpacity.toFixed(3));
        });

        if (head.inFront !== dotInFront) {
          (head.inFront ? orbitFrontGroup : orbitBackGroup).appendChild(dotGroup);
          dotGroup.setAttribute('filter', head.inFront ? 'url(#dotGlowFront)' : 'url(#dotGlowBack)');
          dotInFront = head.inFront;
        }

        const baseScale = head.inFront ? 1.04 : 0.84;
        const scale = baseScale * (0.45 + 0.55 * headFade);
        dotGroup.setAttribute(
          'transform',
          `translate(${head.x.toFixed(2)} ${head.y.toFixed(2)}) scale(${scale.toFixed(3)})`
        );
        dotGroup.setAttribute('opacity', headFade.toFixed(3));

        requestAnimationFrame(animateGlowingDot);
      }

      requestAnimationFrame(animateGlowingDot);
    }
  } catch (err) {
    console.error('Ошибка анимации SPUTNIK:', err);
  }
  
  // =========================================================================
  // 6. 7 ОФИЦИАЛЬНЫХ ССЫЛОК СОЦСЕТЕЙ И ПЛОЩАДОК MIA BOYKA В КОНТАКТАХ
  // =========================================================================
  try {
    const modernSocials = [
      {
        name: 'Telegram',
        url: 'https://t.me/MIABOYKA3',
        svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.665 3.717 2.935 10.554c-1.21.486-1.203 1.161-.222 1.462l4.552 1.42 10.532-6.645c.498-.303.953-.14.579.192l-8.533 7.701-.314 4.692c.46 0 .663-.211.921-.46l2.211-2.15 4.599 3.397c.848.467 1.457.227 1.668-.785l3.019-14.228c.309-1.239-.473-1.8-1.282-1.434z"/></svg>',
      },
      {
        name: 'ВКонтакте',
        url: 'https://vk.com/miaboyka47',
        svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.162 18.994c.609 0 .858-.406.851-.915-.031-1.917.714-2.949 2.059-1.604 1.488 1.488 1.796 2.519 3.603 2.519h3.2c.808 0 1.126-.26 1.126-.668 0-.863-1.421-2.386-2.625-3.504-1.686-1.565-1.765-1.602-.313-3.486 1.801-2.339 4.157-5.336 2.073-5.336h-3.981c-.772 0-.828.435-1.103 1.083-.995 2.347-2.886 5.387-3.604 4.922-.751-.485-.407-2.406-.35-5.261.015-.754.011-1.271-1.141-1.539-.629-.145-1.241-.205-1.809-.205-2.273 0-3.841.953-2.95 1.119 1.571.293 1.42 3.692 1.054 5.16-.638 2.556-3.036-2.024-4.035-4.305-.241-.548-.315-.974-1.175-.974h-3.255c-.492 0-.787.16-.787.516 0 .602 2.96 6.72 5.786 9.77 2.756 2.975 5.48 2.708 7.376 2.708z"/></svg>',
      },
      {
        name: 'Apple Music',
        url: 'https://music.apple.com/ru/artist/mia-boyka/1393797061',
        svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19.5 3.2 9.4 5.4c-.6.1-1 .7-1 1.3v9.9a3.4 3.4 0 1 0 1.8 3V10l8-1.8v6.9a3.4 3.4 0 1 0 1.8 3V4.3c0-.7-.6-1.2-1.5-1.1z"/></svg>',
      },
      {
        name: 'Яндекс Музыка',
        url: 'https://music.yandex.ru/artist/6767066',
        svg: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M19.6 8.9A8.2 8.2 0 1 1 11 3.8" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><circle cx="11.3" cy="13.7" r="2.8" fill="currentColor"/><path d="M13.5 13.7V4.4l3.9 2.4" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      },
      {
        name: 'Spotify',
        url: 'https://open.spotify.com/artist/7lC9GiVHVMSIGt7yCQS0U5',
        svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9.3" stroke-width="2"/><path d="M7 9.7c3.3-1 7.2-.8 10.1.9" stroke-width="2"/><path d="M7.9 12.8c2.7-.8 5.9-.6 8.4.8" stroke-width="1.8"/><path d="M8.8 15.7c2-.6 4.4-.4 6.3.6" stroke-width="1.6"/></svg>',
      },
      {
        name: 'Звук',
        url: 'https://zvuk.com/artist/174557531',
        svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3.5 10.5a1.5 1.5 0 0 1 3 0v3a1.5 1.5 0 0 1-3 0v-3zm4.25-3.5a1.5 1.5 0 0 1 3 0v10a1.5 1.5 0 0 1-3 0V7zm4.25-2a1.5 1.5 0 0 1 3 0v14a1.5 1.5 0 0 1-3 0V5zm4.25 4a1.5 1.5 0 0 1 3 0v6a1.5 1.5 0 0 1-3 0V9z"/></svg>',
      },
      {
        name: 'YouTube',
        url: 'https://www.youtube.com/@MIABOYKA',
        svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.58 7.19a2.75 2.75 0 0 0-1.94-1.95C17.93 4.78 12 4.78 12 4.78s-5.93 0-7.64.46a2.75 2.75 0 0 0-1.94 1.95C2 8.9 2 12 2 12s0 3.1.42 4.81a2.75 2.75 0 0 0 1.94 1.95c1.71.46 7.64.46 7.64.46s5.93 0 7.64-.46a2.75 2.75 0 0 0 1.94-1.95C22 15.1 22 12 22 12s0-3.1-.42-4.81zM10 15.2V8.8L15.4 12 10 15.2z"/></svg>',
      },
    ];

    const socialIconsRow = document.getElementById('socialIconsRow');
    if (socialIconsRow) {
      socialIconsRow.innerHTML = modernSocials.map((item) => `
        <a href="${item.url}" target="_blank" rel="noopener" class="modern-social-btn" title="${item.name}" aria-label="${item.name}">
          ${item.svg}
        </a>
      `).join('');
    }
  } catch (err) {
    console.error('Ошибка соцсетей:', err);
  }

  // =========================================================================
  // 7. ПЛАВНОЕ ПОЯВЛЕНИЕ СЕКЦИЙ ПРИ СКРОЛЛЕ
  // =========================================================================
  try {
    const revealNodes = document.querySelectorAll('[data-reveal]');
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.08 });

      revealNodes.forEach((el) => observer.observe(el));
    } else {
      revealNodes.forEach((el) => el.classList.add('is-visible'));
    }
  } catch (err) {
    console.error('Ошибка анимации появления:', err);
  }
});
