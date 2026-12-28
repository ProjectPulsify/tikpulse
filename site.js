'use strict';
// Home page: the button spins the real wheel
const spin = document.getElementById('spin');
if (spin) {
  const frame = document.getElementById('wheel');
  spin.addEventListener('click', () => {
    frame.contentWindow.postMessage('spin', '*');
    spin.disabled = true;
    spin.textContent = 'Spinning...';
  });
  addEventListener('message', (event) => {
    if (event.source !== frame.contentWindow || event.data !== 'ready') return;
    spin.disabled = false;
    spin.textContent = 'Spin again';
  });
}

// Download and What's new: ask GitHub for versions newer than this copy of the site. If that fails, the page is still complete.
const releases = document.getElementById('releases');
const full = document.getElementById('full');
if (releases || full) {
  fetch('https://api.github.com/repos/MadisonJakens12/tikpulse-updates/releases?per_page=30').then((r) => (r.ok ? r.json() : [])).then((all) => {
    const live = all.filter((r) => !r.draft && !r.prerelease);
    if (!live.length) return;
    if (full) {
      const setup = live[0].assets.find((a) => /^TikPulse-Setup-.*\.exe$/.test(a.name));
      if (setup) full.href = setup.browser_download_url;
      document.querySelector('[data-latest]').textContent = live[0].tag_name.replace(/^v/, '');
    }
    if (releases) {
      const known = [...releases.children].map((el) => el.dataset.version);
      const at = live.findIndex((r) => known.includes(r.tag_name.replace(/^v/, '')));
      releases.prepend(...live.slice(0, at < 0 ? live.length : at).map((r) => {
        const make = (tag, text = '') => Object.assign(document.createElement(tag), { textContent: text });
        const article = make('article');
        article.className = 'release';
        const when = make('div');
        when.append(make('b', r.tag_name.replace(/^v/, '')), make('span', new Date(r.published_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })));
        const what = make('div');
        const lines = (r.body || '').split('\n').map((l) => l.trim()).filter(Boolean);
        const points = make('ul');
        points.append(...lines.filter((l) => l.startsWith('- ')).map((l) => make('li', l.slice(2))));
        what.append(make('h2', (lines.find((l) => !l.startsWith('- ')) || r.name || '').replace(/^New: /, '')), points);
        article.append(when, what);
        return article;
      }));
    }
  }).catch(() => {});
}
