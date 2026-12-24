(function () {
  var ruler = document.getElementById('ruler');
  if (!ruler) { return; }
  var count = Math.ceil(window.innerWidth / 64) + 2;
  var html = '';
  for (var i = 0; i < count; i++) {
    html += '<span>0x' + (i * 0x40).toString(16).toUpperCase().padStart(4, '0') + '</span>';
  }
  ruler.innerHTML = html;
}());

// Stack map (home) — engine modules and libraries expand in place instead of navigating.
// Opening a library also tags the libraries it depends on ("의존") and the ones built on it
// ("사용"); the engine block counts as a user of every library. index.html#lib-<key> opens one.
(function () {
  var map = document.querySelector('[data-stackmap]');
  if (!map) { return; }
  var engine = map.querySelector('.sm-engine');
  var items = Array.prototype.slice.call(map.querySelectorAll('.sm-libs li[data-lib]'));
  var deps = {};
  items.forEach(function (li) {
    deps[li.getAttribute('data-lib')] = (li.getAttribute('data-deps') || '').split(/\s+/).filter(Boolean);
  });

  function setOpen(li, open) {
    li.classList.toggle('open', open);
    li.querySelector('.sm-lib').setAttribute('aria-expanded', open ? 'true' : 'false');
    li.querySelector('.sm-panel').classList.toggle('open', open);
  }

  function markRelations(key) {
    items.forEach(function (li) {
      var k = li.getAttribute('data-lib');
      var rel = '';
      if (key && k !== key) {
        if (deps[key].indexOf(k) >= 0) { rel = 'dep'; }
        else if (deps[k].indexOf(key) >= 0) { rel = 'user'; }
      }
      if (rel) { li.setAttribute('data-rel', rel); } else { li.removeAttribute('data-rel'); }
    });
    if (key) { engine.setAttribute('data-rel', 'user'); } else { engine.removeAttribute('data-rel'); }
  }

  function toggle(li) {
    var wasOpen = li.classList.contains('open');
    items.forEach(function (o) { setOpen(o, false); });
    if (!wasOpen) { setOpen(li, true); }
    markRelations(wasOpen ? null : li.getAttribute('data-lib'));
  }

  items.forEach(function (li) {
    li.querySelector('.sm-lib').addEventListener('click', function () { toggle(li); });
  });

  var mods = Array.prototype.slice.call(map.querySelectorAll('.sm-mod'));
  mods.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') !== 'true';
      mods.forEach(function (o) {
        o.setAttribute('aria-expanded', 'false');
        document.getElementById(o.getAttribute('aria-controls')).hidden = true;
      });
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.getElementById(btn.getAttribute('aria-controls')).hidden = !open;
    });
  });

  var hash = /^#lib-([a-z]+)$/.exec(window.location.hash);
  if (hash) {
    var target = map.querySelector('li[data-lib="' + hash[1] + '"]');
    if (target) { toggle(target); }
  }
}());

// Live GitHub issue state — the 원인/해결 writeups on each issue-card are
// hand-curated and stay as-is; only the open/closed badge is kept in sync
// with the real issue so a later fix on GitHub doesn't leave the site saying
// "미해결" forever. data-gh-issue="owner/repo#123" on the .issue-state span.
// Falls back to whatever state is already written in the markup on failure.
(function () {
  var en = document.documentElement.lang === 'en';
  var badges = document.querySelectorAll('[data-gh-issue]');
  if (!badges.length) { return; }

  badges.forEach(function (el) {
    var match = (el.getAttribute('data-gh-issue') || '').match(/^(.+)#(\d+)$/);
    if (!match) { return; }

    fetch('https://api.github.com/repos/' + match[1] + '/issues/' + match[2])
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        if (!data || !data.state) { return; }
        var closed = data.state === 'closed';
        el.textContent = closed ? (en ? 'Resolved' : '해결') : (en ? 'Open' : '미해결');
        el.classList.toggle('closed', closed);
        el.classList.toggle('open', !closed);
        el.title = en ? 'Live state from GitHub (' + new Date().toLocaleDateString('en-US') + ')'
          : 'GitHub에서 실시간으로 가져온 상태 (' + new Date().toLocaleDateString('ko-KR') + ' 기준)';
      })
      .catch(function () { /* keep the static fallback state already in the markup */ });
  });
}());

// Live open-issue list — separate from the hand-curated bug cards above.
// Renders every currently-open issue straight from the GitHub API, so the
// page always reflects the real tracker without needing a manual update.
// data-gh-issues-list="owner/repo" on an empty container.
(function () {
  function escapeHtml(s) {
    var div = document.createElement('div');
    div.textContent = s;
    return div.innerHTML;
  }

  var en = document.documentElement.lang === 'en';
  var lists = document.querySelectorAll('[data-gh-issues-list]');
  lists.forEach(function (el) {
    var repo = el.getAttribute('data-gh-issues-list');

    fetch('https://api.github.com/repos/' + repo + '/issues?state=open&per_page=20')
      .then(function (res) { if (!res.ok) throw new Error('GitHub HTTP ' + res.status); return res.json(); })
      .then(function (issues) {
        issues = (issues || []).filter(function (i) { return !i.pull_request; });

        if (!issues.length) {
          el.innerHTML = '<p class="foot-line" style="font-size:13px;">' + (en ? 'No open issues' : '현재 열린 이슈 0건') + '</p>';
          return;
        }

        el.innerHTML = issues.map(function (i) {
          return '<div class="issue-card"><div class="issue-head">' +
            '<span class="issue-num mono">#' + i.number + '</span>' +
            '<span class="issue-title"><a href="' + i.html_url + '" target="_blank" rel="noopener">' +
              escapeHtml(i.title) + '</a></span>' +
            '<span class="issue-state open mono">' + (en ? 'Open' : '미해결') + '</span>' +
            '</div></div>';
        }).join('');
      })
      .catch(function () {
        el.innerHTML = '<p class="foot-line" style="font-size:13px;">' + (en ? 'Could not load the GitHub list' : 'GitHub 목록 조회 실패') + ' · ' +
          '<a href="https://github.com/' + repo + '/issues" target="_blank" rel="noopener">' + (en ? 'View on GitHub →' : '직접 보기 →') + '</a></p>';
      });
  });
}());
