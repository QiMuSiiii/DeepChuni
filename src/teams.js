// DeepChuni Dev-Only Team & Team Activity Leaderboard UI (lazy chunk: teams)
// Supports both Activity Hub 「小队」 sub-tab and Leaderboard 「Team 排行」 tab.
(function () {
  'use strict';

  const THEME_PRESETS = [
    '#0ea5e9', '#6366f1', '#10b981', '#f59e0b',
    '#ec4899', '#ef4444', '#8b5cf6', '#14b8a6'
  ];

  const state = {
    hubHost: null,
    hubTab: 'my', // 'my' | 'leaderboard' | 'directory'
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
    accountUid: null
  };

  const hEsc = s => (typeof esc === 'function'
    ? esc(s)
    : String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));

  const safeColor = c => (/^#[0-9a-f]{6}$/i.test(String(c || '').trim()) ? String(c).trim().toLowerCase() : '#0ea5e9');
  const currentUser = () => (typeof siteUser !== 'undefined' && siteUser) ? siteUser : null;
  const devEnabled = () => typeof isDevSite === 'function' && isDevSite();
  const showToast = msg => { if (typeof toast === 'function') toast(msg); };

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

  function formatMetric(v, digits = 2) {
    if (v == null || !Number.isFinite(Number(v))) return null;
    return Number(v).toFixed(digits);
  }

  function renderTagBadge(team) {
    return `<span class="tm-tag" style="--tm-accent:${safeColor(team?.themeColor)}">${hEsc(team?.tag || 'TEAM')}</span>`;
  }

  function renderLeaderboardRowsHtml(rows) {
    if (!rows.length) {
      return '<div class="tm-empty">暂无小队上榜，快去创建或加入一个小队吧。</div>';
    }
    return `<div class="tm-list">${rows.map(t => {
      const rCls = t.rank === 1 ? 'r-1' : t.rank === 2 ? 'r-2' : t.rank === 3 ? 'r-3' : '';
      const modePill = t.isPublic ? '<span class="tm-pill">公开加入</span>' : '<span class="tm-pill">仅邀请</span>';
      return `<button type="button" class="tm-lb-row tm-row-click${t.isMyTeam ? ' is-mine' : ''}" data-tm-open="${hEsc(t.id)}">
        <div class="tm-rank ${rCls}">
          <span>#${Number(t.rank || 1)}</span>
          ${t.tied ? '<small>并列</small>' : ''}
        </div>
        <div class="tm-lb-main">
          <div class="tm-lb-title">
            ${renderTagBadge(t)}
            <span class="tm-lb-name" title="${hEsc(t.name)}">${hEsc(t.name)}</span>
            ${t.isMyTeam ? '<span class="tm-pill is-leader">我的小队</span>' : ''}
            ${modePill}
          </div>
          <div class="tm-lb-meta">
            <span>队长：${hEsc(t.leader?.name || '队长')}</span>
            <span>成员 ${Number(t.memberCount || 0)}/${Number(t.maxMembers || 30)}</span>
            <span>近窗活跃 ${Number(t.activeMemberCount || 0)} 人</span>
          </div>
        </div>
        <div class="tm-lb-score">
          <strong>${Number(t.activityScore || 0).toLocaleString('en-US')}</strong>
          <small>活跃度</small>
        </div>
      </button>`;
    }).join('')}</div>`;
  }

  function renderMembersHtml(team, { allowManage = false } = {}) {
    const members = Array.isArray(team?.members) ? team.members : [];
    if (!members.length) return '<div class="tm-empty">暂无成员信息。</div>';
    const isLeader = allowManage && team.viewerRole === 'leader';
    return `<div class="tm-members">${members.map(m => {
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
      const manageBtns = isLeader && m.role !== 'leader' && m.userId
        ? `<button type="button" class="tm-btn is-sm" data-tm-transfer="${hEsc(team.id)}" data-tm-uid="${hEsc(m.userId)}" data-tm-uname="${hEsc(m.displayName)}">转让</button>
           <button type="button" class="tm-btn is-sm is-danger" data-tm-kick="${hEsc(team.id)}" data-tm-uid="${hEsc(m.userId)}" data-tm-uname="${hEsc(m.displayName)}">移除</button>`
        : '';
      return `<div class="tm-member-row">
        <img class="tm-avatar" src="${hEsc(m.avatar || '/theme/avatar-blue-whale-reference?head=1')}" alt="" loading="lazy" decoding="async">
        <div class="tm-member-info">
          <div class="tm-member-name-row">
            <span class="tm-member-name">${hEsc(m.displayName || '玩家')}</span>
            <span class="tm-pill${m.role === 'leader' ? ' is-leader' : ''}">${m.role === 'leader' ? '队长' : '成员'}</span>
            ${m.isMe ? '<span class="tm-pill">我</span>' : ''}
            ${m.isActive ? '<span class="tm-pill is-active-dot">活跃</span>' : ''}
          </div>
          <div class="tm-member-sub"><span>${hEsc(statsParts.join(' · '))}</span></div>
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
        errEl.textContent = err?.message || '操作失败';
        errEl.hidden = false;
        btn.disabled = false;
      }
    };
  }

  function openTeamFormDialog(existingTeam = null, onSaved = null) {
    if (!currentUser()) {
      showToast('请先登录本站账号，再创建或管理小队');
      return;
    }
    if (typeof insightDialog !== 'function') return;
    const isEdit = Boolean(existingTeam);
    const dlg = insightDialog('teamFormDialog', isEdit ? '编辑小队信息' : '创建新小队');
    const body = dlg.querySelector('.insight-body');
    let chosenColor = safeColor(existingTeam?.themeColor || THEME_PRESETS[0]);

    body.innerHTML = `<form class="tm-form" id="tmTeamForm">
      <label class="tm-field">
        <span>小队名称（2–24 字符）</span>
        <input class="tm-input" id="tmFormName" maxlength="24" required value="${hEsc(existingTeam?.name || '')}" placeholder="例如：星光夜游小队">
      </label>
      <label class="tm-field">
        <span>短标签 / 徽章（2–6 字符，无空格）</span>
        <input class="tm-input" id="tmFormTag" maxlength="6" required value="${hEsc(existingTeam?.tag || '')}" placeholder="例如：STAR">
      </label>
      <label class="tm-field">
        <span>小队简介 / 口号（可选，最多 160 字）</span>
        <textarea class="tm-textarea" id="tmFormBio" maxlength="160" placeholder="写一句小队口号或招募说明">${hEsc(existingTeam?.bio || '')}</textarea>
      </label>
      <div class="tm-field">
        <span>主题色</span>
        <div class="tm-swatches" id="tmFormSwatches">
          ${THEME_PRESETS.map(c => `<button type="button" class="tm-swatch${c === chosenColor ? ' is-selected' : ''}" data-tm-color="${c}" style="background:${c}" aria-label="选择主题色 ${c}"></button>`).join('')}
          <input class="tm-input" id="tmFormColorHex" value="${hEsc(chosenColor)}" maxlength="7" style="width:96px;font-family:var(--mono-font,monospace)" aria-label="自定义十六进制主题色">
        </div>
      </div>
      <label class="tm-check-row">
        <input type="checkbox" id="tmFormPublic" ${existingTeam ? (existingTeam.isPublic ? 'checked' : '') : 'checked'}>
        <span>允许公开加入（关闭后仅凭邀请码可加入小队）</span>
      </label>
      <div class="tm-hero-title-row" id="tmFormPreview">
        <span class="tm-stat-label">预览：</span>
        <span class="tm-tag" id="tmPrevTag" style="--tm-accent:${chosenColor}">${hEsc(existingTeam?.tag || 'TAG')}</span>
        <strong id="tmPrevName">${hEsc(existingTeam?.name || '小队名称')}</strong>
      </div>
      <p class="tm-err" id="tmFormErr" hidden></p>
      <div class="tm-actions">
        <button type="button" class="tm-btn" id="tmFormCancel">取消</button>
        <button type="submit" class="tm-btn is-primary" id="tmFormSubmit">${isEdit ? '保存修改' : '创建小队'}</button>
      </div>
    </form>`;

    const nameEl = body.querySelector('#tmFormName');
    const tagEl = body.querySelector('#tmFormTag');
    const hexEl = body.querySelector('#tmFormColorHex');
    const prevTag = body.querySelector('#tmPrevTag');
    const prevName = body.querySelector('#tmPrevName');
    const errEl = body.querySelector('#tmFormErr');

    const updatePreview = () => {
      prevTag.textContent = tagEl.value.trim() || 'TAG';
      prevName.textContent = nameEl.value.trim() || '小队名称';
      const col = safeColor(chosenColor);
      prevTag.style.setProperty('--tm-accent', col);
      body.querySelectorAll('[data-tm-color]').forEach(btn => {
        btn.classList.toggle('is-selected', btn.dataset.tmColor === col);
      });
    };

    nameEl.addEventListener('input', updatePreview);
    tagEl.addEventListener('input', updatePreview);
    hexEl.addEventListener('input', () => {
      if (/^#[0-9a-f]{6}$/i.test(hexEl.value.trim())) {
        chosenColor = hexEl.value.trim().toLowerCase();
        updatePreview();
      }
    });
    body.querySelectorAll('[data-tm-color]').forEach(btn => {
      btn.addEventListener('click', () => {
        chosenColor = btn.dataset.tmColor;
        hexEl.value = chosenColor;
        updatePreview();
      });
    });
    body.querySelector('#tmFormCancel').onclick = () => dlg.close();

    body.querySelector('#tmTeamForm').addEventListener('submit', async e => {
      e.preventDefault();
      const submitBtn = body.querySelector('#tmFormSubmit');
      submitBtn.disabled = true;
      errEl.hidden = true;
      try {
        const payload = {
          name: nameEl.value.trim(),
          tag: tagEl.value.trim(),
          bio: body.querySelector('#tmFormBio').value.trim(),
          themeColor: hexEl.value.trim(),
          isPublic: body.querySelector('#tmFormPublic').checked
        };
        const res = isEdit
          ? await apiJson('/api/teams/' + encodeURIComponent(existingTeam.id), 'PATCH', payload)
          : await apiJson('/api/teams', 'POST', payload);
        dlg.close();
        showToast(isEdit ? '小队信息已更新' : '小队创建成功');
        await refreshAll();
        if (typeof onSaved === 'function') onSaved(res.team);
      } catch (err) {
        errEl.textContent = err?.message || '提交失败';
        errEl.hidden = false;
        submitBtn.disabled = false;
      }
    });
  }

  async function openTeamDetailDialog(teamId) {
    if (!devEnabled() || typeof insightDialog !== 'function') return;
    const dlg = insightDialog('teamDetailDialog', '小队详情');
    const body = dlg.querySelector('.insight-body');
    body.innerHTML = '<div class="tm-empty">正在读取小队详情…</div>';

    const paintDetail = team => {
      const heading = dlg.querySelector('h2');
      if (heading) heading.textContent = `[${team.tag}] ${team.name}`;
      const bk = team.activityBreakdown || {};
      const canJoinDirectly = Boolean(currentUser() && !state.myTeam && team.isPublic && team.memberCount < team.maxMembers);
      const isLeader = team.viewerRole === 'leader';

      body.innerHTML = `<div class="tm-shell">
        <section class="tm-panel tm-hero" style="--tm-accent:${safeColor(team.themeColor)}">
          <div class="tm-hero-head">
            <div>
              <div class="tm-hero-title-row">
                ${renderTagBadge(team)}
                <h3 class="tm-hero-name">${hEsc(team.name)}</h3>
                <span class="tm-pill">${team.isPublic ? '公开加入' : '仅邀请'}</span>
                ${team.rank ? `<span class="tm-pill is-leader">排行 #${Number(team.rank)}${team.tied ? '（并列）' : ''}</span>` : ''}
              </div>
              ${team.bio ? `<p class="tm-bio">${hEsc(team.bio)}</p>` : ''}
            </div>
            <div class="tm-actions">
              ${canJoinDirectly ? `<button type="button" class="tm-btn is-primary" id="tmDlgJoinBtn">加入小队</button>` : ''}
              ${isLeader ? `<button type="button" class="tm-btn" id="tmDlgEditBtn">编辑小队</button>` : ''}
              ${isLeader ? `<button type="button" class="tm-btn is-danger" id="tmDlgDisbandBtn">解散小队</button>` : ''}
            </div>
          </div>
          <div class="tm-stats-strip">
            <div class="tm-stat"><span class="tm-stat-label">小队活跃度</span><span class="tm-stat-val">${Number(team.activityScore || 0).toLocaleString('en-US')}</span></div>
            <div class="tm-stat"><span class="tm-stat-label">成员数</span><span class="tm-stat-val">${Number(team.memberCount || 0)}/${Number(team.maxMembers || 30)}</span></div>
            <div class="tm-stat"><span class="tm-stat-label">近窗活跃成员</span><span class="tm-stat-val">${Number(team.activeMemberCount || 0)}</span></div>
            <div class="tm-stat"><span class="tm-stat-label">成绩同步 / 课题 / 打卡</span><span class="tm-stat-val">${Number(bk.totalSyncs || 0)} / ${Number(bk.totalChallengeTiers || 0)} / ${Number(bk.totalCheckins || 0)}</span></div>
          </div>
          ${isLeader && team.inviteCode ? `<div class="tm-invite-bar">
            <div class="tm-actions"><span class="tm-stat-label">邀请码</span><code class="tm-code">${hEsc(team.inviteCode)}</code></div>
            <div class="tm-actions">
              <button type="button" class="tm-btn is-sm" id="tmDlgCopyCode">复制邀请码</button>
              <button type="button" class="tm-btn is-sm" id="tmDlgRegenCode">重新生成</button>
            </div>
          </div>` : ''}
        </section>
        <section class="tm-panel">
          <div class="tm-toolbar">
            <strong>成员名单（${Number(team.memberCount || 0)} 人）</strong>
            <span class="tm-rule-note">按角色与活跃贡献排序 · 遵守成员隐私设置</span>
          </div>
          ${renderMembersHtml(team, { allowManage: true })}
        </section>
        <p class="tm-rule-note">${hEsc(ruleNoticeText())}</p>
      </div>`;

      const reloadThis = async () => {
        const fresh = await apiJson('/api/teams/' + encodeURIComponent(team.id));
        if (fresh?.team) paintDetail(fresh.team);
      };

      body.querySelector('#tmDlgJoinBtn')?.addEventListener('click', async e => {
        e.currentTarget.disabled = true;
        try {
          await apiJson('/api/teams/join', 'POST', { teamId: team.id });
          showToast('已加入小队');
          await refreshAll();
          await reloadThis();
        } catch (err) {
          showToast(err?.message || '加入失败');
          e.currentTarget.disabled = false;
        }
      });

      body.querySelector('#tmDlgEditBtn')?.addEventListener('click', () => {
        openTeamFormDialog(team, () => reloadThis());
      });

      body.querySelector('#tmDlgCopyCode')?.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(team.inviteCode);
          showToast('邀请码已复制');
        } catch {
          showToast('邀请码：' + team.inviteCode);
        }
      });

      body.querySelector('#tmDlgRegenCode')?.addEventListener('click', () => {
        openConfirmDialog('重新生成邀请码', '重新生成后，旧邀请码将立即失效，确定继续吗？', '确认重生成', false, async () => {
          await apiJson(`/api/teams/${encodeURIComponent(team.id)}/invite-code/regenerate`, 'POST', {});
          showToast('已生成新的邀请码');
          await refreshAll();
          await reloadThis();
        });
      });

      body.querySelector('#tmDlgDisbandBtn')?.addEventListener('click', () => {
        openConfirmDialog('解散小队', `确定解散「${team.name}」吗？解散后全部成员将移出小队且无法恢复。`, '确认解散', true, async () => {
          await apiJson('/api/teams/' + encodeURIComponent(team.id), 'DELETE');
          showToast('小队已解散');
          dlg.close();
          await refreshAll();
        });
      });

      bindMemberManageButtons(body, reloadThis);
    };

    try {
      const res = await apiJson('/api/teams/' + encodeURIComponent(teamId));
      if (res.rules) state.rules = res.rules;
      paintDetail(res.team);
    } catch (err) {
      body.innerHTML = `<div class="tm-empty">${hEsc(err?.message || '读取小队详情失败')}</div>`;
    }
  }

  function bindMemberManageButtons(root, onDone) {
    root.querySelectorAll('[data-tm-kick]').forEach(btn => {
      btn.addEventListener('click', () => {
        const teamId = btn.dataset.tmKick;
        const uid = btn.dataset.tmUid;
        const uname = btn.dataset.tmUname || '该成员';
        openConfirmDialog('移除成员', `确定将「${uname}」移出小队吗？`, '确认移除', true, async () => {
          await apiJson(`/api/teams/${encodeURIComponent(teamId)}/members/${encodeURIComponent(uid)}`, 'DELETE');
          showToast(`已移除成员 ${uname}`);
          await refreshAll();
          if (typeof onDone === 'function') await onDone();
        });
      });
    });

    root.querySelectorAll('[data-tm-transfer]').forEach(btn => {
      btn.addEventListener('click', () => {
        const teamId = btn.dataset.tmTransfer;
        const uid = btn.dataset.tmUid;
        const uname = btn.dataset.tmUname || '该成员';
        openConfirmDialog('转让队长', `确定将队长身份转让给「${uname}」吗？转让后你将变为普通成员。`, '确认转让', false, async () => {
          await apiJson(`/api/teams/${encodeURIComponent(teamId)}/transfer-leader`, 'POST', { targetUserId: uid });
          showToast(`已将队长转让给 ${uname}`);
          await refreshAll();
          if (typeof onDone === 'function') await onDone();
        });
      });
    });
  }

  function renderMyTeamSection() {
    const u = currentUser();
    if (!u) {
      return `<section class="tm-panel">
        <div class="tm-empty">
          <p>请先登录本站账号，即可创建小队、凭邀请码加入或参与 Team 活跃度排行。</p>
          <button type="button" class="tm-btn is-primary" data-tm-login>登录 / 注册</button>
        </div>
      </section>`;
    }

    if (!state.myTeam) {
      const openTeams = state.directory.filter(t => t.isPublic && t.memberCount < t.maxMembers).slice(0, 8);
      return `<section class="tm-panel">
        <div class="tm-toolbar">
          <div>
            <strong>创建或加入小队</strong>
            <p class="tm-rule-note">每个账号最多加入 1 个小队，退出后可重新加入其他小队。</p>
          </div>
          <button type="button" class="tm-btn is-primary" data-tm-create>创建小队</button>
        </div>
        <form class="tm-join-row" id="tmJoinCodeForm">
          <input class="tm-input tm-join-input" id="tmJoinCodeInput" maxlength="16" placeholder="输入小队邀请码">
          <button type="submit" class="tm-btn">邀请码加入</button>
        </form>
      </section>
      <section class="tm-panel">
        <div class="tm-toolbar">
          <strong>开放加入的小队</strong>
          <button type="button" class="tm-btn is-sm" data-tm-hub-tab="directory">浏览全部目录</button>
        </div>
        ${openTeams.length ? `<div class="tm-list">${openTeams.map(t => `<div class="tm-dir-row">
          <div class="tm-dir-main">
            <div class="tm-lb-title">${renderTagBadge(t)}<span class="tm-lb-name">${hEsc(t.name)}</span></div>
            <div class="tm-lb-meta"><span>队长：${hEsc(t.leader?.name || '队长')}</span><span>成员 ${Number(t.memberCount)}/${Number(t.maxMembers)}</span><span>活跃度 ${Number(t.activityScore || 0)}</span></div>
          </div>
          <div class="tm-dir-actions">
            <button type="button" class="tm-btn is-sm" data-tm-open="${hEsc(t.id)}">详情</button>
            <button type="button" class="tm-btn is-sm is-primary" data-tm-join-public="${hEsc(t.id)}">加入</button>
          </div>
        </div>`).join('')}</div>` : '<div class="tm-empty">当前暂无公开招募的小队，你可以立即创建一个新小队。</div>'}
      </section>`;
    }

    const team = state.myTeam;
    const isLeader = team.viewerRole === 'leader';
    return `<section class="tm-panel tm-hero" style="--tm-accent:${safeColor(team.themeColor)}">
      <div class="tm-hero-head">
        <div>
          <div class="tm-hero-title-row">
            ${renderTagBadge(team)}
            <h3 class="tm-hero-name">${hEsc(team.name)}</h3>
            <span class="tm-pill">${team.isPublic ? '公开加入' : '仅邀请'}</span>
            <span class="tm-pill is-leader">${isLeader ? '我是队长' : '小队成员'}</span>
            ${team.rank ? `<span class="tm-pill">活跃排行 #${Number(team.rank)}${team.tied ? '（并列）' : ''}</span>` : ''}
          </div>
          ${team.bio ? `<p class="tm-bio">${hEsc(team.bio)}</p>` : ''}
        </div>
        <div class="tm-actions">
          <button type="button" class="tm-btn is-primary" data-tm-checkin ${state.checkedInToday ? 'disabled' : ''}>${state.checkedInToday ? '今日已打卡' : '今日小队打卡'}</button>
          <button type="button" class="tm-btn" data-tm-hub-tab="leaderboard">活跃排行</button>
          <button type="button" class="tm-btn" data-tm-open="${hEsc(team.id)}">详情弹窗</button>
          <button type="button" class="tm-btn is-danger" data-tm-leave>${isLeader && team.memberCount <= 1 ? '退出并解散' : '退出小队'}</button>
        </div>
      </div>
      <div class="tm-stats-strip">
        <div class="tm-stat"><span class="tm-stat-label">小队活跃度</span><span class="tm-stat-val">${Number(team.activityScore || 0).toLocaleString('en-US')}</span></div>
        <div class="tm-stat"><span class="tm-stat-label">成员数</span><span class="tm-stat-val">${Number(team.memberCount || 0)}/${Number(team.maxMembers || 30)}</span></div>
        <div class="tm-stat"><span class="tm-stat-label">近窗活跃成员</span><span class="tm-stat-val">${Number(team.activeMemberCount || 0)}</span></div>
      </div>
      ${isLeader ? `<div class="tm-invite-bar">
        <div class="tm-actions"><span class="tm-stat-label">队长邀请码</span><code class="tm-code">${hEsc(team.inviteCode || '')}</code></div>
        <div class="tm-actions">
          <button type="button" class="tm-btn is-sm" data-tm-copy-code="${hEsc(team.inviteCode || '')}">复制</button>
          <button type="button" class="tm-btn is-sm" data-tm-regen-code="${hEsc(team.id)}">重生成</button>
          <button type="button" class="tm-btn is-sm" data-tm-edit>编辑小队</button>
          <button type="button" class="tm-btn is-sm is-danger" data-tm-disband>解散小队</button>
        </div>
      </div>` : ''}
    </section>
    <section class="tm-panel">
      <div class="tm-toolbar">
        <strong>成员名单（${Number(team.memberCount || 0)} 人）</strong>
        <span class="tm-rule-note">公开展示遵循成员个人隐私设置</span>
      </div>
      ${renderMembersHtml(team, { allowManage: true })}
      <p class="tm-rule-note">${hEsc(ruleNoticeText())}</p>
    </section>`;
  }

  function renderLeaderboardSection({ showGoMyTeam = false } = {}) {
    const my = state.myRankedTeam;
    const banner = my
      ? `<div class="tm-my-banner">
          <div class="tm-my-banner-left">
            <strong>我的小队：</strong>
            ${renderTagBadge(my)}
            <span>${hEsc(my.name)}</span>
            <span class="tm-pill is-leader">#${Number(my.rank)}${my.tied ? ' 并列' : ''}</span>
            <span>活跃度 <b>${Number(my.activityScore || 0).toLocaleString('en-US')}</b></span>
          </div>
          <div class="tm-actions">
            <button type="button" class="tm-btn is-sm" data-tm-open="${hEsc(my.id)}">查看详情</button>
            ${showGoMyTeam ? '<button type="button" class="tm-btn is-sm is-primary" data-tm-go-hub>管理小队</button>' : ''}
          </div>
        </div>`
      : (showGoMyTeam ? `<div class="tm-my-banner">
          <div class="tm-my-banner-left"><span>${currentUser() ? '你尚未加入小队，可在活动中心创建或加入小队。' : '登录后即可创建或加入小队并参与 Team 活跃度排行。'}</span></div>
          <div class="tm-actions">
            ${currentUser()
              ? '<button type="button" class="tm-btn is-sm is-primary" data-tm-go-hub>创建 / 加入小队</button>'
              : '<button type="button" class="tm-btn is-sm is-primary" data-tm-login>登录 / 注册</button>'}
          </div>
        </div>` : '');

    return `<div class="tm-shell">
      ${banner}
      <div class="tm-toolbar">
        <span class="tm-rule-note">共 <b>${Number(state.leaderboard.length || 0)}</b> 支小队参与活跃度排行 · 点击小队查看成员与详情</span>
        <button type="button" class="tm-btn is-sm" data-tm-refresh>刷新排行</button>
      </div>
      ${renderLeaderboardRowsHtml(state.leaderboard)}
      <p class="tm-rule-note">${hEsc(ruleNoticeText())}</p>
    </div>`;
  }

  function renderDirectorySection() {
    const q = state.dirQuery.trim().toLowerCase();
    const list = state.directory.filter(t => {
      if (state.dirPublicOnly && !t.isPublic) return false;
      if (!q) return true;
      return t.name.toLowerCase().includes(q) || t.tag.toLowerCase().includes(q) || (t.bio || '').toLowerCase().includes(q);
    });
    const canJoin = Boolean(currentUser() && !state.myTeam);

    return `<section class="tm-panel">
      <div class="tm-toolbar">
        <div class="tm-join-row" style="flex:1 1 220px">
          <input class="tm-input" id="tmDirSearch" value="${hEsc(state.dirQuery)}" placeholder="搜索小队名称、标签或简介…" style="max-width:280px">
          <label class="tm-check-row"><input type="checkbox" id="tmDirPublicOnly" ${state.dirPublicOnly ? 'checked' : ''}><span>仅看公开加入</span></label>
        </div>
        ${canJoin ? '<button type="button" class="tm-btn is-primary" data-tm-create>创建小队</button>' : ''}
      </div>
      ${list.length ? `<div class="tm-list">${list.map(t => `<div class="tm-dir-row">
        <div class="tm-dir-main">
          <div class="tm-lb-title">
            ${renderTagBadge(t)}
            <span class="tm-lb-name">${hEsc(t.name)}</span>
            <span class="tm-pill">${t.isPublic ? '公开加入' : '仅邀请'}</span>
            ${t.isMyTeam ? '<span class="tm-pill is-leader">我的小队</span>' : ''}
          </div>
          <div class="tm-lb-meta">
            <span>队长：${hEsc(t.leader?.name || '队长')}</span>
            <span>成员 ${Number(t.memberCount)}/${Number(t.maxMembers)}</span>
            <span>活跃度 ${Number(t.activityScore || 0)}</span>
          </div>
        </div>
        <div class="tm-dir-actions">
          <button type="button" class="tm-btn is-sm" data-tm-open="${hEsc(t.id)}">详情</button>
          ${canJoin && t.isPublic && t.memberCount < t.maxMembers ? `<button type="button" class="tm-btn is-sm is-primary" data-tm-join-public="${hEsc(t.id)}">直接加入</button>` : ''}
        </div>
      </div>`).join('')}</div>` : '<div class="tm-empty">没有符合条件的小队。</div>'}
    </section>`;
  }

  function bindCommonEvents(root) {
    if (!root) return;
    root.querySelectorAll('[data-tm-open]').forEach(el => {
      el.addEventListener('click', () => openTeamDetailDialog(el.dataset.tmOpen));
    });
    root.querySelectorAll('[data-tm-login]').forEach(el => {
      el.addEventListener('click', () => document.querySelector('#siteAccountBtn')?.click());
    });
    root.querySelectorAll('[data-tm-create]').forEach(el => {
      el.addEventListener('click', () => openTeamFormDialog(null));
    });
    root.querySelectorAll('[data-tm-refresh]').forEach(el => {
      el.addEventListener('click', () => refreshAll());
    });
    root.querySelectorAll('[data-tm-go-hub]').forEach(el => {
      el.addEventListener('click', () => {
        if (typeof goto === 'function') goto('activity');
        if (typeof window.openActivityHub === 'function') window.openActivityHub('teams');
      });
    });
    root.querySelectorAll('[data-tm-join-public]').forEach(btn => {
      btn.addEventListener('click', async () => {
        btn.disabled = true;
        try {
          await apiJson('/api/teams/join', 'POST', { teamId: btn.dataset.tmJoinPublic });
          showToast('已加入小队');
          state.hubTab = 'my';
          await refreshAll();
        } catch (err) {
          showToast(err?.message || '加入失败');
          btn.disabled = false;
        }
      });
    });
  }

  function renderHub() {
    if (!state.hubHost || !state.hubHost.isConnected) return;
    const tabs = [['my', '我的小队'], ['leaderboard', 'Team 排行'], ['directory', '小队目录']]
      .map(([k, lbl]) => `<button type="button" class="tm-seg-btn${state.hubTab === k ? ' is-active' : ''}" data-tm-hub-tab="${k}" aria-pressed="${state.hubTab === k}">${lbl}</button>`)
      .join('');

    const content = state.loading && !state.leaderboard.length && !state.myTeam
      ? '<div class="tm-empty">正在读取小队数据…</div>'
      : state.error
        ? `<div class="tm-empty"><p class="tm-err">${hEsc(state.error)}</p><button type="button" class="tm-btn is-sm" data-tm-refresh>重试</button></div>`
        : state.hubTab === 'leaderboard'
          ? renderLeaderboardSection({ showGoMyTeam: false })
          : state.hubTab === 'directory'
            ? renderDirectorySection()
            : renderMyTeamSection();

    state.hubHost.innerHTML = `<div class="tm-shell">
      <div class="tm-toolbar">
        <div class="tm-seg" role="tablist" aria-label="小队子视图">${tabs}</div>
        ${currentUser() && !state.myTeam && state.hubTab !== 'my' ? '<button type="button" class="tm-btn is-sm is-primary" data-tm-create>创建小队</button>' : ''}
      </div>
      ${content}
    </div>`;

    state.hubHost.querySelectorAll('[data-tm-hub-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.hubTab = btn.dataset.tmHubTab;
        renderHub();
      });
    });

    const joinForm = state.hubHost.querySelector('#tmJoinCodeForm');
    if (joinForm) {
      joinForm.addEventListener('submit', async e => {
        e.preventDefault();
        const code = state.hubHost.querySelector('#tmJoinCodeInput')?.value?.trim();
        if (!code) { showToast('请输入邀请码'); return; }
        const btn = joinForm.querySelector('button[type="submit"]');
        btn.disabled = true;
        try {
          await apiJson('/api/teams/join', 'POST', { inviteCode: code });
          showToast('已通过邀请码加入小队');
          await refreshAll();
        } catch (err) {
          showToast(err?.message || '加入失败');
          btn.disabled = false;
        }
      });
    }

    state.hubHost.querySelector('[data-tm-checkin]')?.addEventListener('click', async e => {
      const btn = e.currentTarget;
      btn.disabled = true;
      try {
        const res = await apiJson('/api/teams/checkin', 'POST', {});
        showToast(res.alreadyCheckedIn ? '今日已完成小队打卡' : '今日小队打卡成功');
        await refreshAll();
      } catch (err) {
        showToast(err?.message || '打卡失败');
        btn.disabled = false;
      }
    });

    state.hubHost.querySelector('[data-tm-edit]')?.addEventListener('click', () => {
      if (state.myTeam) openTeamFormDialog(state.myTeam);
    });

    state.hubHost.querySelector('[data-tm-copy-code]')?.addEventListener('click', async e => {
      const code = e.currentTarget.dataset.tmCopyCode;
      try {
        await navigator.clipboard.writeText(code);
        showToast('邀请码已复制');
      } catch {
        showToast('邀请码：' + code);
      }
    });

    state.hubHost.querySelector('[data-tm-regen-code]')?.addEventListener('click', e => {
      const teamId = e.currentTarget.dataset.tmRegenCode;
      openConfirmDialog('重新生成邀请码', '重新生成后，旧邀请码将立即失效，确定继续吗？', '确认重生成', false, async () => {
        await apiJson(`/api/teams/${encodeURIComponent(teamId)}/invite-code/regenerate`, 'POST', {});
        showToast('邀请码已更新');
        await refreshAll();
      });
    });

    state.hubHost.querySelector('[data-tm-leave]')?.addEventListener('click', () => {
      if (!state.myTeam) return;
      const isLeader = state.myTeam.viewerRole === 'leader';
      const msg = isLeader && state.myTeam.memberCount > 1
        ? '你当前是队长且队内仍有其他成员，退出前需先将队长转让给其他成员或解散小队。'
        : isLeader
          ? `小队仅剩你一人，退出后将自动解散「${state.myTeam.name}」，确定继续吗？`
          : `确定退出小队「${state.myTeam.name}」吗？`;
      openConfirmDialog('退出小队', msg, '确认退出', true, async () => {
        const res = await apiJson('/api/teams/leave', 'POST', {});
        showToast(res.disbanded ? '已退出并解散小队' : '已退出小队');
        await refreshAll();
      });
    });

    state.hubHost.querySelector('[data-tm-disband]')?.addEventListener('click', () => {
      if (!state.myTeam) return;
      openConfirmDialog('解散小队', `确定解散「${state.myTeam.name}」吗？解散后全部成员将移出小队且无法恢复。`, '确认解散', true, async () => {
        await apiJson('/api/teams/' + encodeURIComponent(state.myTeam.id), 'DELETE');
        showToast('小队已解散');
        await refreshAll();
      });
    });

    const dirSearch = state.hubHost.querySelector('#tmDirSearch');
    if (dirSearch) {
      dirSearch.addEventListener('input', () => {
        state.dirQuery = dirSearch.value;
        const caret = dirSearch.selectionStart;
        renderHub();
        const nextInp = state.hubHost?.querySelector('#tmDirSearch');
        if (nextInp) {
          nextInp.focus({ preventScroll: true });
          if (caret != null) nextInp.setSelectionRange(caret, caret);
        }
      });
    }
    const dirPub = state.hubHost.querySelector('#tmDirPublicOnly');
    if (dirPub) {
      dirPub.addEventListener('change', () => {
        state.dirPublicOnly = dirPub.checked;
        renderHub();
      });
    }

    bindMemberManageButtons(state.hubHost);
    bindCommonEvents(state.hubHost);
  }

  function renderLeaderboardHost() {
    if (!state.lbHost || !state.lbHost.isConnected) return;
    if (state.loading && !state.leaderboard.length) {
      state.lbHost.innerHTML = '<div class="tm-empty">正在读取 Team 活跃度排行榜…</div>';
      return;
    }
    if (state.error) {
      state.lbHost.innerHTML = `<div class="tm-empty"><p class="tm-err">${hEsc(state.error)}</p><button type="button" class="tm-btn is-sm" data-tm-refresh>重试</button></div>`;
      bindCommonEvents(state.lbHost);
      return;
    }
    state.lbHost.innerHTML = renderLeaderboardSection({ showGoMyTeam: true });
    bindCommonEvents(state.lbHost);
  }

  async function refreshAll() {
    if (!devEnabled()) return;
    const uid = currentUser()?.id || null;
    if (state.accountUid !== uid) {
      state.accountUid = uid;
      state.myTeam = null;
      state.checkedInToday = false;
      state.myRankedTeam = null;
    }
    state.loading = true;
    state.error = '';
    renderHub();
    renderLeaderboardHost();
    try {
      const [lbRes, dirRes, meRes] = await Promise.allSettled([
        apiJson('/api/teams/leaderboard'),
        apiJson('/api/teams'),
        uid ? apiJson('/api/teams/me') : Promise.resolve({ team: null, checkedInToday: false })
      ]);
      const errs = [];
      if (lbRes.status === 'fulfilled' && lbRes.value) {
        state.leaderboard = lbRes.value.rows || [];
        state.myRankedTeam = lbRes.value.myTeam || null;
        if (lbRes.value.rules) state.rules = lbRes.value.rules;
      } else if (lbRes.status === 'rejected') {
        errs.push('排行榜读取失败');
      }
      if (dirRes.status === 'fulfilled' && dirRes.value) {
        state.directory = dirRes.value.teams || [];
        if (dirRes.value.rules) state.rules = dirRes.value.rules;
      }
      if (meRes.status === 'fulfilled' && meRes.value) {
        state.myTeam = meRes.value.team || null;
        state.checkedInToday = Boolean(meRes.value.checkedInToday);
        if (meRes.value.rules) state.rules = meRes.value.rules;
      }
      if (errs.length) state.error = errs.join(' · ');
    } finally {
      state.loading = false;
      renderHub();
      renderLeaderboardHost();
    }
  }

  window.DeepChuniTeams = {
    mountHubView(container, subTab) {
      if (!devEnabled() || !container) return;
      state.hubHost = container;
      if (subTab && ['my', 'leaderboard', 'directory'].includes(subTab)) state.hubTab = subTab;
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
    openCreateForm: () => openTeamFormDialog(null),
    refresh: refreshAll
  };
})();
