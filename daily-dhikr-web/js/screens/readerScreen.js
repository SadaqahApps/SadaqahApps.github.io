/**
 * Interactive Dhikr Reader screen faithfully aligned with Android's DhikrReaderScreen.kt & DhikrCardContent.kt:
 * - Top bar: Back, Title + index, Manage (Tune), Reset, and working 3-dot overflow menu
 * - After-Salah: Flame & Trophy streak pills + History link + plain-text Fajr–Isha labels directly above the cards
 * - Card layout: Title -> Action row (Share, Bookmark, Folders, Picture Studio, Edit custom | Recite ×N pill)
 *   -> InlineDhikrAudioBar (play/pause, replay, offline download) -> Arabic/WBW/Translit/Translation/Source
 *   -> Bottom bar (Benefits & Virtues pill | Reset + CircularProgressRing or 1-Tap Complete button)
 * - Dock: Sideways fast-scroll dots map + Prev / Next navigation
 */
import {
  state, t, tf, getItemsForCategory, getProgress, getTargetCountFor, setItemProgress,
  resetCategoryProgress, toggleBookmark, isOneTap, isStreakIncluded, updatePrefs, showToast,
} from '../state/store.js';
import {
  localizedTitle, localizedTranslation, localizedWbwMeaning,
  hidesTranslationAndTransliteration, isRtl,
} from '../core/i18n.js';
import { localizeTransliteration, usesRtlScript } from '../core/transliterationLocalizer.js';
import { localizeSource } from '../core/sourceLocalizer.js';
import { completeWordByWord } from '../core/wbwCompleter.js';
import { requestCoarseLocationOnce } from '../core/approxLocation.js';
import { computeSalahStats } from '../core/achievements.js';
import {
  playItem, togglePlayPause, replayCurrent, playerState, subscribePlayer,
} from '../audio/audioPlayer.js';
import { cacheAudioForOffline, fetchOpenDuaAudioInfo, isAudioCached } from '../audio/openDuaClient.js';
import { goBack, navigate } from '../router.js';
import { renderProgressRing } from '../components/progressRing.js';
import { mountDotsMap } from '../components/dotsMap.js';
import {
  escapeHtml, openBenefitsModal, openFolderAssignModal, openCustomDhikrEditorModal,
} from '../components/modals.js';
import { ICONS } from '../components/icons.js';

let readerKeyHandler = null;
let readerResizeHandler = null;
let overflowOutsideHandler = null;
let unsubPlayer = null;

export function cleanupReaderListeners() {
  if (readerKeyHandler) {
    window.removeEventListener('keydown', readerKeyHandler);
    readerKeyHandler = null;
  }
  if (readerResizeHandler) {
    window.removeEventListener('resize', readerResizeHandler);
    window.removeEventListener('orientationchange', readerResizeHandler);
    readerResizeHandler = null;
  }
  if (overflowOutsideHandler) {
    document.removeEventListener('click', overflowOutsideHandler);
    overflowOutsideHandler = null;
  }
  if (unsubPlayer) {
    unsubPlayer();
    unsubPlayer = null;
  }
}

function getFolderMembershipCount(dhikrId) {
  const map = state.prefs.folderDhikrIdsMap || {};
  let count = 0;
  for (const ids of Object.values(map)) {
    if (Array.isArray(ids) && ids.includes(dhikrId)) count++;
  }
  return count;
}

function renderCardBodyHtml(item, lang) {
  const hideTrans = hidesTranslationAndTransliteration(lang);
  const arabicParas = String(item.arabic || '').split(/\n\n+/);
  const translit = hideTrans ? '' : localizeTransliteration(item.transliteration, item.arabic, lang);
  const translitDir = usesRtlScript(lang) ? 'rtl' : 'ltr';
  const translation = hideTrans ? '' : localizedTranslation(item, lang);
  const rawSource = localizeSource(item.reference, lang);
  const sourcePrefix = t('source_label', 'Source');
  const source = rawSource
    ? (rawSource.toLowerCase().startsWith(sourcePrefix.toLowerCase())
        ? rawSource
        : `${sourcePrefix}: ${rawSource}`)
    : '';

  const showWbw = !hideTrans && state.prefs.showWordByWord;
  const wbw = showWbw ? completeWordByWord(item) : [];
  const hasWbw = wbw.length > 0;
  const wbwMeaningDir = isRtl(lang) ? 'rtl' : 'ltr';

  let arabicHtml = '';
  if (hasWbw) {
    arabicHtml = `
      <div class="arabic-text arabic-text--wbw" dir="rtl">
        ${wbw.map((w) => {
          if (w.isSectionBreak) {
            return '<div class="wbw-break"></div>';
          }
          const meaning = localizedWbwMeaning(w.meaning, lang);
          return `
            <span class="wbw-word">
              <span class="wbw-word__ar" dir="rtl">${escapeHtml(w.arabic)}</span>
              ${meaning ? `<span class="wbw-word__tr" dir="${wbwMeaningDir}">${escapeHtml(meaning)}</span>` : ''}
            </span>
          `;
        }).join('')}
      </div>
    `;
  } else {
    arabicHtml = `
      <div class="arabic-text" dir="rtl">
        ${arabicParas.map((p, i) => `${i > 0 ? '<div class="dhikr-card__para-sep"></div>' : ''}${escapeHtml(p)}`).join('')}
      </div>
    `;
  }

  return `
    ${arabicHtml}
    ${!hideTrans && state.prefs.showTransliteration && translit ? `
      <div class="dhikr-card__section-label">${escapeHtml(t('transliteration_label', 'TRANSLITERATION'))}</div>
      <div class="translit-text" dir="${translitDir}">${escapeHtml(translit)}</div>` : ''}
    ${!hideTrans && state.prefs.showTranslation && translation ? `
      <div class="dhikr-card__section-label">${escapeHtml(t('translation_label', 'TRANSLATION'))}</div>
      <div class="translation-text">${escapeHtml(translation)}</div>` : ''}
    ${source ? `<p class="dhikr-card__ref">${escapeHtml(source)}</p>` : ''}
  `;
}

function renderInlineAudioBar(item) {
  const isCurrent = playerState.currentItem?.id === item.id;
  const isPlaying = isCurrent && playerState.playing;
  const isLoading = isCurrent && playerState.loading;
  const label = isLoading
    ? t('loading_recitation', 'Loading recitation…')
    : isPlaying
      ? t('playing', 'Playing')
      : t('listen_label', 'Listen');
  const sub = isCurrent && playerState.error
    ? playerState.error
    : `${t('reciter_name', 'Muhammad Jumah')} · OpenDua`;

  const playPauseLabel = isPlaying ? t('pause_btn', 'Pause') : t('play_btn', 'Play');
  const replayLabel = t('replay_btn', 'Replay');
  const saveOfflineLabel = t('save_offline', 'Save offline');

  return `
    <div class="inline-audio-bar" data-stop-tap data-audio-bar="${escapeHtml(item.id)}">
      <button type="button" class="inline-audio-bar__play" data-audio-play="${escapeHtml(item.id)}" aria-label="${escapeHtml(playPauseLabel)}" title="${escapeHtml(playPauseLabel)}">
        ${isPlaying ? ICONS.pause() : ICONS.play()}
      </button>
      <div class="inline-audio-bar__meta">
        <div class="inline-audio-bar__label">${escapeHtml(label)}</div>
        <div class="inline-audio-bar__sub">${escapeHtml(sub)}</div>
      </div>
      ${isCurrent ? `<button type="button" class="inline-audio-bar__icon" data-audio-replay="${escapeHtml(item.id)}" aria-label="${escapeHtml(replayLabel)}" title="${escapeHtml(replayLabel)}">${ICONS.reset()}</button>` : ''}
      <button type="button" class="inline-audio-bar__icon" data-audio-cache="${escapeHtml(item.id)}" aria-label="${escapeHtml(saveOfflineLabel)}" title="${escapeHtml(saveOfflineLabel)}">${ICONS.cloudDownload()}</button>
    </div>`;
}

export function renderReaderScreen(main, route) {
  cleanupReaderListeners();
  main.className = 'app-main app-main--reader screen--reader';
  const lang = state.prefs.selectedLanguage;
  const rtl = isRtl(lang);
  const category = route.category || 'morning';
  const isHisnulReadOnly = !!route.hisnulCategoryId && route.hisnulCategoryId !== 'salah_duas';
  const showCounter = !isHisnulReadOnly;
  const isAfterSalah = category === 'after_salah' || route.hisnulCategoryId === 'salah_duas';
  let activePrayer = route.prayer || state.activePrayer || 'dhuhr';
  let overflowOpen = false;

  if (isAfterSalah) {
    requestCoarseLocationOnce(state.prefs, (u) => updatePrefs(u));
  }

  const getList = () =>
    getItemsForCategory(isAfterSalah ? 'after_salah' : category, {
      prayer: isAfterSalah ? activePrayer : null,
      hisnulCategoryId: isHisnulReadOnly ? route.hisnulCategoryId : null,
      folderId: route.folderId,
      bookmarksOnly: route.bookmarksOnly,
    });

  let items = getList();
  let activeIdx = 0;
  if (route.dhikrId) {
    const found = items.findIndex((i) => i.id === route.dhikrId);
    if (found >= 0) activeIdx = found;
  } else if (showCounter) {
    const firstInc = items.findIndex((i) => !getProgress(i.id, isAfterSalah ? 'after_salah' : category, isAfterSalah ? activePrayer : null).completed);
    if (firstInc >= 0) activeIdx = firstInc;
  }

  const headerTitle = route.bookmarksOnly
    ? t('bookmarks_title', 'Bookmarked Dhikrs')
    : route.hisnulCategoryId
      ? (() => {
          const hc = state.hisnulCategories.find((c) => c.id === route.hisnulCategoryId);
          return hc ? t(hc.titleKey, hc.defaultTitle) : t('hisnul_muslim_label', 'Hisnul Muslim');
        })()
      : route.folderId != null
        ? (state.customFolders.find((f) => f.id === route.folderId)?.name || t('collections_title', 'Collection'))
        : isAfterSalah
          ? t('cat_after_salah', 'After salah')
          : t(`${category}_title`, category[0].toUpperCase() + category.slice(1));

  const syncInlineAudioBars = () => {
    main.querySelectorAll('[data-audio-bar]').forEach((bar) => {
      const id = bar.dataset.audioBar;
      const item = items.find((i) => i.id === id);
      if (!item) return;
      const wrapper = document.createElement('div');
      wrapper.innerHTML = renderInlineAudioBar(item);
      const next = wrapper.firstElementChild;
      if (next) {
        wireAudioBar(next);
        bar.replaceWith(next);
      }
    });
  };

  const wireAudioBar = (scope) => {
    const curCat = isAfterSalah ? 'after_salah' : category;
    const prayerArg = isAfterSalah ? activePrayer : null;
    scope.querySelectorAll('[data-audio-play]').forEach((btn) =>
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.dataset.audioPlay;
        if (playerState.currentItem?.id === id) {
          togglePlayPause();
        } else {
          const it = state.dhikrsById.get(id);
          if (it) playItem(it, curCat, { prayer: prayerArg });
        }
      })
    );
    scope.querySelectorAll('[data-audio-replay]').forEach((btn) =>
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        replayCurrent();
      })
    );
    scope.querySelectorAll('[data-audio-cache]').forEach((btn) =>
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const ref = state.openDuaMapping[btn.dataset.audioCache];
        if (!ref) return;
        try {
          btn.disabled = true;
          const info = await fetchOpenDuaAudioInfo(ref);
          if (info?.url && (await isAudioCached(info.url))) {
            showToast(t('audio_already_saved', 'Already saved offline'));
          } else {
            await cacheAudioForOffline(ref);
            showToast(t('audio_saved_offline', 'Saved for offline playback'));
          }
        } catch (err) {
          showToast(err?.message || t('msg_audio_dl_err', 'Could not download audio.'));
        } finally {
          btn.disabled = false;
        }
      })
    );
  };

  const draw = () => {
    items = getList();
    if (activeIdx >= items.length) activeIdx = Math.max(0, items.length - 1);
    const curCat = isAfterSalah ? 'after_salah' : category;
    const prayerArg = isAfterSalah ? activePrayer : null;
    const currentItem = items[activeIdx] || null;
    const manageCat = ['morning', 'evening', 'bedtime', 'after_salah', 'custom'].includes(curCat) ? curCat : (state.period || 'morning');
    const hasAnyAudio = items.some((i) => state.openDuaMapping[i.id]);
    const streakItems = items.filter((i) => isStreakIncluded(i) || isAfterSalah);
    const allSessionDone = showCounter && streakItems.length > 0 && streakItems.every((i) => getProgress(i.id, curCat, prayerArg).completed);
    const salahStats = isAfterSalah ? computeSalahStats(state.dailyProgressList) : null;
    const arabicOnly = lang === 'ar';
    const isScrollMode = !!state.prefs.readerScrollMode;
    main.classList.toggle('is-pager-mode', !isScrollMode && items.length > 0);
    main.classList.toggle('has-salah-rail', isAfterSalah);

    const salahPillsHtml = isAfterSalah ? `
      <div class="salah-side-rail" role="tablist" aria-label="${escapeHtml(t('cat_after_salah', 'After salah'))}">
        ${(state.afterSalahStructure.prayers || []).map((p) => {
          const pItems = getItemsForCategory('after_salah', { prayer: p.id });
          const pDone = pItems.length > 0 && pItems.every((x) => getProgress(x.id, 'after_salah', p.id).completed);
          const pLabel = t(p.titleKey, p.defaultTitle);
          return `
            <button type="button" class="salah-side-pill ${p.id === activePrayer ? 'is-active' : ''}" data-prayer="${p.id}" role="tab" aria-selected="${p.id === activePrayer}" aria-label="${escapeHtml(pLabel)}${pDone ? ' · ' + escapeHtml(t('completed_btn', 'Completed')) : ''}">
              <span class="salah-side-pill__label">${escapeHtml(pLabel)}</span>
              ${pDone ? '<span class="salah-side-pill__check" aria-hidden="true">✓</span>' : ''}
            </button>`;
        }).join('')}
      </div>` : '';

    const shareLabel = t('share_image_btn', 'Share');
    const bookmarkLabel = t('bookmark_action', 'Bookmark');
    const folderLabel = t('assign_folders_title', 'Add to Folders');
    const studioLabel = t('picture_studio_title', 'Create Image');
    const editLabel = t('edit_btn', 'Edit');
    const resetSessionLabel = t('reset_session', 'Reset session');
    const moreOptionsLabel = t('more_options', 'More options');
    const resetCountLabel = t('reset_count', 'Reset count');
    const countLabel = t('counter_action', 'Count');
    const prevArrow = rtl ? '→' : '←';
    const nextArrow = rtl ? '←' : '→';

    main.innerHTML = `
      <header class="top-bar">
        <button type="button" class="icon-btn" data-back aria-label="${escapeHtml(t('back', 'Back'))}">${ICONS.back()}</button>
        <div class="top-bar__title-wrap">
          <h1 class="top-bar__title">${escapeHtml(headerTitle)}</h1>
          <p class="top-bar__subtitle">${items.length > 0 ? `${activeIdx + 1} / ${items.length}` : escapeHtml(t('items_zero', '0 items'))}</p>
        </div>
        ${isAfterSalah ? `
          <div class="row salah-header-pills">
            <button type="button" class="streak-pill" data-nav="#/salah-achievements" aria-label="${escapeHtml(t('salah_streak_label', 'Salah streak'))}" style="min-height:32px;padding:0.2rem 0.5rem;font-size:0.76rem">
              <span style="color:var(--streak-morning);display:inline-flex">${ICONS.flame()}</span>
              <span>${salahStats?.currentStreak || 0}d</span>
            </button>
            <button type="button" class="streak-pill" data-nav="#/salah-achievements" aria-label="${escapeHtml(t('longest_salah_streak', 'Longest Salah streak'))}" style="min-height:32px;padding:0.2rem 0.5rem;font-size:0.76rem">
              <span style="color:var(--streak-evening);display:inline-flex">${ICONS.trophy()}</span>
              <span>${salahStats?.longestStreak || 0}d</span>
            </button>
            <button type="button" class="streak-pill" data-nav="#/history" style="min-height:32px;padding:0.2rem 0.5rem;font-size:0.76rem;color:var(--accent)">
              <span>${escapeHtml(t('history', 'History'))}</span>
              ${ICONS.chevronRight()}
            </button>
          </div>` : ''}
        <div class="top-bar__actions">
          ${!isHisnulReadOnly ? `
            <button type="button" class="icon-btn" data-nav="#/manage/${manageCat}" aria-label="${escapeHtml(t('manage_dhikr_title', 'Manage'))}" title="${escapeHtml(t('manage_dhikr_title', 'Manage'))}">${ICONS.sliders()}</button>` : ''}
          ${showCounter ? `
            <button type="button" class="icon-btn" data-reset-session aria-label="${escapeHtml(resetSessionLabel)}" title="${escapeHtml(resetSessionLabel)}">${ICONS.reset()}</button>` : ''}
          <div class="overflow-anchor">
            <button type="button" class="icon-btn ${overflowOpen ? 'icon-btn--active' : ''}" id="reader-overflow-btn" aria-haspopup="menu" aria-expanded="${overflowOpen}" aria-label="${escapeHtml(moreOptionsLabel)}" title="${escapeHtml(moreOptionsLabel)}">${ICONS.moreVert()}</button>
            ${overflowOpen ? `
              <div class="overflow-menu" role="menu" id="reader-overflow-menu">
                ${hasAnyAudio ? `
                  <button type="button" class="overflow-menu__item" role="menuitem" data-menu-action="play-all">
                    <span>${escapeHtml(t('play_all_audio', 'Play All Audio'))}</span>${ICONS.play()}
                  </button>
                  <div class="overflow-menu__sep"></div>` : ''}
                ${!arabicOnly ? `
                  <button type="button" class="overflow-menu__item" role="menuitem" data-menu-action="toggle-wbw">
                    <span>${escapeHtml(t('word_by_word_short', 'Word-by-Word'))}</span><span>${state.prefs.showWordByWord ? '✓' : ''}</span>
                  </button>
                  <button type="button" class="overflow-menu__item" role="menuitem" data-menu-action="toggle-translit">
                    <span>${escapeHtml(t('transliteration_short', 'Transliteration'))}</span><span>${state.prefs.showTransliteration ? '✓' : ''}</span>
                  </button>
                  <button type="button" class="overflow-menu__item" role="menuitem" data-menu-action="toggle-translation">
                    <span>${escapeHtml(t('translation_short', 'Translation'))}</span><span>${state.prefs.showTranslation ? '✓' : ''}</span>
                  </button>
                  <div class="overflow-menu__sep"></div>` : ''}
                <button type="button" class="overflow-menu__item" role="menuitem" data-menu-action="toggle-scroll">
                  <span>${escapeHtml(state.prefs.readerScrollMode ? t('swipe_pager_mode', 'Swipe Pager Mode') : t('scroll_view_mode', 'Scroll View Mode'))}</span>${ICONS.scroll()}
                </button>
                <button type="button" class="overflow-menu__item" role="menuitem" data-menu-action="display-settings">
                  <span>${escapeHtml(t('display_and_fonts', 'Display & Fonts'))}</span>${ICONS.textFields()}
                </button>
                ${!isHisnulReadOnly ? `
                  <button type="button" class="overflow-menu__item" role="menuitem" data-menu-action="manage">
                    <span>${escapeHtml(t('manage_list_action', 'Manage List'))}</span>${ICONS.sliders()}
                  </button>` : ''}
                ${showCounter ? `
                  <div class="overflow-menu__sep"></div>
                  <button type="button" class="overflow-menu__item" role="menuitem" data-menu-action="reset">
                    <span>${escapeHtml(resetSessionLabel)}</span>${ICONS.reset()}
                  </button>` : ''}
              </div>` : ''}
          </div>
        </div>
      </header>

      ${isAfterSalah ? salahPillsHtml : ''}

      ${allSessionDone ? `
        <div class="glass-card complete-banner" style="margin-bottom:0.75rem">
          <strong>${escapeHtml(t('session_complete_body', 'All dhikr for this session are completed!'))}</strong>
        </div>` : ''}

      ${isAfterSalah ? `<div class="salah-reader-layout"><div class="salah-reader-main">` : ''}
      ${items.length === 0 ? `
        <div class="glass-card empty-state">
          <p>${escapeHtml(t('folder_empty_body', 'No dhikr items to display here yet.'))}</p>
        </div>` : `
        <div class="${state.prefs.readerScrollMode ? 'reader-scroll stack' : 'reader-pager'}" id="reader-pager">
          ${items.map((item, idx) => {
            const prog = getProgress(item.id, curCat, prayerArg);
            const target = getTargetCountFor(item);
            const oneTap = isOneTap(item.id);
            const bookmarked = state.bookmarks.has(item.id);
            const folderCount = getFolderMembershipCount(item.id);
            const hasAudio = !!state.openDuaMapping[item.id];
            const isTahlil = item.id === 'm_la_ilaha_10';
            const reciteLabel = isTahlil
              ? t('tahlil_recite_range', 'Recite 10× or 100×')
              : tf('recite_count_label', 'Recite {0}×', target);
            const showRecitePill = showCounter || target > 1;
            return `
              <div class="reader-slide" data-slide-idx="${idx}">
                <article class="glass-card dhikr-card" data-tap-card="${idx}">
                  <div class="dhikr-card__head">
                    <h2 class="dhikr-card__title">${escapeHtml(localizedTitle(item, lang))}</h2>

                    <!-- Action row BELOW title matching Android DhikrCardContent.kt -->
                    <div class="dhikr-action-row" data-stop-tap>
                      <div class="dhikr-action-row__icons">
                        <button type="button" class="dhikr-action-icon" data-share="${escapeHtml(item.id)}" aria-label="${escapeHtml(shareLabel)}" title="${escapeHtml(shareLabel)}">${ICONS.share()}</button>
                        <button type="button" class="dhikr-action-icon ${bookmarked ? 'is-active' : ''}" data-bookmark="${escapeHtml(item.id)}" aria-label="${escapeHtml(bookmarkLabel)}" title="${escapeHtml(bookmarkLabel)}">${ICONS.bookmark(bookmarked)}</button>
                        <button type="button" class="dhikr-action-icon ${folderCount > 0 ? 'is-active' : ''}" data-folder="${escapeHtml(item.id)}" aria-label="${escapeHtml(folderLabel)}" title="${escapeHtml(folderLabel)}">${ICONS.folder(folderCount > 0)}</button>
                        <button type="button" class="dhikr-action-icon" data-studio="${escapeHtml(item.id)}" aria-label="${escapeHtml(studioLabel)}" title="${escapeHtml(studioLabel)}">${ICONS.image()}</button>
                        ${item.isCustom ? `<button type="button" class="dhikr-action-icon" data-edit="${escapeHtml(item.id)}" aria-label="${escapeHtml(editLabel)}" title="${escapeHtml(editLabel)}">${ICONS.edit()}</button>` : ''}
                      </div>
                      ${showRecitePill ? `<span class="recite-pill">${escapeHtml(reciteLabel)}</span>` : ''}
                    </div>

                    ${hasAudio ? renderInlineAudioBar(item) : ''}
                  </div>

                  <div class="dhikr-card__body">
                    ${renderCardBodyHtml(item, lang)}
                  </div>

                  <div class="dhikr-card__foot">
                    <div class="dhikr-card__divider"></div>
                    <div class="dhikr-bottom-bar" data-stop-tap>
                      <button type="button" class="benefits-pill" data-benefits="${escapeHtml(item.id)}">
                        ${ICONS.menuBook()}
                        <span>${escapeHtml(t('benefits_btn_short', 'Benefits & Virtues'))}</span>
                      </button>
                      ${showCounter ? `
                        <div class="row" style="gap:0.45rem;align-items:center">
                          ${prog.currentCount > 0 && !prog.completed && !oneTap ? `
                            <button type="button" class="dhikr-action-icon" data-reset-item="${idx}" aria-label="${escapeHtml(resetCountLabel)}" title="${escapeHtml(resetCountLabel)}">${ICONS.reset()}</button>` : ''}
                          ${oneTap ? `
                            <button type="button" class="one-tap-btn ${prog.completed ? 'is-done' : ''}" data-tap-btn="${idx}">
                              ${ICONS.check()}
                              <span>${prog.completed ? escapeHtml(t('counter_mode_done', 'Completed')) : escapeHtml(t('counter_mode_tap', 'Tap to Complete'))}</span>
                            </button>` : `
                            <button type="button" style="background:none;border:0;padding:0;cursor:pointer" data-tap-btn="${idx}" aria-label="${escapeHtml(countLabel)}">
                              ${renderProgressRing({
                                current: prog.currentCount,
                                target,
                                size: 62,
                                stroke: 5.5,
                                label: prog.completed ? '✓' : `${prog.currentCount}`,
                                sub: `${prog.currentCount}/${target}`,
                              })}
                            </button>`}
                        </div>` : ''}
                    </div>
                  </div>
                </article>
              </div>`;
          }).join('')}
        </div>
        ${isAfterSalah ? `</div></div>` : ''}

        <div class="reader-dock">
          <div id="dots-map-host"></div>
          <div class="row row--between" style="font-size:0.78rem;color:var(--text-muted)">
            <button type="button" class="btn btn--sm" data-prev-card ${activeIdx <= 0 ? 'disabled' : ''}>${prevArrow} ${escapeHtml(t('prev_short', 'Prev'))}</button>
            <span style="font-weight:600;font-variant-numeric:tabular-nums">${activeIdx + 1} / ${items.length}</span>
            <button type="button" class="btn btn--sm" data-next-card ${activeIdx >= items.length - 1 ? 'disabled' : ''}>${escapeHtml(t('next', 'Next'))} ${nextArrow}</button>
          </div>
        </div>
      `}
      ${items.length === 0 && isAfterSalah ? `</div></div>` : ''}
    `;

    // Wire top bar & overflow menu
    main.querySelector('[data-back]')?.addEventListener('click', () => goBack('#/'));
    main.querySelectorAll('[data-nav]').forEach((el) => el.addEventListener('click', () => navigate(el.dataset.nav)));

    const overflowBtn = main.querySelector('#reader-overflow-btn');
    overflowBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      overflowOpen = !overflowOpen;
      draw();
    });

    if (overflowOutsideHandler) {
      document.removeEventListener('click', overflowOutsideHandler);
      overflowOutsideHandler = null;
    }
    if (overflowOpen) {
      overflowOutsideHandler = (e) => {
        if (!e.target.closest('.overflow-anchor')) {
          overflowOpen = false;
          draw();
        }
      };
      setTimeout(() => document.addEventListener('click', overflowOutsideHandler), 0);
    }

    main.querySelectorAll('[data-menu-action]').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const act = btn.dataset.menuAction;
        overflowOpen = false;
        if (act === 'play-all') {
          const playable = items.filter((i) => state.openDuaMapping[i.id]);
          if (playable.length) playItem(playable[0], curCat, { prayer: prayerArg, queue: playable });
          draw();
        } else if (act === 'toggle-wbw') {
          updatePrefs({ showWordByWord: !state.prefs.showWordByWord });
          draw();
        } else if (act === 'toggle-translit') {
          updatePrefs({ showTransliteration: !state.prefs.showTransliteration });
          draw();
        } else if (act === 'toggle-translation') {
          updatePrefs({ showTranslation: !state.prefs.showTranslation });
          draw();
        } else if (act === 'toggle-scroll') {
          updatePrefs({ readerScrollMode: !state.prefs.readerScrollMode });
          draw();
        } else if (act === 'display-settings') {
          navigate('#/settings');
        } else if (act === 'manage') {
          navigate(`#/manage/${manageCat}`);
        } else if (act === 'reset') {
          await resetCategoryProgress(curCat, prayerArg);
          activeIdx = 0;
          showToast(t('session_reset_toast', 'Session reset'));
          draw();
        }
      });
    });

    main.querySelectorAll('[data-prayer]').forEach((el) =>
      el.addEventListener('click', () => {
        activePrayer = el.dataset.prayer;
        activeIdx = 0;
        draw();
      })
    );

    const pager = main.querySelector('#reader-pager');
    let programmaticUntil = 0;
    const syncNavControls = () => {
      const sub = main.querySelector('.top-bar__subtitle');
      if (sub) sub.textContent = `${activeIdx + 1} / ${items.length}`;
      const dockCount = main.querySelector('.reader-dock span');
      if (dockCount) dockCount.textContent = `${activeIdx + 1} / ${items.length}`;
      const dm = main.querySelector('#dots-map-host');
      if (dm) {
        let activeDot = null;
        dm.querySelectorAll('[data-dot-idx]').forEach((d) => {
          const i = Number(d.dataset.dotIdx);
          const isAct = i === activeIdx;
          d.classList.toggle('is-active', isAct);
          d.setAttribute('aria-selected', String(isAct));
          if (isAct) activeDot = d;
        });
        if (activeDot && dm.scrollWidth > dm.clientWidth) {
          const targetLeft = activeDot.offsetLeft - dm.clientWidth / 2 + activeDot.offsetWidth / 2;
          dm.scrollLeft = Math.max(0, targetLeft);
        }
      }
      const prevBtn = main.querySelector('[data-prev-card]');
      const nextBtn = main.querySelector('[data-next-card]');
      if (prevBtn) prevBtn.disabled = activeIdx <= 0;
      if (nextBtn) nextBtn.disabled = activeIdx >= items.length - 1;
    };
    const scrollToCard = (idx, smooth = true) => {
      activeIdx = Math.max(0, Math.min(items.length - 1, idx));
      if (smooth) programmaticUntil = Date.now() + 450;
      const slide = pager?.querySelector(`[data-slide-idx="${activeIdx}"]`);
      if (slide) {
        slide.scrollIntoView({
          behavior: smooth ? 'smooth' : 'auto',
          inline: isScrollMode ? 'nearest' : 'start',
          block: isScrollMode ? 'start' : 'nearest',
        });
      }
      syncNavControls();
    };

    if (pager && activeIdx > 0) {
      requestAnimationFrame(() => scrollToCard(activeIdx, false));
    }

    let scrollTimer = null;
    let lastPagerWidth = pager ? pager.clientWidth : 0;
    const snapToActiveInstant = () => {
      if (!pager || isScrollMode) return;
      clearTimeout(scrollTimer);
      programmaticUntil = Date.now() + 320;
      const slide = pager.querySelector(`[data-slide-idx="${activeIdx}"]`);
      if (slide) {
        slide.scrollIntoView({ behavior: 'auto', inline: 'start', block: 'nearest' });
      }
      lastPagerWidth = pager.clientWidth;
      syncNavControls();
    };

    if (pager && !isScrollMode) {
      pager.addEventListener('scroll', () => {
        if (pager.clientWidth !== lastPagerWidth) {
          snapToActiveInstant();
          return;
        }
        if (Date.now() < programmaticUntil) return;
        clearTimeout(scrollTimer);
        scrollTimer = setTimeout(() => {
          const firstSlide = pager.querySelector('.reader-slide');
          const gapPx = parseFloat(getComputedStyle(pager).columnGap || getComputedStyle(pager).gap || '13.6') || 13.6;
          const step = firstSlide ? (firstSlide.getBoundingClientRect().width + gapPx) : (pager.clientWidth || 1);
          const idx = Math.max(0, Math.min(items.length - 1, Math.round(Math.abs(pager.scrollLeft) / step)));
          if (idx !== activeIdx) {
            activeIdx = idx;
            syncNavControls();
          }
        }, 70);
      });
    }

    if (readerResizeHandler) {
      window.removeEventListener('resize', readerResizeHandler);
      window.removeEventListener('orientationchange', readerResizeHandler);
    }
    let resizeTimer = null;
    readerResizeHandler = () => {
      snapToActiveInstant();
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(snapToActiveInstant, 80);
    };
    window.addEventListener('resize', readerResizeHandler);
    window.addEventListener('orientationchange', readerResizeHandler);

    const dmHost = main.querySelector('#dots-map-host');
    if (dmHost) {
      mountDotsMap(dmHost, {
        count: items.length,
        activeIndex: activeIdx,
        doneFlags: items.map((i) => getProgress(i.id, curCat, prayerArg).completed),
        onSelect: (idx) => scrollToCard(idx),
      });
    }

    const handleIncrement = async (idx) => {
      if (!showCounter) return;
      const item = items[idx];
      if (!item) return;
      const prog = getProgress(item.id, curCat, prayerArg);
      const target = getTargetCountFor(item);
      if (prog.completed) {
        if (idx + 1 < items.length) scrollToCard(idx + 1);
        return;
      }
      const nextCount = isOneTap(item.id) ? target : prog.currentCount + 1;
      const rec = await setItemProgress(item, curCat, nextCount, { prayer: prayerArg });
      if (rec.completed && idx + 1 < items.length) {
        setTimeout(() => {
          activeIdx = idx + 1;
          draw();
        }, 280);
      } else {
        draw();
      }
    };

    main.querySelectorAll('[data-tap-card]').forEach((card) => {
      let downX = 0;
      let downY = 0;
      let downScrollTop = 0;
      const bodyEl = card.querySelector('.dhikr-card__body');
      card.addEventListener('pointerdown', (e) => {
        downX = e.clientX;
        downY = e.clientY;
        downScrollTop = bodyEl ? bodyEl.scrollTop : 0;
      });
      card.addEventListener('click', (e) => {
        if (e.target.closest('[data-stop-tap]')) return;
        const moved = Math.hypot(e.clientX - downX, e.clientY - downY) > 10;
        const scrolled = bodyEl && Math.abs(bodyEl.scrollTop - downScrollTop) > 4;
        if (moved || scrolled) return;
        handleIncrement(Number(card.dataset.tapCard));
      });
    });
    main.querySelectorAll('[data-tap-btn]').forEach((btn) =>
      btn.addEventListener('click', () => handleIncrement(Number(btn.dataset.tapBtn)))
    );
    main.querySelectorAll('[data-reset-item]').forEach((btn) =>
      btn.addEventListener('click', async () => {
        await setItemProgress(items[Number(btn.dataset.resetItem)], curCat, 0, { prayer: prayerArg });
        draw();
      })
    );
    main.querySelector('[data-reset-session]')?.addEventListener('click', async () => {
      await resetCategoryProgress(curCat, prayerArg);
      activeIdx = 0;
      showToast(t('session_reset_toast', 'Session reset'));
      draw();
    });
    main.querySelector('[data-prev-card]')?.addEventListener('click', () => scrollToCard(activeIdx - 1));
    main.querySelector('[data-next-card]')?.addEventListener('click', () => scrollToCard(activeIdx + 1));

    main.querySelectorAll('[data-bookmark]').forEach((btn) =>
      btn.addEventListener('click', async () => {
        await toggleBookmark(btn.dataset.bookmark);
        draw();
      })
    );
    main.querySelectorAll('[data-folder]').forEach((btn) =>
      btn.addEventListener('click', () => openFolderAssignModal(btn.dataset.folder))
    );
    main.querySelectorAll('[data-studio]').forEach((btn) =>
      btn.addEventListener('click', () => navigate(`#/studio/${encodeURIComponent(btn.dataset.studio)}`))
    );
    main.querySelectorAll('[data-benefits]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const it = state.dhikrsById.get(btn.dataset.benefits);
        if (it) openBenefitsModal(it);
      })
    );
    main.querySelectorAll('[data-edit]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const it = state.dhikrsById.get(btn.dataset.edit);
        if (it) openCustomDhikrEditorModal(it, it.folderId, () => draw());
      })
    );
    main.querySelectorAll('[data-share]').forEach((btn) =>
      btn.addEventListener('click', async () => {
        const it = state.dhikrsById.get(btn.dataset.share);
        if (!it) return;
        const src = localizeSource(it.reference, lang);
        const text = `${localizedTitle(it, lang)}\n\n${it.arabic}${localizedTranslation(it, lang) ? `\n\n${localizedTranslation(it, lang)}` : ''}${src ? `\n\n— ${src}` : ''}`;
        if (navigator.share) {
          try { await navigator.share({ title: localizedTitle(it, lang), text }); return; } catch { /* fallback */ }
        }
        try {
          await navigator.clipboard.writeText(text);
          showToast(t('copied_to_clipboard', 'Copied to clipboard'));
        } catch {
          showToast(t('copy_not_available', 'Copy not available'));
        }
      })
    );

    wireAudioBar(main);

    if (readerKeyHandler) window.removeEventListener('keydown', readerKeyHandler);
    readerKeyHandler = (e) => {
      if (e.key === 'Escape' && overflowOpen) {
        overflowOpen = false;
        draw();
        return;
      }
      if (document.getElementById('modal-root')?.innerHTML) return;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      const rtl = isRtl(state.prefs.selectedLanguage);
      if (e.key === 'ArrowRight') scrollToCard(activeIdx + (rtl ? -1 : 1));
      else if (e.key === 'ArrowLeft') scrollToCard(activeIdx + (rtl ? 1 : -1));
      else if (e.key === ' ' && showCounter && currentItem) {
        e.preventDefault();
        handleIncrement(activeIdx);
      }
    };
    window.addEventListener('keydown', readerKeyHandler);
  };

  unsubPlayer = subscribePlayer(() => syncInlineAudioBars());
  draw();
}
