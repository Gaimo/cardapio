/**
 * Renderização do cardápio (preview e export HTML).
 */

const PHOTO_PLACEHOLDER_SVG = `
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="2"/>
    <circle cx="8.5" cy="8.5" r="1.5"/>
    <path d="M21 15l-5-5L5 21"/>
  </svg>
`.trim();

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text ?? '';
  return div.innerHTML;
}

function formatCount(n) {
  return n === 1 ? '1 opção' : `${n} opções`;
}

function renderCategoryTitle(category) {
  const accent = category.titleAccent
    ? ` <span>${escapeHtml(category.titleAccent)}</span>`
    : '';
  const count = formatCount(category.items?.length || 0);

  return `
    <div class="cat-title">
      <h2>${escapeHtml(category.title)}${accent}</h2>
      <div class="count">${escapeHtml(count)}</div>
    </div>
  `;
}

function renderPhotoBox(item) {
  if (item.image) {
    return `
      <div class="photo-box has-image">
        <img src="${item.image}" alt="" loading="lazy">
      </div>
    `;
  }
  return `<div class="photo-box">${PHOTO_PLACEHOLDER_SVG}</div>`;
}

function renderItemWithPhoto(item) {
  const description = item.description
    ? `<div class="item-desc">${escapeHtml(item.description)}</div>`
    : '';

  return `
    <div class="item">
      ${renderPhotoBox(item)}
      <div class="item-info">
        <div class="item-top">
          <div class="item-name">${escapeHtml(item.name)}</div>
          <div class="item-price">${escapeHtml(item.price)}</div>
        </div>
        ${description}
      </div>
    </div>
  `;
}

function renderItemNoPhoto(item) {
  const description = item.description
    ? `<div class="item-desc">${escapeHtml(item.description)}</div>`
    : '';

  return `
    <div class="item no-photo">
      <div class="item-info">
        <div class="item-top">
          <div class="item-name">${escapeHtml(item.name)}</div>
          <div class="item-price">${escapeHtml(item.price)}</div>
        </div>
        ${description}
      </div>
    </div>
  `;
}

function renderItem(item) {
  const showPhoto = item.showPhoto !== false;
  return showPhoto ? renderItemWithPhoto(item) : renderItemNoPhoto(item);
}

function renderCategory(category) {
  if (!category.items?.length) {
    return `
      <section class="category">
        ${renderCategoryTitle(category)}
        <p class="category-empty">Nenhum produto nesta categoria</p>
      </section>
    `;
  }

  const itemsHtml = category.items.map(renderItem).join('');
  return `
    <section class="category">
      ${renderCategoryTitle(category)}
      ${itemsHtml}
    </section>
  `;
}

function fillBrand(root, brand) {
  const eyebrow = root.querySelector('.brand-eyebrow');
  const logo = root.querySelector('h1.logo');
  const subtitle = root.querySelector('.logo-sub');
  const footer = root.querySelector('.end-flame');

  if (eyebrow) eyebrow.textContent = brand.eyebrow || '';
  if (logo) logo.textContent = brand.title || '';
  if (subtitle) subtitle.textContent = brand.subtitle || '';
  if (footer) {
    const text = brand.footer || '';
    footer.innerHTML = text
      ? `— <span class="accent">★</span> ${escapeHtml(text)} <span class="accent">★</span> —`
      : '';
  }
}

/**
 * Renderiza o menu em um elemento raiz que contenha .menu-grid e header/footer.
 * @param {object} data
 * @param {HTMLElement} [root=document]
 */
function renderMenu(data, root = document) {
  const scope = root === document ? document : root;
  const grid = scope.querySelector
    ? scope.querySelector('#menu-grid') || scope.querySelector('.menu-grid')
    : null;

  if (!grid) {
    console.error('Elemento .menu-grid não encontrado.');
    return;
  }

  if (data.brand) {
    fillBrand(scope === document ? document : scope, data.brand);
  }

  const categories = data.categories || [];
  grid.innerHTML = categories.length
    ? categories.map(renderCategory).join('')
    : '<p class="menu-empty">Adicione categorias e produtos no painel à esquerda.</p>';
}


