document.getElementById('year').textContent = new Date().getFullYear();

function pad(n) { return String(n).padStart(3, '0'); }

async function loadImages() {
  const grid = document.getElementById('grid');
  try {
    const res = await fetch('data/images.json', { cache: 'no-store' });
    if (!res.ok) throw new Error('manifest not found');
    let items = await res.json();

    if (!Array.isArray(items) || items.length === 0) {
      document.getElementById('featured-section').style.display = 'none';
      grid.innerHTML = '<p class="empty">No work uploaded yet. Check back soon.</p>';
      return;
    }

    // newest first
    items = items.slice().sort((a, b) => new Date(b.date) - new Date(a.date));

    // featured = explicit featured flag, else most recent
    const explicit = items.find(i => i.featured);
    const featured = explicit || items[0];
    const rest = items.filter(i => i !== featured);

    renderFeatured(featured, items.indexOf(featured));
    renderGrid(rest, items);
  } catch (err) {
    grid.innerHTML = '<p class="empty">Could not load work yet. Check back soon.</p>';
    console.error(err);
  }
}

function renderFeatured(item, index) {
  document.getElementById('featured-label').textContent = `No. ${pad(index + 1)}`;
  document.getElementById('featured-img').src = item.filename;
  document.getElementById('featured-img').alt = item.caption || '';
  document.getElementById('featured-caption').textContent = item.caption || '';
}

function renderGrid(list, all) {
  const grid = document.getElementById('grid');
  grid.innerHTML = '';
  if (list.length === 0) {
    grid.innerHTML = '<p class="empty">Nothing else here yet.</p>';
    return;
  }
  list.forEach(item => {
    const originalIndex = all.indexOf(item);
    const cell = document.createElement('div');
    cell.className = 'cell';
    cell.innerHTML = `
      <span class="cell-index">${pad(originalIndex + 1)}</span>
      <div class="cell-media"><img src="${item.filename}" alt="${item.caption || ''}" draggable="false"></div>
      <div class="cell-caption">${item.caption || ''}</div>
    `;
    cell.addEventListener('click', () => {
      renderFeatured(item, originalIndex);
      document.getElementById('featured-section').scrollIntoView({ behavior: 'smooth' });
    });
    grid.appendChild(cell);
  });
}

loadImages();
