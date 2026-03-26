const CID = '15b9d40a';
const API = 'https://api.jamendo.com/v3.0';
const aud = document.getElementById('aud');
const playIco = document.getElementById('playIco');

let tracks = [], cur = -1, isShuffle = false, isRepeat = false;
let shuffleArr = [], shufflePos = 0;

const GENRES = ['pop','rock','jazz','electronic','classical','ambient','hiphop','folk','indie'];
const genreEl = document.getElementById('genres');
GENRES.forEach(g => {
  const b = document.createElement('button');
  b.className = 'genre-pill';
  b.textContent = g;
  b.onclick = () => byGenre(g, b);
  genreEl.appendChild(b);
});

async function apiFetch(params) {
  const url = `${API}/tracks/?client_id=${CID}&format=json&limit=20&include=musicinfo&imagesize=200&${params}`;
  const r = await fetch(url);
  const d = await r.json();
  return d.results || [];
}

async function doSearch() {
  const q = document.getElementById('q').value.trim();
  if (!q) return;
  clearPills();
  showLoading();
  const res = await apiFetch(`search=${encodeURIComponent(q)}`);
  loadTracks(res);
}

async function byGenre(g, pill) {
  clearPills(); pill.classList.add('active');
  document.getElementById('q').value = '';
  showLoading();
  const res = await apiFetch(`tags=${g}&order=popularity_total`);
  loadTracks(res);
}

function loadTracks(list) {
  tracks = list; cur = -1;
  renderList();
  if (tracks.length) playIdx(0);
}

function renderList() {
  const el = document.getElementById('results');
  if (!tracks.length) { el.innerHTML = '<div class="empty-state">No tracks found</div>'; return; }
  el.innerHTML = '';
  tracks.forEach((t, i) => {
    const d = document.createElement('div');
    d.className = 'track-item' + (i === cur ? ' active' : '');
    d.id = 'ti' + i;
    d.innerHTML =
      `<div class="track-num">${i+1}</div>` +
      `<img class="track-thumb" src="${t.album_image||''}" onerror="this.style.visibility='hidden'">` +
      `<div class="track-info"><div class="track-name">${esc(t.name)}</div><div class="track-artist">${esc(t.artist_name)}</div></div>` +
      `<div class="eq" id="eq${i}"><div class="eq-bar"></div><div class="eq-bar"></div><div class="eq-bar"></div></div>` +
      `<div class="track-dur">${fmt(t.duration)}</div>`;
    d.onclick = () => playIdx(i);
    el.appendChild(d);
  });
}

function playIdx(i) {
  if (i < 0 || i >= tracks.length) return;
  deactivate(cur);
  cur = i;
  const t = tracks[i];
  aud.src = t.audio;
  aud.volume = document.getElementById('vol').value / 100;
  aud.play().catch(() => {});
  activate(i);
  updateArt(t);
  document.getElementById('tDur').textContent = fmt(t.duration);
  setIcon(true);
}

function activate(i) {
  const row = document.getElementById('ti' + i);
  if (row) { row.classList.add('active'); row.scrollIntoView({ block: 'nearest' }); }
  document.getElementById('eq' + i)?.classList.add('playing');
}
function deactivate(i) {
  if (i < 0) return;
  document.getElementById('ti' + i)?.classList.remove('active');
  document.getElementById('eq' + i)?.classList.remove('playing');
}

function updateArt(t) {
  const w = document.getElementById('artWrap');
  const img = t.album_image || t.image;
  w.innerHTML = img
    ? `<img src="${img}" alt=""><div class="art-overlay"></div><div class="now-info"><div class="now-title">${esc(t.name)}</div><div class="now-artist">${esc(t.artist_name)}</div></div>`
    : `<div class="art-placeholder">♪</div>`;
}

function togglePlay() {
  if (!tracks.length) return;
  if (cur < 0) { playIdx(0); return; }
  if (aud.paused) { aud.play(); } else { aud.pause(); }
}

function prevTrack() {
  if (!tracks.length) return;
  playIdx(isShuffle ? shufPrev() : Math.max(0, cur - 1));
}
function nextTrack() {
  if (!tracks.length) return;
  playIdx(isShuffle ? shufNext() : (cur + 1) % tracks.length);
}

function toggleShuffle() {
  isShuffle = !isShuffle;
  document.getElementById('shuffleBtn').classList.toggle('active', isShuffle);
  if (isShuffle) buildShuf();
}
function toggleRepeat() {
  isRepeat = !isRepeat;
  document.getElementById('repeatBtn').classList.toggle('active', isRepeat);
}

function buildShuf() {
  shuffleArr = [...Array(tracks.length).keys()].sort(() => Math.random() - 0.5);
  shufflePos = shuffleArr.indexOf(cur);
}
function shufNext() { shufflePos = (shufflePos + 1) % shuffleArr.length; return shuffleArr[shufflePos]; }
function shufPrev() { shufflePos = (shufflePos - 1 + shuffleArr.length) % shuffleArr.length; return shuffleArr[shufflePos]; }

function seek(e) {
  if (!aud.duration) return;
  const bar = document.getElementById('pbar');
  aud.currentTime = (e.offsetX / bar.offsetWidth) * aud.duration;
}
function setVol(v) { aud.volume = v / 100; }

function setIcon(playing) {
  playIco.innerHTML = playing
    ? '<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>'
    : '<polygon points="5 3 19 12 5 21 5 3"/>';
}

aud.addEventListener('timeupdate', () => {
  if (!aud.duration) return;
  document.getElementById('pfill').style.width = (aud.currentTime / aud.duration * 100) + '%';
  document.getElementById('tCur').textContent = fmt(Math.floor(aud.currentTime));
});
aud.addEventListener('ended', () => {
  if (isRepeat) { aud.play(); return; }
  nextTrack();
});
aud.addEventListener('play', () => { setIcon(true); if (cur >= 0) document.getElementById('eq' + cur)?.classList.add('playing'); });
aud.addEventListener('pause', () => { setIcon(false); if (cur >= 0) document.getElementById('eq' + cur)?.classList.remove('playing'); });

function fmt(s) { const m = Math.floor(s/60), sec = Math.floor(s%60); return `${m}:${sec.toString().padStart(2,'0')}`; }
function esc(s) { return (s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
function showLoading() { document.getElementById('results').innerHTML = '<div class="loading"><div class="spin"></div>Searching</div>'; }
function clearPills() { document.querySelectorAll('.genre-pill').forEach(p => p.classList.remove('active')); }

// Initial featured load
(async () => {
  showLoading();
  const t = await apiFetch('order=popularity_total&featured=1');
  loadTracks(t);
})();