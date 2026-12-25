// DeepChuni Dev-Only Team & Team Activity Leaderboard UI (lazy chunk: teams)
// Supports standalone top-level Team page (#teamPage), Activity Hub 「小队」 sub-tab, and Leaderboard 「Team 排行」 tab.
(function () {
  'use strict';

  const THEME_PRESETS = [
    '#0ea5e9', '#6366f1', '#10b981', '#f59e0b',
    '#ec4899', '#ef4444', '#8b5cf6', '#14b8a6'
  ];

  const EMBLEM_SVG = '<svg viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true">'
    + '<path d="M10 1.8 17.2 5.2v5.1c0 4.2-3 7.2-7.2 8.2-4.2-1-7.2-4-7.2-8.2V5.2L10 1.8Z" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>'
    + '<path d="M10 5.4 13.4 9.8 10 14.2 6.6 9.8 10 5.4Z" fill="currentColor"/>'
    + '</svg>';

  const DIFF_LABELS = ['BAS', 'ADV', 'EXP', 'MAS', 'ULT', 'WE'];
  const LOG_LABELS = {
    team_create: '创建了小队',
    team_update: '更新了小队资料与公告',
    member_join: '加入了小队',
    member_leave: '退出了小队',
    member_kick: '移除了 1 名成员',
    leader_transfer: '转让了队长权限',
    invite_reset: '重置了小队邀请码',
    checkin: '完成了今日小队打卡',
    course_update: '更新了队内原创课题',
    course_clear: '清空了队内原创课题'
  };

  const state = {
    hubHost: null,
    standalone: false,
    hubTab: 'my', // 'my' | 'leaderboard' | 'directory'
    mySection: 'roster', // 'roster' | 'course' | 'board'
    lbHost: null,
    myTeam: null,
    checkedInToday: false,
    leaderboard: [],
    myRankedTeam: null,
    directory: [],
    dirQuery: '',
    dirPublicOnly: false,
    rules: null,
    loading: false,
    error: '',
    accountUid: null,
    postDraft: '',
    posting: false
  };

  const hEsc = s => (typeof esc === 'function'
    ? esc(s)
    : String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));

  const safeColor = c => (/^#[0-9a-f]{6}$/i.test(String(c || '').trim()) ? String(c).trim().toLowerCase() : '#0ea5e9');
  const safeEmblemId = em => (/^(?:rainbow|gold|silver|purple|red|yellow|green|normal)$/.test(String(em?.id || '')) ? em.id : 'normal');
  const safeBoard = b => (['none', 'silver', 'gold', 'platina', 'rainbow', 'kiwami'].includes(String(b || '')) ? String(b) : 'none');
  const currentUser = () => (typeof siteUser !== 'undefined' && siteUser) ? siteUser : null;
  const devEnabled = () => typeof isDevSite === 'function' && isDevSite();
  const showToast = msg => { if (typeof toast === 'function') toast(msg); };

  function fmtTime(ts) {
    if (!ts) return '—';
    const d = new Date(Number(ts) + 8 * 3600000);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toISOString().slice(5, 16).replace('T', ' ').replace('-', '/');
  }

  function formatMetric(v, digits = 2) {
    if (v == null || !Number.isFinite(Number(v))) return null;
    return Number(v).toFixed(digits);
  }

  function lampTag(lamp) {
    if (lamp === 'alljusticecritical') return '<span class="tm-lamp is-ajc">AJC</span>';
    if (lamp === 'alljustice') return '<span class="tm-lamp is-aj">AJ</span>';
    if (lamp === 'fullcombo') return '<span class="tm-lamp is-fc">FC</span>';
    return '';
  }

  function syncGlobalTeamSummary(team) {
    if (typeof window.DeepChuniRefreshTeam === 'function') {
      window.DeepChuniRefreshTeam(team || null);
    }
  }

  async function apiJson(url, method = 'GET', payload = undefined) {
    const res = await fetch(url, {
      method,
      credentials: 'same-origin',
      cache: 'no-store',
      headers: payload !== undefined ? { 'Content-Type': 'application/json' } : {},
      ...(payload !== undefined ? { body: JSON.stringify(payload) } : {})
    });
    let data = {};
    try { data = await res.json(); } catch {}
    if (!res.ok) throw new Error(data?.error || '请求失败，请稍后重试');
    return data;
  }

  function ruleNoticeText() {
    const days = Number(state.rules?.windowDays || 14);
    const base = state.rules?.notice || '活跃度规则为测试站预览规则，后续会调整';
    return `${base}（当前统计近 ${days} 天活跃成员、成绩同步、挑战课题与小队打卡）。`;
  }

  function renderTagBadge(team) {
    return `<span class="tm-tag" style="--tm-accent:${safeColor(team?.themeColor)}">${hEsc(team?.tag || 'TEAM')}</span>`;
  }

  function renderEmblemPill(team) {
    const em = team?.emblem || { id: 'normal', label: '灰', en: 'NORMAL' };
    const id = safeEmblemId(em);
    return `<span class="tm-emblem-chip is-emblem-${id}" title="CHUNITHM Team Emblem · ${hEsc(em.label)}徽章 (${hEsc(em.en || '')})">${EMBLEM_SVG}<span>${hEsc(em.label)}徽章</span></span>`;
  }

  function renderEmblemLegendHtml() {
    return `<details class="tm-legend">
      <summary>Team Emblem 8 档官方徽章与活跃度规则说明</summary>
      <div class="tm-legend-body">
        <div class="tm-legend-grid">
          <span class="tm-emblem-chip is-emblem-rainbow">${EMBLEM_SVG}虹 · Top 排名领跑</span>
          <span class="tm-emblem-chip is-emblem-gold">${EMBLEM_SVG}金 · 上位排名</span>
          <span class="tm-emblem-chip is-emblem-silver">${EMBLEM_SVG}银 · 进阶排名</span>
          <span class="tm-emblem-chip is-emblem-purple">${EMBLEM_SVG}紫 · 500+ pt</span>
          <span class="tm-emblem-chip is-emblem-red">${EMBLEM_SVG}赤 · 300+ pt</span>
          <span class="tm-emblem-chip is-emblem-yellow">${EMBLEM_SVG}黄 · 150+ pt</span>
          <span class="tm-emblem-chip is-emblem-green">${EMBLEM_SVG}绿 · 50+ pt</span>
          <span class="tm-emblem-chip is-emblem-normal">${EMBLEM_SVG}灰 · 新建小队</span>
        </div>
        <p class="tm-legend-note">${hEsc(ruleNoticeText())} 活跃成员 +25/人、同步 +12/次（上限 10）、课题档位 +35/档（上限 8）、每日打卡 +10/天（上限 14）；2 人及以上共同活跃可享最高 +180 凝聚力加成。</p>
      </div>
    </details>`;
  }

  function renderLeaderboardRowsHtml(rows) {
    if (!rows.length) {
      return '<div class="tm-empty">暂无小队上榜，快去创建或加入一个小队吧。</div>';
    }
    return `<div class="tm-list">${rows.map(t => {
      const emId = safeEmblemId(t.emblem);
      const rCls = t.rank === 1 ? 'r-1' : t.rank === 2 ? 'r-2' : t.rank === 3 ? 'r-3' : '';
      const modePill = t.isPublic ? '<span class="tm-pill">公开加入</span>' : '<span class="tm-pill">仅邀请</span>';
      const avgRt = formatMetric(t.avgRating, 2);
      return `<button type="button" class="tm-lb-row tm-row-click is-emblem-${emId}${t.isMyTeam ? ' is-mine' : ''}" data-tm-open="${hEsc(t.id)}">
        <div class="tm-rank ${rCls}">
          <span>#${Number(t.rank || 1)}</span>
          ${t.tied ? '<small>并列</small>' : ''}
        </div>
        <div class="tm-lb-emblem is-emblem-${emId}" aria-hidden="true">${EMBLEM_SVG}</div>
        <div class="tm-lb-main">
          <div class="tm-lb-title">
            ${renderTagBadge(t)}
            <span class="tm-lb-name" title="${hEsc(t.name)}">${hEsc(t.name)}</span>
            ${t.isMyTeam ? '<span class="tm-pill is-leader">我的小队</span>' : ''}
            ${t.hasCourse ? '<span class="tm-pill is-course">队内课题</span>' : ''}
            ${modePill}
          </div>
          <div class="tm-lb-meta">
            <span>队长：${hEsc(t.leader?.name || '队长')}</span>
            <span>成员 ${Number(t.memberCount || 0)}/${Number(t.maxMembers || 30)}</span>
            <span>近窗活跃 ${Number(t.activeMemberCount || 0)} 人</span>
            ${avgRt != null ? `<span>均 RT ${avgRt}</span>` : ''}
          </div>
        </div>
        <div class="tm-lb-score">
          <strong>${Number(t.activityScore || 0).toLocaleString('en-US')}</strong>
          <small>${hEsc(t.emblem?.label || '灰')}徽章 · 活跃度</small>
        </div>
      </button>`;
    }).join('')}</div>`;
  }

  function renderMembersHtml(team, { allowManage = false } = {}) {
    const members = Array.isArray(team?.members) ? team.members : [];
    if (!members.length) return '<div class="tm-empty">暂无成员信息。</div>';
    const isLeader = allowManage && team.viewerRole === 'leader';
    return `<div class="tm-members">${members.map(m => {
      const board = safeBoard(m.board);
      const rt = formatMetric(m.rating, 2);
      const op = formatMetric(m.op, 2);
      const opPct = formatMetric(m.opPct, 2);
      const statsParts = [];
      if (m.statsHidden) {
        statsParts.push('成绩已按隐私设置隐藏');
      } else {
        if (rt != null) statsParts.push(`Rating ${rt}`);
        if (op != null) statsParts.push(`OP ${op}${opPct != null ? ` (${opPct}%)` : ''}`);
        if (m.level != null) statsParts.push(`Lv.${m.level}`);
        if (!statsParts.length) statsParts.push('暂无公开成绩');
      }
      const det = m.activityDetail || {};
      const detChips = [
        det.checkinCount > 0 ? `打卡 ${det.checkinCount}` : '',
        det.syncCount > 0 ? `同步 ${det.syncCount}` : '',
        det.challengeCount > 0 ? `课题 ${det.challengeCount}` : '',
        det.dailyCount > 0 ? `每日 ${det.dailyCount}` : ''
      ].filter(Boolean);
      const manageBtns = isLeader && m.role !== 'leader' && m.userId
        ? `<button type="button" class="tm-btn is-sm" data-tm-transfer="${hEsc(team.id)}" data-tm-uid="${hEsc(m.userId)}" data-tm-uname="${hEsc(m.displayName)}">转让</button>
           <button type="button" class="tm-btn is-sm is-danger" data-tm-kick="${hEsc(team.id)}" data-tm-uid="${hEsc(m.userId)}" data-tm-uname="${hEsc(m.displayName)}">移除</button>`
        : '';
      return `<div class="tm-member-row board-${board}${m.isMe ? ' is-me' : ''}">
        <img class="tm-avatar" src="${hEsc(m.avatar || '/theme/avatar-blue-whale-reference?head=1')}" alt="" loading="lazy" decoding="async">
        <div class="tm-member-info">
          <div class="tm-member-name-row">
            <span class="tm-member-name">${hEsc(m.displayName || '玩家')}</span>
            <span class="tm-pill${m.role === 'leader' ? ' is-leader' : ''}">${m.role === 'leader' ? '队长' : '成员'}</span>
            ${m.isMe ? '<span class="tm-pill">我</span>' : ''}
            ${m.isActive ? '<span class="tm-pill is-active-dot">活跃</span>' : ''}
          </div>
          <div class="tm-member-sub">
            <span>${hEsc(statsParts.join(' · '))}</span>
            ${detChips.length ? `<span class="tm-member-det">${hEsc(detChips.join(' / '))}</span>` : ''}
          </div>
        </div>
        <div class="tm-member-right">
          <div class="tm-contrib">
            <b>+${Number(m.activityScore || 0)}</b>
            <small>活跃贡献</small>
          </div>
          ${manageBtns}
        </div>
      </div>`;
    }).join('')}</div>`;
  }

  function renderCourseSectionHtml(team, { allowEdit = false } = {}) {
    const course = team?.course || null;
    const isLeader = allowEdit && team?.viewerRole === 'leader';
    const board = Array.isArray(team?.courseBoard) ? team.courseBoard : [];

    if (!course || !Array.isArray(course.songs) || !course.songs.length) {
      return `<div class="tm-course-empty">
        <div class="tm-course-empty-ico" aria-hidden="true">${EMBLEM_SVG}</div>
        <h4>尚未设定队内原创课题（Team Original Course）</h4>
        <p class="tm-sub">参考日服 / 国际服 CHUNITHM-NET 队内课题玩法：队长可从全站曲库自选 1–3 首谱面作为本队专属连曲挑战，系统自动汇总全队已同步成绩生成队内总分榜。</p>
        ${isLeader ? `<button type="button" class="tm-btn is-primary" data-tm-course-edit="${hEsc(team.id)}">＋ 设定队内课题</button>` : '<span class="tm-sub">请等待队长设定本队专属课题。</span>'}
      </div>`;
    }

    const songsHtml = `<div class="tm-course-songs">${course.songs.map((s, idx) => {
      const diffCls = `diff-${Number(s.difficulty || 3)}`;
      const diffTxt = DIFF_LABELS[Number(s.difficulty)] || s.diffName || 'MAS';
      return `<div class="tm-course-song">
        <span class="tm-course-track">TRACK ${idx + 1}</span>
        <img class="tm-course-jacket" src="${hEsc(s.jacket || (`/jacket/${s.id}?v=90`))}" alt="" loading="lazy">
        <div class="tm-course-song-info">
          <strong class="tm-course-song-title" title="${hEsc(s.title)}">${hEsc(s.title)}</strong>
          <div class="tm-course-song-meta">
            <span class="tm-diff-chip ${diffCls}">${hEsc(diffTxt)}${s.level ? ' ' + hEsc(s.level) : ''}</span>
            ${s.constant != null ? `<span class="tm-const-chip">定数 ${Number(s.constant).toFixed(1)}</span>` : ''}
          </div>
        </div>
      </div>`;
    }).join('')}</div>`;

    const boardHtml = !board.length
      ? '<div class="tm-empty">暂无成员课题成绩。</div>'
      : `<div class="tm-course-board">${board.map(row => {
          const rCls = row.rank === 1 ? 'r-1' : row.rank === 2 ? 'r-2' : row.rank === 3 ? 'r-3' : '';
          const perSongs = (row.songs || []).map((sc, i) => sc.score != null
            ? `<span class="tm-cb-song"><b>T${i + 1}</b> ${Number(sc.score).toLocaleString('en-US')}${lampTag(sc.lamp)}</span>`
            : `<span class="tm-cb-song is-miss"><b>T${i + 1}</b> 未游玩</span>`
          ).join('');
          return `<div class="tm-cb-row board-${safeBoard(row.board)}${row.isMe ? ' is-me' : ''}">
            <div class="tm-rank ${rCls}"><span>${row.rank ? '#' + row.rank : '—'}</span></div>
            <img class="tm-avatar is-sm" src="${hEsc(row.avatar || '/theme/avatar-blue-whale-reference?head=1')}" alt="" loading="lazy">
            <div class="tm-cb-main">
              <div class="tm-member-name-row">
                <span class="tm-member-name">${hEsc(row.displayName || '玩家')}</span>
                ${row.role === 'leader' ? '<span class="tm-pill is-leader">队长</span>' : ''}
                ${row.complete ? '<span class="tm-pill is-active-dot">全曲已打</span>' : `<span class="tm-pill">${Number(row.playedCount || 0)}/${course.songs.length} 曲</span>`}
              </div>
              <div class="tm-cb-songs">${row.statsHidden ? '<span class="tm-sub">成绩已按隐私设置隐藏</span>' : perSongs}</div>
            </div>
            <div class="tm-cb-total">
              <strong>${row.totalScore != null ? Number(row.totalScore).toLocaleString('en-US') : '—'}</strong>
              <small>课题总分</small>
            </div>
          </div>`;
        }).join('')}</div>`;

    return `<div class="tm-course-panel">
      <div class="tm-course-head">
        <div class="tm-course-title-wrap">
          <span class="tm-pill is-course">TEAM ORIGINAL COURSE</span>
          <h4>${hEsc(course.title)}</h4>
          ${course.note ? `<p class="tm-sub">${hEsc(course.note)}</p>` : ''}
        </div>
        ${isLeader ? `<div class="tm-actions">
          <button type="button" class="tm-btn is-sm is-primary" data-tm-course-edit="${hEsc(team.id)}">修改课题</button>
          <button type="button" class="tm-btn is-sm is-danger" data-tm-course-clear="${hEsc(team.id)}">清空课题</button>
        </div>` : ''}
      </div>
      ${songsHtml}
      <div class="tm-section-head">
        <h4>队内课题成绩榜</h4>
        <span class="tm-sub">按完成曲数与累计总分实时排行</span>
      </div>
      ${boardHtml}
    </div>`;
  }

  function renderBoardAndLogsHtml(team) {
    const posts = Array.isArray(team?.posts) ? team.posts : [];
    const logs = Array.isArray(team?.recentLogs) ? team.recentLogs : [];
    const postsHtml = !posts.length
      ? '<div class="tm-empty">留言板还没有消息，发第一条招呼吧。</div>'
      : `<div class="tm-posts">${posts.map(p => `<article class="tm-post${p.isPinned ? ' is-pinned' : ''}">
          <div class="tm-post-head">
            <img class="tm-avatar is-xs" src="${hEsc(p.authorAvatar || '/theme/avatar-blue-whale-reference?head=1')}" alt="" loading="lazy">
            <strong class="tm-post-author">${hEsc(p.authorName || '队员')}</strong>
            ${p.authorRole === 'leader' ? '<span class="tm-pill is-leader">队长</span>' : ''}
            ${p.isPinned ? '<span class="tm-pill is-course">置顶</span>' : ''}
            <small class="tm-post-time">${hEsc(fmtTime(p.createdAt))}</small>
            <div class="tm-post-ops">
              ${p.canPin ? `<button type="button" class="tm-btn is-xs" data-tm-post-pin="${hEsc(p.id)}" data-tm-pin-val="${p.isPinned ? '0' : '1'}">${p.isPinned ? '取消置顶' : '置顶'}</button>` : ''}
              ${p.canDelete ? `<button type="button" class="tm-btn is-xs is-danger" data-tm-post-del="${hEsc(p.id)}">删除</button>` : ''}
            </div>
          </div>
          <p class="tm-post-body">${hEsc(p.content)}</p>
        </article>`).join('')}</div>`;

    const logsHtml = !logs.length
      ? '<div class="tm-empty">暂无最近动态。</div>'
      : `<div class="tm-logs">${logs.map(l => {
          const base = LOG_LABELS[l.action] || l.action;
          const extra = l.action === 'course_update' && l.detail?.title ? `「${l.detail.title}」` : '';
          return `<div class="tm-log-row">
            <img class="tm-avatar is-xs" src="${hEsc(l.actorAvatar || '/theme/avatar-blue-whale-reference?head=1')}" alt="" loading="lazy">
            <span class="tm-log-text"><b>${hEsc(l.actorName || '成员')}</b> ${hEsc(base + extra)}</span>
            <small class="tm-log-time">${hEsc(fmtTime(l.createdAt))}</small>
          </div>`;
        }).join('')}</div>`;

    return `<div class="tm-board-grid">
      <section class="tm-board-col">
        <div class="tm-section-head">
          <h4>队内留言板（仅本队可见）</h4>
          <span class="tm-sub">${posts.length} 条留言</span>
        </div>
        <form class="tm-post-form" id="tmPostForm">
          <textarea id="tmPostInput" rows="2" maxlength="240" placeholder="约打、分享课题心得或队内通知…（最多 240 字）">${hEsc(state.postDraft)}</textarea>
          <div class="tm-post-form-foot">
            <span class="tm-sub">仅本小队成员可查看与回复</span>
            <button type="submit" class="tm-btn is-sm is-primary" id="tmPostSubmit" ${state.posting ? 'disabled' : ''}>${state.posting ? '发送中…' : '发布留言'}</button>
          </div>
        </form>
        ${postsHtml}
      </section>
      <section class="tm-logs-col">
        <div class="tm-section-head">
          <h4>队伍动态</h4>
          <span class="tm-sub">最近 ${logs.length} 条记录</span>
        </div>
        ${logsHtml}
      </section>
    </div>`;
  }

  function openConfirmDialog(title, message, confirmLabel, danger, onConfirm) {
    if (typeof insightDialog !== 'function') return;
    const dlg = insightDialog('teamConfirmDialog', title);
    const body = dlg.querySelector('.insight-body');
    body.innerHTML = `<div class="tm-form">
      <p class="tm-bio">${hEsc(message)}</p>
      <p class="tm-err" id="tmConfirmErr" hidden></p>
      <div class="tm-actions">
        <button type="button" class="tm-btn" id="tmConfirmCancel">取消</button>
        <button type="button" class="tm-btn ${danger ? 'is-danger' : 'is-primary'}" id="tmConfirmOk">${hEsc(confirmLabel)}</button>
      </div>
    </div>`;
    body.querySelector('#tmConfirmCancel').onclick = () => dlg.close();
    body.querySelector('#tmConfirmOk').onclick = async () => {
      const btn = body.querySelector('#tmConfirmOk');
      const errEl = body.querySelector('#tmConfirmErr');
      btn.disabled = true;
      errEl.hidden = true;
      try {
        await onConfirm();
        dlg.close();
      } catch (err) {
        errEl.textContent = err.message || '操作失败';
        errEl.hidden = false;
        btn.disabled = false;
      }
    };
  }

  function openTeamFormDialog(editingTeam = null, onSaved = null) {
    if (typeof insightDialog !== 'function') return;
    const isEdit = Boolean(editingTeam);
    const initColor = safeColor(editingTeam?.themeColor || THEME_PRESETS[0]);
    const initPublic = isEdit ? Boolean(editingTeam.isPublic) : true;
    const initMax = Number(editingTeam?.maxMembers || 30);
    const minMax = isEdit ? Math.max(2, Number(editingTeam.memberCount || 1)) : 2;
    const dlg = insightDialog('teamFormDialog', isEdit ? '编辑小队资料' : '创建新小队');
    const body = dlg.querySelector('.insight-body');

    body.innerHTML = `<form class="tm-form" id="tmTeamForm">
      <div class="tm-form-preview is-emblem-${safeEmblemId(editingTeam?.emblem)}">
        <span class="tm-lb-emblem is-emblem-${safeEmblemId(editingTeam?.emblem)}">${EMBLEM_SVG}</span>
        <span class="tm-tag" id="tmPreviewTag" style="--tm-accent:${initColor}">${hEsc(editingTeam?.tag || 'TAG')}</span>
        <strong id="tmPreviewName">${hEsc(editingTeam?.name || '我的小队')}</strong>
      </div>
      <div class="tm-form-row">
        <label>小队名称（2–24 字）
          <input type="text" id="tmFormName" required minlength="2" maxlength="24" value="${hEsc(editingTeam?.name || '')}" placeholder="例如：深海企鹅应援团">
        </label>
        <label>徽章标签（2–6 字，无空格）
          <input type="text" id="tmFormTag" required minlength="2" maxlength="6" value="${hEsc(editingTeam?.tag || '')}" placeholder="例如：PENG">
        </label>
      </div>
      <label>对外招募简介（可选，最多 160 字，全站可见）
        <textarea id="tmFormBio" maxlength="160" rows="2" placeholder="介绍小队氛围、常驻机厅或招募要求">${hEsc(editingTeam?.bio || '')}</textarea>
      </label>
      <label>队内置顶公告（可选，最多 300 字，仅本队成员可见）
        <textarea id="tmFormNotice" maxlength="300" rows="2" placeholder="例如：本周队内课题已更新，记得每日打卡！">${hEsc(editingTeam?.notice || '')}</textarea>
      </label>
      <div class="tm-form-row">
        <div class="tm-field-group">
          <span class="tm-field-lbl">小队标志强调色</span>
          <div class="tm-swatches" id="tmColorSwatches">
            ${THEME_PRESETS.map(c => `<button type="button" class="tm-swatch${c === initColor ? ' is-active' : ''}" data-tm-swatch="${c}" style="--sw:${c}" aria-label="选择主题色 ${c}"></button>`).join('')}
            <input type="color" id="tmFormColor" value="${initColor}" aria-label="自定义小队主题色">
          </div>
        </div>
        <label>人数上限（${minMax}–50 人）
          <input type="number" id="tmFormMaxMembers" min="${minMax}" max="50" step="1" value="${initMax}">
        </label>
      </div>
      <label class="tm-checkbox-line">
        <input type="checkbox" id="tmFormPublic" ${initPublic ? 'checked' : ''}>
        <span>允许公开加入（关闭后仅能通过 8 位邀请码或邀请链接加入）</span>
      </label>
      <p class="tm-err" id="tmFormErr" hidden></p>
      <div class="tm-actions">
        <button type="button" class="tm-btn" id="tmFormCancel">取消</button>
        <button type="submit" class="tm-btn is-primary" id="tmFormSubmit">${isEdit ? '保存修改' : '创建小队'}</button>
      </div>
    </form>`;

    const nameInp = body.querySelector('#tmFormName');
    const tagInp = body.querySelector('#tmFormTag');
    const colorInp = body.querySelector('#tmFormColor');
    const previewTag = body.querySelector('#tmPreviewTag');
    const previewName = body.querySelector('#tmPreviewName');
    const swatches = body.querySelectorAll('[data-tm-swatch]');
    const syncPreview = () => {
      previewName.textContent = nameInp.value.trim() || '我的小队';
      previewTag.textContent = tagInp.value.trim() || 'TAG';
      previewTag.style.setProperty('--tm-accent', safeColor(colorInp.value));
      swatches.forEach(s => s.classList.toggle('is-active', s.dataset.tmSwatch === safeColor(colorInp.value)));
    };
    nameInp.addEventListener('input', syncPreview);
    tagInp.addEventListener('input', syncPreview);
    colorInp.addEventListener('input', syncPreview);
    swatches.forEach(btn => btn.addEventListener('click', () => {
      colorInp.value = btn.dataset.tmSwatch;
      syncPreview();
    }));

    body.querySelector('#tmFormCancel').onclick = () => dlg.close();
    body.querySelector('#tmTeamForm').onsubmit = async e => {
      e.preventDefault();
      const errEl = body.querySelector('#tmFormErr');
      const submitBtn = body.querySelector('#tmFormSubmit');
      errEl.hidden = true;
      submitBtn.disabled = true;
      try {
        const payload = {
          name: nameInp.value.trim(),
          tag: tagInp.value.trim(),
          bio: body.querySelector('#tmFormBio').value.trim(),
          notice: body.querySelector('#tmFormNotice').value.trim(),
          themeColor: safeColor(colorInp.value),
          maxMembers: Number(body.querySelector('#tmFormMaxMembers').value || 30),
          isPublic: Boolean(body.querySelector('#tmFormPublic').checked)
        };
        const res = isEdit
          ? await apiJson('/api/teams/' + encodeURIComponent(editingTeam.id), 'PATCH', payload)
          : await apiJson('/api/teams', 'POST', payload);
        showToast(isEdit ? '小队资料已更新' : `已创建小队「${res.team?.name || payload.name}」`);
        dlg.close();
        if (res.team) {
          state.myTeam = res.team;
          syncGlobalTeamSummary(res.team);
        }
        await refreshAll();
        if (typeof onSaved === 'function') await onSaved(res.team);
      } catch (err) {
        errEl.textContent = err.message || '提交失败';
        errEl.hidden = false;
        submitBtn.disabled = false;
      }
    };
  }

  function getCatalogSongsForCoursePicker() {
    const all = [];
    const seen = new Set();
    const pushList = list => {
      if (!Array.isArray(list)) return;
      for (const s of list) {
        const id = Number(s?.id);
        if (!Number.isInteger(id) || seen.has(id)) continue;
        seen.add(id);
        all.push(s);
      }
    };
    if (typeof catalog === 'object' && Array.isArray(catalog?.songs)) pushList(catalog.songs);
    if (typeof deletedSongsJp === 'object' && Array.isArray(deletedSongsJp?.songs)) pushList(deletedSongsJp.songs);
    return all;
  }

  function openCourseEditorDialog(team, onSaved = null) {
    if (typeof insightDialog !== 'function') return;
    const existing = team?.course || null;
    const selected = (existing?.songs || []).map(s => ({ ...s }));
    const songsPool = getCatalogSongsForCoursePicker();

    const dlg = insightDialog('teamCourseDialog', existing ? '修改队内原创课题' : '设定队内原创课题（Team Course）');
    const body = dlg.querySelector('.insight-body');
    body.innerHTML = `<form class="tm-form" id="tmCourseForm">
      <div class="tm-form-row">
        <label>课题名称（2–32 字）
          <input type="text" id="tmCourseTitle" required minlength="2" maxlength="32" value="${hEsc(existing?.title || '')}" placeholder="例如：每周 14+ 热身三连">
        </label>
        <label>课题说明（可选，最多 160 字）
          <input type="text" id="tmCourseNote" maxlength="160" value="${hEsc(existing?.note || '')}" placeholder="例如：全队目标总分 3,025,000+">
        </label>
      </div>
      <div class="tm-field-group">
        <span class="tm-field-lbl">已选课题谱面（1–3 首）</span>
        <div id="tmCoursePicked" class="tm-course-picked"></div>
      </div>
      <label>搜索曲库添加谱面
        <input type="search" id="tmCourseSearch" placeholder="输入曲名、曲师、ID 或等级搜索（如 15 / Endmark / 103）…" autocomplete="off">
      </label>
      <div id="tmCourseResults" class="tm-course-results"></div>
      <p class="tm-err" id="tmCourseErr" hidden></p>
      <div class="tm-actions">
        <button type="button" class="tm-btn" id="tmCourseCancel">取消</button>
        <button type="submit" class="tm-btn is-primary" id="tmCourseSubmit">保存队内课题</button>
      </div>
    </form>`;

    const pickedEl = body.querySelector('#tmCoursePicked');
    const resultsEl = body.querySelector('#tmCourseResults');
    const searchInp = body.querySelector('#tmCourseSearch');
    const errEl = body.querySelector('#tmCourseErr');

    const renderPicked = () => {
      if (!selected.length) {
        pickedEl.innerHTML = '<div class="tm-sub">尚未选择谱面，请在下方点击难度按钮添加（最多 3 首）。</div>';
        return;
      }
      pickedEl.innerHTML = selected.map((s, idx) => `<div class="tm-picked-chip">
        <span class="tm-course-track">T${idx + 1}</span>
        <img src="${hEsc(s.jacket || (`/jacket/${s.id}?v=90`))}" alt="">
        <span class="tm-picked-title">${hEsc(s.title)}</span>
        <span class="tm-diff-chip diff-${s.difficulty}">${hEsc(DIFF_LABELS[s.difficulty] || 'MAS')}${s.level ? ' ' + hEsc(s.level) : ''}</span>
        <button type="button" class="tm-btn is-xs is-danger" data-tm-rm-song="${idx}" aria-label="移除谱面">×</button>
      </div>`).join('');
      pickedEl.querySelectorAll('[data-tm-rm-song]').forEach(b => b.onclick = () => {
        selected.splice(Number(b.dataset.tmRmSong), 1);
        renderPicked();
      });
    };

    const renderSearchResults = () => {
      const q = String(searchInp.value || '').trim().toLowerCase();
      const hits = [];
      for (const s of songsPool) {
        const diffs = (s.difficulties || []).filter(d => Number(d.difficulty) >= 0 && Number(d.difficulty) <= 4);
        if (!diffs.length) continue;
        if (!q || String(s.title || '').toLowerCase().includes(q)
          || String(s.artist || '').toLowerCase().includes(q)
          || String(s.id) === q
          || diffs.some(d => String(d.level || '').toLowerCase() === q)) {
          hits.push({ s, diffs });
          if (hits.length >= 18) break;
        }
      }
      if (!hits.length) {
        resultsEl.innerHTML = '<div class="tm-empty">没有找到匹配的曲目。</div>';
        return;
      }
      resultsEl.innerHTML = hits.map(({ s, diffs }) => `<div class="tm-sr-item">
        <img src="/jacket/${Number(s.id)}?v=90" alt="" loading="lazy">
        <div class="tm-sr-info">
          <b>${hEsc(s.title)}</b>
          <small>${hEsc(s.artist || '')} · #${Number(s.id)}</small>
        </div>
        <div class="tm-sr-diffs">${diffs.map(d => {
          const lv = d.level || '';
          const c = d.level_value ?? d.constant;
          return `<button type="button" class="tm-diff-btn diff-${Number(d.difficulty)}" data-tm-add-id="${Number(s.id)}" data-tm-add-diff="${Number(d.difficulty)}">${hEsc(DIFF_LABELS[Number(d.difficulty)] || 'MAS')} ${hEsc(lv)}${c != null ? ` (${Number(c).toFixed(1)})` : ''}</button>`;
        }).join('')}</div>
      </div>`).join('');
      resultsEl.querySelectorAll('[data-tm-add-id]').forEach(btn => btn.onclick = () => {
        errEl.hidden = true;
        if (selected.length >= 3) {
          errEl.textContent = '队内课题最多选择 3 首谱面，请先移除一首';
          errEl.hidden = false;
          return;
        }
        const id = Number(btn.dataset.tmAddId);
        const difficulty = Number(btn.dataset.tmAddDiff);
        if (selected.some(x => x.id === id && x.difficulty === difficulty)) {
          errEl.textContent = '该谱面已在课题列表中';
          errEl.hidden = false;
          return;
        }
        const song = songsPool.find(x => Number(x.id) === id);
        const dm = (song?.difficulties || []).find(d => Number(d.difficulty) === difficulty);
        selected.push({
          id,
          difficulty,
          title: song?.title || ('曲目 #' + id),
          artist: song?.artist || '',
          level: dm?.level || '',
          constant: dm?.level_value ?? dm?.constant ?? null,
          jacket: `/jacket/${id}?v=90`
        });
        renderPicked();
      });
    };

    renderPicked();
    renderSearchResults();
    searchInp.addEventListener('input', renderSearchResults);
    body.querySelector('#tmCourseCancel').onclick = () => dlg.close();
    body.querySelector('#tmCourseForm').onsubmit = async e => {
      e.preventDefault();
      errEl.hidden = true;
      if (!selected.length) {
        errEl.textContent = '请至少选择 1 首课题谱面';
        errEl.hidden = false;
        return;
      }
      const btn = body.querySelector('#tmCourseSubmit');
      btn.disabled = true;
      try {
        const res = await apiJson('/api/teams/' + encodeURIComponent(team.id) + '/course', 'PUT', {
          title: body.querySelector('#tmCourseTitle').value.trim(),
          note: body.querySelector('#tmCourseNote').value.trim(),
          songs: selected.map(s => ({ id: s.id, difficulty: s.difficulty }))
        });
        showToast('队内原创课题已更新');
        dlg.close();
        if (res.team) {
          state.myTeam = res.team;
          syncGlobalTeamSummary(res.team);
        }
        await refreshAll();
        if (typeof onSaved === 'function') await onSaved(res.team);
      } catch (err) {
        errEl.textContent = err.message || '保存失败';
        errEl.hidden = false;
        btn.disabled = false;
      }
    };
  }

  async function openTeamDetailDialog(teamId) {
    if (typeof insightDialog !== 'function') return;
    const dlg = insightDialog('teamDetailDialog', '小队详情');
    const body = dlg.querySelector('.insight-body');
    body.innerHTML = '<div class="tm-empty">正在读取小队详情…</div>';

    const renderDetail = team => {
      const titleEl = dlg.querySelector('.dialoghead h2, .insight-head h3');
      if (titleEl) titleEl.textContent = `[${team.tag}] ${team.name}`;
      const isLeader = team.viewerRole === 'leader';
      const canJoin = Boolean(currentUser()) && !state.myTeam && team.isPublic && team.memberCount < team.maxMembers;
      const bd = team.activityBreakdown || {};
      const emId = safeEmblemId(team.emblem);
      const avgRt = formatMetric(team.avgRating, 2);

      body.innerHTML = `<div class="tm-detail-wrap">
        <div class="tm-hero is-emblem-${emId}" style="--tm-accent:${safeColor(team.themeColor)}">
          <div class="tm-hero-top">
            <div class="tm-title-group">
              <div class="tm-title-row">
                ${renderTagBadge(team)}
                <h3 class="tm-name">${hEsc(team.name)}</h3>
                ${renderEmblemPill(team)}
                <span class="tm-pill">${team.isPublic ? '公开加入' : '仅邀请'}</span>
                ${team.rank ? `<span class="tm-pill is-rank">#${Number(team.rank)}${team.tied ? ' 并列' : ''}</span>` : ''}
              </div>
              <p class="tm-bio">${team.bio ? hEsc(team.bio) : '这个小队还没有填写简介。'}</p>
            </div>
            <div class="tm-actions">
              ${canJoin ? `<button type="button" class="tm-btn is-primary" id="tmDlgJoinBtn">加入小队</button>` : ''}
              ${isLeader ? `<button type="button" class="tm-btn" id="tmDlgEditBtn">编辑资料</button>` : ''}
              ${isLeader ? `<button type="button" class="tm-btn is-danger" id="tmDlgDisbandBtn">解散小队</button>` : ''}
            </div>
          </div>
          <div class="tm-stats-grid">
            <div class="tm-stat-box"><span>近 14 日活跃度</span><b>${Number(team.activityScore || 0).toLocaleString('en-US')}</b></div>
            <div class="tm-stat-box"><span>成员 / 活跃</span><b>${Number(team.memberCount || 0)}/${Number(team.maxMembers || 30)} · ${Number(team.activeMemberCount || 0)} 活跃</b></div>
            <div class="tm-stat-box"><span>队内均 RT</span><b>${avgRt != null ? avgRt : '—'}</b></div>
            <div class="tm-stat-box"><span>同步 / 课题 / 打卡</span><b>${Number(bd.totalSyncs || 0)} / ${Number(bd.totalChallengeTiers || 0)} / ${Number(bd.totalCheckins || 0)}</b></div>
          </div>
          ${isLeader && team.inviteCode ? `<div class="tm-invite-bar">
            <span class="tm-sub">邀请码：</span>
            <code class="tm-code">${hEsc(team.inviteCode)}</code>
            <button type="button" class="tm-btn is-sm" id="tmDlgCopyCode">复制邀请码</button>
            <button type="button" class="tm-btn is-sm" id="tmDlgCopyLink">复制邀请链接</button>
            <button type="button" class="tm-btn is-sm" id="tmDlgRegenCode">重置邀请码</button>
          </div>` : ''}
        </div>
        ${team.course ? `<div class="tm-dlg-section">${renderCourseSectionHtml(team, { allowEdit: isLeader })}</div>` : ''}
        <div class="tm-section-head">
          <h4>成员列表（${Number(team.memberCount || 0)} 人）</h4>
          <span class="tm-sub">已按成员个人隐私设置脱敏展示</span>
        </div>
        ${renderMembersHtml(team, { allowManage: isLeader })}
        <p class="tm-rule-note">${hEsc(ruleNoticeText())}</p>
      </div>`;

      body.querySelector('#tmDlgJoinBtn')?.addEventListener('click', async e => {
        const btn = e.currentTarget;
        btn.disabled = true;
        try {
          const res = await apiJson('/api/teams/join', 'POST', { teamId: team.id });
          showToast(`已加入小队「${team.name}」`);
          state.myTeam = res.team || null;
          syncGlobalTeamSummary(state.myTeam);
          await refreshAll();
          renderDetail(res.team);
        } catch (err) {
          showToast(err.message || '加入失败');
          btn.disabled = false;
        }
      });

      body.querySelector('#tmDlgEditBtn')?.addEventListener('click', () => {
        openTeamFormDialog(team, updated => { if (updated) renderDetail(updated); });
      });

      body.querySelector('#tmDlgDisbandBtn')?.addEventListener('click', () => {
        openConfirmDialog('解散小队', `确定要永久解散「${team.name}」吗？所有成员关系、队内课题与留言板都将清除且不可恢复。`, '确认解散', true, async () => {
          await apiJson('/api/teams/' + encodeURIComponent(team.id), 'DELETE');
          showToast(`已解散小队「${team.name}」`);
          state.myTeam = null;
          syncGlobalTeamSummary(null);
          dlg.close();
          await refreshAll();
        });
      });

      body.querySelector('#tmDlgCopyCode')?.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(team.inviteCode); showToast('邀请码已复制'); }
        catch { showToast('邀请码：' + team.inviteCode); }
      });

      body.querySelector('#tmDlgCopyLink')?.addEventListener('click', async () => {
        const link = `${location.origin}/?teamJoin=${encodeURIComponent(team.inviteCode)}`;
        try { await navigator.clipboard.writeText(link); showToast('小队邀请链接已复制'); }
        catch { showToast(link); }
      });

      body.querySelector('#tmDlgRegenCode')?.addEventListener('click', () => {
        openConfirmDialog('重置邀请码', '重置后旧邀请码将立即失效，确认生成新的 8 位邀请码？', '确认重置', false, async () => {
          const res = await apiJson('/api/teams/' + encodeURIComponent(team.id) + '/invite-code/regenerate', 'POST', {});
          team.inviteCode = res.inviteCode;
          showToast('已生成新邀请码：' + res.inviteCode);
          await refreshAll();
          renderDetail(team);
        });
      });

      body.querySelectorAll('[data-tm-course-edit]').forEach(btn => btn.onclick = () => {
        openCourseEditorDialog(team, updated => { if (updated) renderDetail(updated); });
      });

      body.querySelectorAll('[data-tm-course-clear]').forEach(btn => btn.onclick = () => {
        openConfirmDialog('清空队内课题', '清空后队内课题榜将暂时隐藏，可随时重新设定。确认清空？', '确认清空', true, async () => {
          const res = await apiJson('/api/teams/' + encodeURIComponent(team.id) + '/course', 'DELETE');
          showToast('已清空队内课题');
          if (res.team) { state.myTeam = res.team; syncGlobalTeamSummary(res.team); }
          await refreshAll();
          renderDetail(res.team);
        });
      });

      bindMemberManageButtons(body, updated => renderDetail(updated));
    };

    try {
      const res = await apiJson('/api/teams/' + encodeURIComponent(teamId));
      renderDetail(res.team);
    } catch (err) {
      body.innerHTML = `<div class="tm-empty">${hEsc(err.message || '加载失败')}</div>`;
    }
  }

  function bindMemberManageButtons(root, onUpdated) {
    root.querySelectorAll('[data-tm-kick]').forEach(btn => {
      btn.addEventListener('click', () => {
        const teamId = btn.dataset.tmKick;
        const uid = btn.dataset.tmUid;
        const uname = btn.dataset.tmUname || '该成员';
        openConfirmDialog('移除成员', `确定将「${uname}」移出小队吗？`, '确认移除', true, async () => {
          const res = await apiJson('/api/teams/' + encodeURIComponent(teamId) + '/members/' + encodeURIComponent(uid), 'DELETE');
          showToast(`已将「${uname}」移出小队`);
          if (res.team) { state.myTeam = res.team; syncGlobalTeamSummary(res.team); }
          await refreshAll();
          if (typeof onUpdated === 'function' && res.team) onUpdated(res.team);
        });
      });
    });

    root.querySelectorAll('[data-tm-transfer]').forEach(btn => {
      btn.addEventListener('click', () => {
        const teamId = btn.dataset.tmTransfer;
        const uid = btn.dataset.tmUid;
        const uname = btn.dataset.tmUname || '该成员';
        openConfirmDialog('转让队长', `确定将队长权限转让给「${uname}」吗？转让后你将变为普通成员。`, '确认转让', false, async () => {
          const res = await apiJson('/api/teams/' + encodeURIComponent(teamId) + '/transfer-leader', 'POST', { targetUserId: uid });
          showToast(`已将队长转让给「${uname}」`);
          if (res.team) { state.myTeam = res.team; syncGlobalTeamSummary(res.team); }
          await refreshAll();
          if (typeof onUpdated === 'function' && res.team) onUpdated(res.team);
        });
      });
    });
  }

  function renderMyTeamView() {
    const user = currentUser();
    if (!user) {
      return `<div class="tm-hero tm-guest-hero">
        <div class="tm-hero-top">
          <div class="tm-title-group">
            <div class="tm-title-row">
              <span class="tm-pill is-course">CHUNITHM TEAM</span>
              <h3 class="tm-name">加入或组建你的 CHUNITHM 小队</h3>
            </div>
            <p class="tm-bio">登录后可创建小队、邀请好友打卡冲榜、游玩队长自选的 3 曲队内原创课题，并在个人主页资料卡挂上官方 8 档 Team Emblem 徽章横幅。</p>
          </div>
          <div class="tm-actions">
            <button type="button" class="tm-btn is-primary" data-tm-login>立即登录 / 注册</button>
            <button type="button" class="tm-btn" data-tm-switch="leaderboard">查看 Team 排行</button>
          </div>
        </div>
      </div>
      ${renderEmblemLegendHtml()}`;
    }

    const team = state.myTeam;
    if (!team) {
      const pendingCode = String(window.__dcPendingTeamJoinCode || '');
      const pubPreview = state.directory.filter(t => t.isPublic).slice(0, 8);
      return `<div class="tm-hero tm-welcome-hero">
        <div class="tm-hero-top">
          <div class="tm-title-group">
            <div class="tm-title-row">
              <span class="tm-pill is-course">CHUNITHM TEAM</span>
              <h3 class="tm-name">你尚未加入任何小队</h3>
            </div>
            <p class="tm-bio">创建自己的小队并定制队内 3 曲课题，或输入 8 位邀请码 / 从公开招募列表中一键加入。每人最多同时属于 1 支小队。</p>
          </div>
          <div class="tm-actions">
            <button type="button" class="tm-btn is-primary" data-tm-create>＋ 创建小队</button>
            <button type="button" class="tm-btn" data-tm-switch="directory">浏览全部小队</button>
          </div>
        </div>
        <form class="tm-join-box" id="tmJoinCodeForm">
          <input type="text" id="tmJoinCodeInput" maxlength="16" value="${hEsc(pendingCode)}" placeholder="输入 8 位邀请码（例如 A7K9P2QX）" aria-label="小队邀请码">
          <button type="submit" class="tm-btn is-primary" id="tmJoinCodeBtn">凭邀请码加入</button>
        </form>
        <p class="tm-err" id="tmJoinCodeErr" hidden></p>
      </div>
      ${renderEmblemLegendHtml()}
      <div class="tm-section-head">
        <h4>公开招募中的小队</h4>
        <span class="tm-sub">${pubPreview.length} 支可一键加入</span>
      </div>
      ${pubPreview.length ? `<div class="tm-list">${pubPreview.map(t => {
        const emId = safeEmblemId(t.emblem);
        const avgRt = formatMetric(t.avgRating, 2);
        return `<div class="tm-dir-row is-emblem-${emId}">
          <div class="tm-lb-emblem is-emblem-${emId}" aria-hidden="true">${EMBLEM_SVG}</div>
          <div class="tm-dir-main">
            <div class="tm-lb-title">
              ${renderTagBadge(t)}
              <span class="tm-lb-name">${hEsc(t.name)}</span>
              ${t.hasCourse ? '<span class="tm-pill is-course">队内课题</span>' : ''}
              <span class="tm-pill">公开加入</span>
            </div>
            <div class="tm-lb-meta">
              <span>${t.bio ? hEsc(t.bio) : '欢迎同好加入交流与打榜'}</span>
              <span>成员 ${Number(t.memberCount || 0)}/${Number(t.maxMembers || 30)}</span>
              ${avgRt != null ? `<span>均 RT ${avgRt}</span>` : ''}
              <span>活跃度 ${Number(t.activityScore || 0)}</span>
            </div>
          </div>
          <div class="tm-actions">
            <button type="button" class="tm-btn is-sm" data-tm-open="${hEsc(t.id)}">详情</button>
            <button type="button" class="tm-btn is-sm is-primary" data-tm-join-id="${hEsc(t.id)}" ${t.memberCount >= t.maxMembers ? 'disabled' : ''}>${t.memberCount >= t.maxMembers ? '已满' : '加入'}</button>
          </div>
        </div>`;
      }).join('')}</div>` : '<div class="tm-empty">暂无公开小队，点击上方「创建小队」成为首位队长吧。</div>'}`;
    }

    const isLeader = team.viewerRole === 'leader';
    const em = team.emblem || { id: 'normal', label: '灰', en: 'NORMAL', progressPct: 0, remainingPoints: 50, nextLabel: '绿' };
    const emId = safeEmblemId(em);
    const avgRt = formatMetric(team.avgRating, 2);
    const topRt = formatMetric(team.topRating, 2);
    const maxCoh = Number(state.rules?.cohesion?.maxCohesionBonus || 180);
    const coh = Number(team.cohesionBonus || 0);
    const progText = em.nextLabel
      ? `距 ${em.nextLabel}徽章（${em.nextMinScore} pt）还差 ${em.remainingPoints} pt`
      : em.basis === 'rank'
      ? `已凭全站排名达成官方 ${em.label}徽章`
      : `已达点数满档 ${em.label}徽章`;

    const mySecTabs = [
      ['roster', `成员名册 (${Number(team.memberCount || 0)})`],
      ['course', team.course ? `队内课题 · ${team.course.songs.length}曲` : '队内课题'],
      ['board', `留言板 & 动态 (${(team.posts || []).length})`]
    ].map(([k, lbl]) => `<button type="button" class="tm-subsec-btn${state.mySection === k ? ' is-active' : ''}" data-tm-mysec="${k}" aria-pressed="${state.mySection === k}">${hEsc(lbl)}</button>`).join('');

    const sectionBody = state.mySection === 'course'
      ? renderCourseSectionHtml(team, { allowEdit: isLeader })
      : state.mySection === 'board'
      ? renderBoardAndLogsHtml(team)
      : `<div class="tm-section-head">
          <h4>小队成员（${Number(team.memberCount || 0)}/${Number(team.maxMembers || 30)}）</h4>
          <span class="tm-sub">按队长优先与近 14 日活跃贡献排序 · 凝聚力加成 +${coh}/${maxCoh}</span>
        </div>
        ${renderMembersHtml(team, { allowManage: isLeader })}`;

    return `<div class="tm-hero is-emblem-${emId}" style="--tm-accent:${safeColor(team.themeColor)}">
      <div class="tm-hero-top">
        <div class="tm-title-group">
          <div class="tm-title-row">
            ${renderTagBadge(team)}
            <h3 class="tm-name">${hEsc(team.name)}</h3>
            ${renderEmblemPill(team)}
            <span class="tm-pill">${team.isPublic ? '公开加入' : '仅邀请'}</span>
            <span class="tm-pill${isLeader ? ' is-leader' : ''}">${isLeader ? '我是队长' : '小队成员'}</span>
            ${team.rank ? `<span class="tm-pill is-rank">#${Number(team.rank)}${team.tied ? ' 并列' : ''}</span>` : ''}
          </div>
          <p class="tm-bio">${team.bio ? hEsc(team.bio) : '暂无小队简介。'}</p>
        </div>
        <div class="tm-actions">
          <button type="button" class="tm-btn ${state.checkedInToday ? 'is-ok' : 'is-primary'}" data-tm-checkin ${state.checkedInToday ? 'disabled' : ''}>${state.checkedInToday ? '今日已打卡 ✓' : '今日小队打卡'}</button>
          <button type="button" class="tm-btn" data-tm-switch="leaderboard">活跃排行</button>
          <button type="button" class="tm-btn" data-tm-open="${hEsc(team.id)}">详情弹窗</button>
          <button type="button" class="tm-btn is-danger" data-tm-leave>${isLeader && team.memberCount <= 1 ? '退出并解散' : '退出小队'}</button>
        </div>
      </div>

      ${team.notice ? `<div class="tm-notice-box" role="note">
        <span class="tm-notice-badge">队内公告</span>
        <p class="tm-notice-text">${hEsc(team.notice)}</p>
      </div>` : ''}

      <div class="tm-stats-grid">
        <div class="tm-stat-box is-emblem-box">
          <span>近 14 日活跃总分</span>
          <b>${Number(team.activityScore || 0).toLocaleString('en-US')} <small>pt</small></b>
          <div class="tm-prog-track"><i style="width:${Number(em.progressPct || 0)}%"></i></div>
          <small class="tm-stat-sub">${hEsc(progText)}</small>
        </div>
        <div class="tm-stat-box">
          <span>成员与活跃度</span>
          <b>${Number(team.memberCount || 0)} <small>/ ${Number(team.maxMembers || 30)}</small></b>
          <small class="tm-stat-sub">近 14 日活跃 ${Number(team.activeMemberCount || 0)} 人 · 凝聚力 +${coh}</small>
        </div>
        <div class="tm-stat-box">
          <span>队内平均 Rating</span>
          <b>${avgRt != null ? avgRt : '—'}</b>
          <small class="tm-stat-sub">${topRt != null ? `队内最高 RT ${topRt}` : '绑定数据源后自动统计'}</small>
        </div>
        <div class="tm-stat-box">
          <span>队内原创课题</span>
          <b>${team.course ? hEsc(team.course.title) : '未设定'}</b>
          <small class="tm-stat-sub">${team.course ? `${team.course.songs.length} 首连曲 · 点下方「队内课题」比拼` : (isLeader ? '队长可随时选曲创建' : '等待队长发布')}</small>
        </div>
      </div>

      ${isLeader ? `<div class="tm-invite-bar">
        <span class="tm-sub">邀请码：</span>
        <code class="tm-code">${hEsc(team.inviteCode || '')}</code>
        <button type="button" class="tm-btn is-sm" data-tm-copy-code="${hEsc(team.inviteCode || '')}">复制码</button>
        <button type="button" class="tm-btn is-sm" data-tm-copy-link="${hEsc(team.inviteCode || '')}">复制链接</button>
        <button type="button" class="tm-btn is-sm" data-tm-regen-code="${hEsc(team.id)}">重置邀请码</button>
        <button type="button" class="tm-btn is-sm" data-tm-edit>编辑资料</button>
        <button type="button" class="tm-btn is-sm is-danger" data-tm-disband>解散小队</button>
      </div>` : ''}
    </div>

    <div class="tm-subsec-nav" role="tablist" aria-label="我的小队功能分区">${mySecTabs}</div>
    <div class="tm-subsec-body">${sectionBody}</div>
    <p class="tm-rule-note">${hEsc(ruleNoticeText())}</p>`;
  }

  function renderLeaderboardSection({ showGoMyTeam = false } = {}) {
    const my = state.myRankedTeam || state.myTeam;
    const myBanner = my ? `<div class="tm-my-banner is-emblem-${safeEmblemId(my.emblem)}">
      <div class="tm-lb-title">
        <span class="tm-sub">我的小队</span>
        ${renderTagBadge(my)}
        <strong>${hEsc(my.name)}</strong>
        ${renderEmblemPill(my)}
        ${my.rank ? `<span class="tm-pill is-rank">#${Number(my.rank)}${my.tied ? ' 并列' : ''}</span>` : ''}
        <span class="tm-sub">活跃度 <b>${Number(my.activityScore || 0).toLocaleString('en-US')}</b></span>
      </div>
      ${showGoMyTeam ? '<button type="button" class="tm-btn is-sm is-primary" data-tm-go-hub>前往我的小队</button>' : ''}
    </div>` : (showGoMyTeam ? `<div class="tm-my-banner">
      <span class="tm-sub">尚未加入小队，组建或加入小队即可参与 Team 活跃度排行并获得官方 Team Emblem 徽章。</span>
      <button type="button" class="tm-btn is-sm is-primary" data-tm-go-hub>前往 Team 主页</button>
    </div>` : '');

    return `<div class="tm-shell">
      ${myBanner}
      ${renderEmblemLegendHtml()}
      <div class="tm-section-head">
        <h4>Team 活跃度排行榜（共 ${state.leaderboard.length} 支小队）</h4>
        <button type="button" class="tm-btn is-sm" data-tm-refresh>刷新榜单</button>
      </div>
      ${state.loading && !state.leaderboard.length ? '<div class="tm-empty">正在读取 Team 活跃度排行榜…</div>' : renderLeaderboardRowsHtml(state.leaderboard)}
      <p class="tm-rule-note">${hEsc(ruleNoticeText())}</p>
    </div>`;
  }

  function renderDirectoryView() {
    const q = state.dirQuery.trim().toLowerCase();
    const list = state.directory.filter(t => {
      if (state.dirPublicOnly && !t.isPublic) return false;
      if (!q) return true;
      return t.name.toLowerCase().includes(q) || t.tag.toLowerCase().includes(q) || (t.bio || '').toLowerCase().includes(q);
    });
    return `<div class="tm-dir-toolbar">
      <input type="search" id="tmDirSearch" value="${hEsc(state.dirQuery)}" placeholder="搜索小队名称、标签或简介…" aria-label="搜索小队">
      <label class="tm-checkbox-line"><input type="checkbox" id="tmDirPublicOnly" ${state.dirPublicOnly ? 'checked' : ''}><span>仅看公开加入</span></label>
      ${currentUser() && !state.myTeam ? '<button type="button" class="tm-btn is-primary" data-tm-create>＋ 创建小队</button>' : ''}
    </div>
    ${!list.length ? '<div class="tm-empty">没有找到符合条件的小队。</div>' : `<div class="tm-list">${list.map(t => {
      const emId = safeEmblemId(t.emblem);
      const canJoin = Boolean(currentUser()) && !state.myTeam && t.isPublic && t.memberCount < t.maxMembers;
      const avgRt = formatMetric(t.avgRating, 2);
      return `<div class="tm-dir-row is-emblem-${emId}${t.isMyTeam ? ' is-mine' : ''}">
        <div class="tm-lb-emblem is-emblem-${emId}" aria-hidden="true">${EMBLEM_SVG}</div>
        <div class="tm-dir-main">
          <div class="tm-lb-title">
            ${renderTagBadge(t)}
            <span class="tm-lb-name">${hEsc(t.name)}</span>
            ${renderEmblemPill(t)}
            ${t.isMyTeam ? '<span class="tm-pill is-leader">我的小队</span>' : ''}
            ${t.hasCourse ? '<span class="tm-pill is-course">队内课题</span>' : ''}
            <span class="tm-pill">${t.isPublic ? '公开加入' : '仅邀请'}</span>
            ${t.rank ? `<span class="tm-pill is-rank">#${Number(t.rank)}</span>` : ''}
          </div>
          <div class="tm-lb-meta">
            <span>队长：${hEsc(t.leader?.name || '队长')}</span>
            <span>成员 ${Number(t.memberCount || 0)}/${Number(t.maxMembers || 30)}</span>
            <span>近窗活跃 ${Number(t.activeMemberCount || 0)} 人</span>
            ${avgRt != null ? `<span>均 RT ${avgRt}</span>` : ''}
            <span>活跃度 ${Number(t.activityScore || 0)}</span>
          </div>
          ${t.bio ? `<p class="tm-bio">${hEsc(t.bio)}</p>` : ''}
        </div>
        <div class="tm-actions">
          <button type="button" class="tm-btn is-sm" data-tm-open="${hEsc(t.id)}">详情</button>
          ${canJoin ? `<button type="button" class="tm-btn is-sm is-primary" data-tm-join-id="${hEsc(t.id)}">直接加入</button>` : ''}
        </div>
      </div>`;
    }).join('')}</div>`}`;
  }

  function renderHub() {
    if (!state.hubHost) return;
    if (!devEnabled()) {
      state.hubHost.innerHTML = '';
      return;
    }
    const navItems = [
      ['my', '我的小队'],
      ['leaderboard', 'Team 排行'],
      ['directory', '发现小队']
    ].map(([k, lbl]) => `<button type="button" class="tm-subtab${state.hubTab === k ? ' is-active' : ''}" data-tm-tab="${k}" aria-pressed="${state.hubTab === k}">${lbl}</button>`).join('');

    const content = state.loading && !state.leaderboard.length && !state.myTeam && !state.directory.length
      ? '<div class="tm-empty">正在读取小队数据…</div>'
      : state.hubTab === 'leaderboard'
      ? renderLeaderboardSection({ showGoMyTeam: false })
      : state.hubTab === 'directory'
      ? renderDirectoryView()
      : renderMyTeamView();

    const pageHead = state.standalone
      ? `<div class="tm-page-head">
          <div>
            <small class="tm-eyebrow">CHUNITHM TEAM · 测试站预览</small>
            <h2>Team 小队中心</h2>
          </div>
          <div class="tm-subtabs" role="tablist" aria-label="小队视图">${navItems}</div>
        </div>`
      : `<div class="tm-bar">
          <div class="tm-subtabs" role="tablist" aria-label="小队视图">${navItems}</div>
          <button type="button" class="tm-btn is-sm" data-tm-refresh>刷新</button>
        </div>`;

    state.hubHost.innerHTML = `<div class="tm-shell${state.standalone ? ' is-standalone panel' : ''}">
      ${pageHead}
      ${state.error ? `<div class="tm-err">${hEsc(state.error)}</div>` : ''}
      ${content}
    </div>`;

    bindCommonEvents(state.hubHost);
  }

  function renderLeaderboardHost() {
    if (!state.lbHost) return;
    if (!devEnabled()) {
      state.lbHost.innerHTML = '';
      return;
    }
    state.lbHost.innerHTML = renderLeaderboardSection({ showGoMyTeam: true });
    bindCommonEvents(state.lbHost);
  }

  function bindCommonEvents(root) {
    if (!root) return;
    root.querySelectorAll('[data-tm-tab]').forEach(btn => btn.addEventListener('click', () => {
      state.hubTab = btn.dataset.tmTab;
      renderHub();
    }));
    root.querySelectorAll('[data-tm-switch]').forEach(btn => btn.addEventListener('click', () => {
      state.hubTab = btn.dataset.tmSwitch;
      renderHub();
    }));
    root.querySelectorAll('[data-tm-mysec]').forEach(btn => btn.addEventListener('click', () => {
      state.mySection = btn.dataset.tmMysec;
      renderHub();
    }));
    root.querySelectorAll('[data-tm-refresh]').forEach(btn => btn.addEventListener('click', () => refreshAll()));
    root.querySelectorAll('[data-tm-open]').forEach(btn => btn.addEventListener('click', () => openTeamDetailDialog(btn.dataset.tmOpen)));
    root.querySelectorAll('[data-tm-create]').forEach(btn => btn.addEventListener('click', () => openTeamFormDialog(null)));
    root.querySelectorAll('[data-tm-edit]').forEach(btn => btn.addEventListener('click', () => { if (state.myTeam) openTeamFormDialog(state.myTeam); }));
    root.querySelectorAll('[data-tm-login]').forEach(btn => btn.addEventListener('click', () => {
      const accBtn = document.getElementById('siteAccountBtn');
      if (accBtn) accBtn.click();
    }));
    root.querySelectorAll('[data-tm-go-hub]').forEach(btn => btn.addEventListener('click', () => {
      if (typeof window.openTeamPage === 'function') window.openTeamPage('my');
      else {
        if (typeof goto === 'function') goto('activity');
        if (typeof window.openActivityHub === 'function') window.openActivityHub('teams');
      }
    }));

    root.querySelectorAll('[data-tm-copy-code]').forEach(btn => btn.addEventListener('click', async () => {
      const code = btn.dataset.tmCopyCode;
      try { await navigator.clipboard.writeText(code); showToast('邀请码已复制：' + code); }
      catch { showToast('邀请码：' + code); }
    }));

    root.querySelectorAll('[data-tm-copy-link]').forEach(btn => btn.addEventListener('click', async () => {
      const code = btn.dataset.tmCopyLink;
      const link = `${location.origin}/?teamJoin=${encodeURIComponent(code)}`;
      try { await navigator.clipboard.writeText(link); showToast('小队邀请链接已复制，发给好友即可一键直达'); }
      catch { showToast(link); }
    }));

    root.querySelectorAll('[data-tm-regen-code]').forEach(btn => btn.addEventListener('click', () => {
      const id = btn.dataset.tmRegenCode;
      openConfirmDialog('重置邀请码', '重置后旧邀请码将立即失效，确认生成新邀请码？', '确认重置', false, async () => {
        const res = await apiJson('/api/teams/' + encodeURIComponent(id) + '/invite-code/regenerate', 'POST', {});
        showToast('已重置邀请码：' + res.inviteCode);
        await refreshAll();
      });
    }));

    root.querySelectorAll('[data-tm-checkin]').forEach(btn => btn.addEventListener('click', async () => {
      btn.disabled = true;
      try {
        const res = await apiJson('/api/teams/checkin', 'POST', {});
        state.checkedInToday = true;
        if (res.team) {
          state.myTeam = res.team;
          syncGlobalTeamSummary(res.team);
        }
        showToast(res.alreadyCheckedIn ? '今日已完成小队打卡' : '今日小队打卡成功！已计入小队活跃度');
        await refreshAll();
      } catch (err) {
        showToast(err.message || '打卡失败');
        btn.disabled = false;
      }
    }));

    root.querySelectorAll('[data-tm-leave]').forEach(btn => btn.addEventListener('click', () => {
      const team = state.myTeam;
      if (!team) return;
      const soloLeader = team.viewerRole === 'leader' && team.memberCount <= 1;
      if (team.viewerRole === 'leader' && team.memberCount > 1) {
        showToast('队长退出前请先在成员列表中将队长转让给其他成员，或直接解散小队');
        return;
      }
      openConfirmDialog(
        soloLeader ? '退出并解散小队' : '退出小队',
        soloLeader ? `小队「${team.name}」目前仅剩你一人，退出后将自动解散，确认继续？` : `确定要退出小队「${team.name}」吗？`,
        soloLeader ? '确认解散' : '确认退出',
        true,
        async () => {
          await apiJson('/api/teams/leave', 'POST', {});
          showToast(soloLeader ? `已退出并解散「${team.name}」` : `已退出小队「${team.name}」`);
          state.myTeam = null;
          state.checkedInToday = false;
          syncGlobalTeamSummary(null);
          await refreshAll();
        }
      );
    }));

    root.querySelectorAll('[data-tm-disband]').forEach(btn => btn.addEventListener('click', () => {
      const team = state.myTeam;
      if (!team) return;
      openConfirmDialog('解散小队', `确定永久解散「${team.name}」吗？所有成员关系、队内课题与留言板都将清除且不可恢复。`, '确认解散', true, async () => {
        await apiJson('/api/teams/' + encodeURIComponent(team.id), 'DELETE');
        showToast(`已解散小队「${team.name}」`);
        state.myTeam = null;
        state.checkedInToday = false;
        syncGlobalTeamSummary(null);
        await refreshAll();
      });
    }));

    root.querySelectorAll('[data-tm-join-id]').forEach(btn => btn.addEventListener('click', async () => {
      btn.disabled = true;
      try {
        const res = await apiJson('/api/teams/join', 'POST', { teamId: btn.dataset.tmJoinId });
        showToast(`已加入小队「${res.team?.name || ''}」`);
        state.myTeam = res.team || null;
        syncGlobalTeamSummary(state.myTeam);
        state.hubTab = 'my';
        await refreshAll();
      } catch (err) {
        showToast(err.message || '加入失败');
        btn.disabled = false;
      }
    }));

    root.querySelectorAll('[data-tm-course-edit]').forEach(btn => btn.addEventListener('click', () => {
      if (state.myTeam) openCourseEditorDialog(state.myTeam);
    }));

    root.querySelectorAll('[data-tm-course-clear]').forEach(btn => btn.addEventListener('click', () => {
      const team = state.myTeam;
      if (!team) return;
      openConfirmDialog('清空队内课题', '清空后队内课题榜将暂时隐藏，可随时重新设定。确认清空？', '确认清空', true, async () => {
        const res = await apiJson('/api/teams/' + encodeURIComponent(team.id) + '/course', 'DELETE');
        showToast('已清空队内课题');
        if (res.team) { state.myTeam = res.team; syncGlobalTeamSummary(res.team); }
        await refreshAll();
      });
    }));

    const postForm = root.querySelector('#tmPostForm');
    if (postForm && state.myTeam) {
      const ta = postForm.querySelector('#tmPostInput');
      ta?.addEventListener('input', () => { state.postDraft = ta.value; });
      postForm.addEventListener('submit', async e => {
        e.preventDefault();
        const content = String(ta?.value || '').trim();
        if (!content || state.posting) return;
        state.posting = true;
        renderHub();
        try {
          const res = await apiJson('/api/teams/' + encodeURIComponent(state.myTeam.id) + '/posts', 'POST', { content });
          state.postDraft = '';
          if (state.myTeam) state.myTeam.posts = res.posts || [];
          showToast('留言已发布');
        } catch (err) {
          showToast(err.message || '发送失败');
        } finally {
          state.posting = false;
          renderHub();
        }
      });
    }

    root.querySelectorAll('[data-tm-post-pin]').forEach(btn => btn.addEventListener('click', async () => {
      if (!state.myTeam) return;
      btn.disabled = true;
      try {
        const res = await apiJson('/api/teams/' + encodeURIComponent(state.myTeam.id) + '/posts/' + encodeURIComponent(btn.dataset.tmPostPin), 'PATCH', { isPinned: btn.dataset.tmPinVal === '1' });
        state.myTeam.posts = res.posts || [];
        showToast(btn.dataset.tmPinVal === '1' ? '已置顶留言' : '已取消置顶');
        renderHub();
      } catch (err) {
        showToast(err.message || '操作失败');
        btn.disabled = false;
      }
    }));

    root.querySelectorAll('[data-tm-post-del]').forEach(btn => btn.addEventListener('click', async () => {
      if (!state.myTeam) return;
      btn.disabled = true;
      try {
        const res = await apiJson('/api/teams/' + encodeURIComponent(state.myTeam.id) + '/posts/' + encodeURIComponent(btn.dataset.tmPostDel), 'DELETE');
        state.myTeam.posts = res.posts || [];
        showToast('留言已删除');
        renderHub();
      } catch (err) {
        showToast(err.message || '删除失败');
        btn.disabled = false;
      }
    }));

    const joinForm = root.querySelector('#tmJoinCodeForm');
    if (joinForm) {
      joinForm.addEventListener('submit', async e => {
        e.preventDefault();
        const inp = joinForm.querySelector('#tmJoinCodeInput');
        const btn = joinForm.querySelector('#tmJoinCodeBtn');
        const errEl = root.querySelector('#tmJoinCodeErr');
        const code = String(inp?.value || '').trim();
        if (!code) return;
        errEl.hidden = true;
        btn.disabled = true;
        try {
          const res = await apiJson('/api/teams/join', 'POST', { inviteCode: code });
          delete window.__dcPendingTeamJoinCode;
          showToast(`已通过邀请码加入「${res.team?.name || ''}」`);
          state.myTeam = res.team || null;
          syncGlobalTeamSummary(state.myTeam);
          await refreshAll();
        } catch (err) {
          errEl.textContent = err.message || '邀请码无效';
          errEl.hidden = false;
          btn.disabled = false;
        }
      });
    }

    const searchInp = root.querySelector('#tmDirSearch');
    if (searchInp) {
      searchInp.addEventListener('input', () => {
        state.dirQuery = searchInp.value;
        const pos = searchInp.selectionStart;
        renderHub();
        const nextInp = state.hubHost?.querySelector('#tmDirSearch');
        if (nextInp) { nextInp.focus(); nextInp.setSelectionRange(pos, pos); }
      });
    }
    const pubChk = root.querySelector('#tmDirPublicOnly');
    if (pubChk) {
      pubChk.addEventListener('change', () => {
        state.dirPublicOnly = pubChk.checked;
        renderHub();
      });
    }

    bindMemberManageButtons(root);
  }

  async function refreshAll() {
    if (!devEnabled()) return;
    const uid = currentUser()?.id || null;
    if (state.accountUid !== uid) {
      state.accountUid = uid;
      state.myTeam = null;
      state.myRankedTeam = null;
      state.checkedInToday = false;
    }
    state.loading = true;
    state.error = '';
    renderHub();
    renderLeaderboardHost();
    try {
      const reqs = [
        apiJson('/api/teams/leaderboard?limit=50'),
        apiJson('/api/teams?scope=all'),
        uid ? apiJson('/api/teams/me') : Promise.resolve(null)
      ];
      const [lbRes, dirRes, meRes] = await Promise.allSettled(reqs);
      if (lbRes.status === 'fulfilled' && lbRes.value) {
        state.leaderboard = lbRes.value.rows || [];
        state.myRankedTeam = lbRes.value.myTeam || null;
        if (lbRes.value.rules) state.rules = lbRes.value.rules;
      }
      if (dirRes.status === 'fulfilled' && dirRes.value) {
        state.directory = dirRes.value.teams || [];
        if (dirRes.value.rules) state.rules = dirRes.value.rules;
      }
      if (meRes.status === 'fulfilled' && meRes.value) {
        state.myTeam = meRes.value.team || null;
        state.checkedInToday = Boolean(meRes.value.checkedInToday);
        if (meRes.value.rules) state.rules = meRes.value.rules;
        syncGlobalTeamSummary(state.myTeam);
      } else if (!uid) {
        state.myTeam = null;
        state.checkedInToday = false;
        syncGlobalTeamSummary(null);
      }
      if (lbRes.status === 'rejected' && dirRes.status === 'rejected') {
        state.error = '小队数据读取失败，请稍后刷新重试';
      }
    } finally {
      state.loading = false;
      renderHub();
      renderLeaderboardHost();
    }
  }

  window.DeepChuniTeams = {
    mountHubView(container, opts = {}) {
      if (!devEnabled() || !container) return;
      state.hubHost = container;
      state.standalone = Boolean(opts.standalone || container.id === 'teamPage');
      if (opts.initialTab && ['my', 'leaderboard', 'directory'].includes(opts.initialTab)) {
        state.hubTab = opts.initialTab;
      }
      renderHub();
      return refreshAll();
    },
    mountLeaderboardView(container) {
      if (!devEnabled() || !container) return;
      state.lbHost = container;
      renderLeaderboardHost();
      return refreshAll();
    },
    openDetail: openTeamDetailDialog,
    refresh: refreshAll
  };
})();
