/**
 * Editor dinâmico: cadastro, preview e exportação HTML com medidas em cm.
 */

(function () {
  /** @type {ReturnType<typeof loadMenuState>} */
  let state = loadMenuState();

  let editingCategoryId = null;
  let editingProductId = null;
  let pendingImageData = null;

  /** @type {{ img: HTMLImageElement, offsetX: number, offsetY: number, zoom: number, minScale: number, fromNewUpload: boolean } | null} */
  let cropState = null;
  let cropDragging = false;
  let cropDragStart = null;

  const CROP_OUTPUT_SIZE = 400;
  const CROP_JPEG_QUALITY = 0.82;

  const els = {
    brandEyebrow: document.getElementById('brand-eyebrow'),
    brandTitle: document.getElementById('brand-title'),
    brandSubtitle: document.getElementById('brand-subtitle'),
    brandFooter: document.getElementById('brand-footer'),

    categoryList: document.getElementById('category-list'),
    categoryForm: document.getElementById('category-form'),
    catTitle: document.getElementById('cat-title'),
    catAccent: document.getElementById('cat-accent'),
    btnAddCategory: document.getElementById('btn-add-category'),
    btnCancelCategory: document.getElementById('btn-cancel-category'),

    filterCategory: document.getElementById('filter-category'),
    productList: document.getElementById('product-list'),
    productForm: document.getElementById('product-form'),
    productFormTitle: document.getElementById('product-form-title'),
    productCategory: document.getElementById('product-category'),
    productName: document.getElementById('product-name'),
    productPrice: document.getElementById('product-price'),
    productDescription: document.getElementById('product-description'),
    productShowPhoto: document.getElementById('product-show-photo'),
    productImage: document.getElementById('product-image'),
    imagePreview: document.getElementById('image-preview'),
    imagePreviewImg: document.getElementById('image-preview-img'),
    btnAdjustImage: document.getElementById('btn-adjust-image'),
    btnRemoveImage: document.getElementById('btn-remove-image'),
    btnAddProduct: document.getElementById('btn-add-product'),
    btnCancelProduct: document.getElementById('btn-cancel-product'),

    cropDialog: document.getElementById('crop-dialog'),
    cropViewport: document.getElementById('crop-viewport'),
    cropImage: document.getElementById('crop-image'),
    cropZoom: document.getElementById('crop-zoom'),
    btnCancelCrop: document.getElementById('btn-cancel-crop'),
    btnApplyCrop: document.getElementById('btn-apply-crop'),

    btnOpenExport: document.getElementById('btn-open-export'),
    exportDialog: document.getElementById('export-dialog'),
    exportForm: document.getElementById('export-form'),
    exportWidth: document.getElementById('export-width'),
    exportHeight: document.getElementById('export-height'),
    exportStatus: document.getElementById('export-status'),
    btnCancelExport: document.getElementById('btn-cancel-export'),
    btnDownloadHtml: document.getElementById('btn-download-html'),
  };

  function persist() {
    saveMenuState(state);
    renderMenu(state);
    renderEditorLists();
  }

  function findCategory(id) {
    return state.categories.find((c) => c.id === id);
  }

  function findProduct(productId) {
    for (const cat of state.categories) {
      const item = cat.items.find((i) => i.id === productId);
      if (item) return { category: cat, item };
    }
    return null;
  }

  /* ---------- Brand ---------- */

  function syncBrandInputs() {
    els.brandEyebrow.value = state.brand.eyebrow || '';
    els.brandTitle.value = state.brand.title || '';
    els.brandSubtitle.value = state.brand.subtitle || '';
    els.brandFooter.value = state.brand.footer || '';
  }

  function onBrandChange() {
    state.brand = {
      eyebrow: els.brandEyebrow.value.trim(),
      title: els.brandTitle.value.trim(),
      subtitle: els.brandSubtitle.value.trim(),
      footer: els.brandFooter.value.trim(),
    };
    saveMenuState(state);
    renderMenu(state);
  }

  /* ---------- Categories ---------- */

  function fillCategorySelects() {
    const options = state.categories
      .map(
        (c) =>
          `<option value="${c.id}">${escapeHtml(categoryLabel(c))}</option>`
      )
      .join('');

    els.productCategory.innerHTML = options || '<option value="">Sem categorias</option>';

    const filterValue = els.filterCategory.value;
    els.filterCategory.innerHTML =
      `<option value="">Todas</option>` + options;
    if ([...els.filterCategory.options].some((o) => o.value === filterValue)) {
      els.filterCategory.value = filterValue;
    }
  }

  function categoryLabel(cat) {
    return cat.titleAccent ? `${cat.title} ${cat.titleAccent}` : cat.title;
  }

  function renderCategoryList() {
    if (!state.categories.length) {
      els.categoryList.innerHTML =
        '<p class="list-empty">Nenhuma categoria. Clique em “+ Categoria”.</p>';
      return;
    }

    els.categoryList.innerHTML = state.categories
      .map(
        (cat) => `
        <div class="list-item" data-cat-id="${cat.id}">
          <div class="list-item-main">
            <strong>${escapeHtml(categoryLabel(cat))}</strong>
            <span class="muted">${formatCount(cat.items.length)}</span>
          </div>
          <div class="list-item-actions">
            <button type="button" class="btn btn-ghost btn-xs" data-action="edit-cat">Editar</button>
            <button type="button" class="btn btn-danger-ghost btn-xs" data-action="del-cat">Excluir</button>
          </div>
        </div>
      `
      )
      .join('');
  }

  function openCategoryForm(cat = null) {
    editingCategoryId = cat?.id || null;
    els.catTitle.value = cat?.title || '';
    els.catAccent.value = cat?.titleAccent || '';
    els.categoryForm.hidden = false;
    els.catTitle.focus();
  }

  function closeCategoryForm() {
    editingCategoryId = null;
    els.categoryForm.hidden = true;
    els.categoryForm.reset();
  }

  function onCategorySubmit(e) {
    e.preventDefault();
    const title = els.catTitle.value.trim();
    if (!title) return;

    const payload = {
      title,
      titleAccent: els.catAccent.value.trim(),
    };

    if (editingCategoryId) {
      const cat = findCategory(editingCategoryId);
      if (cat) Object.assign(cat, payload);
    } else {
      state.categories.push({
        id: createId(),
        ...payload,
        items: [],
      });
    }

    closeCategoryForm();
    persist();
  }

  function onCategoryListClick(e) {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const row = btn.closest('[data-cat-id]');
    const id = row?.dataset.catId;
    if (!id) return;

    if (btn.dataset.action === 'edit-cat') {
      openCategoryForm(findCategory(id));
    }

    if (btn.dataset.action === 'del-cat') {
      const cat = findCategory(id);
      if (!cat) return;
      const ok = confirm(
        `Excluir a categoria “${categoryLabel(cat)}” e todos os seus produtos?`
      );
      if (!ok) return;
      state.categories = state.categories.filter((c) => c.id !== id);
      if (editingCategoryId === id) closeCategoryForm();
      persist();
    }
  }

  /* ---------- Products ---------- */

  function setImagePreview(dataUrl) {
    pendingImageData = dataUrl;
    if (dataUrl) {
      els.imagePreviewImg.src = dataUrl;
      els.imagePreviewImg.hidden = false;
      els.imagePreview.querySelector('.image-preview-empty').hidden = true;
      els.btnAdjustImage.hidden = false;
      els.btnRemoveImage.hidden = false;
    } else {
      els.imagePreviewImg.removeAttribute('src');
      els.imagePreviewImg.hidden = true;
      els.imagePreview.querySelector('.image-preview-empty').hidden = false;
      els.btnAdjustImage.hidden = true;
      els.btnRemoveImage.hidden = true;
    }
  }

  function openProductForm(productId = null) {
    if (!state.categories.length) {
      alert('Crie ao menos uma categoria antes de adicionar produtos.');
      return;
    }

    fillCategorySelects();
    editingProductId = productId;
    els.productForm.hidden = false;
    els.productFormTitle.textContent = productId ? 'Editar produto' : 'Novo produto';

    if (productId) {
      const found = findProduct(productId);
      if (!found) return;
      els.productCategory.value = found.category.id;
      els.productName.value = found.item.name || '';
      els.productPrice.value = found.item.price || '';
      els.productDescription.value = found.item.description || '';
      els.productShowPhoto.checked = found.item.showPhoto !== false;
      setImagePreview(found.item.image || null);
    } else {
      els.productForm.reset();
      els.productShowPhoto.checked = true;
      if (els.filterCategory.value) {
        els.productCategory.value = els.filterCategory.value;
      }
      setImagePreview(null);
    }

    els.productName.focus();
  }

  function closeProductForm() {
    editingProductId = null;
    els.productForm.hidden = true;
    els.productForm.reset();
    setImagePreview(null);
    els.productImage.value = '';
  }

  function moveProduct(productId, direction) {
    const found = findProduct(productId);
    if (!found) return;

    const items = found.category.items;
    const index = items.findIndex((i) => i.id === productId);
    if (index < 0) return;

    const target = index + direction;
    if (target < 0 || target >= items.length) return;

    const [item] = items.splice(index, 1);
    items.splice(target, 0, item);
    persist();
  }

  function renderProductList() {
    const filter = els.filterCategory.value;
    const rows = [];

    for (const cat of state.categories) {
      if (filter && cat.id !== filter) continue;
      for (const item of cat.items) {
        rows.push({ cat, item });
      }
    }

    if (!rows.length) {
      els.productList.innerHTML =
        '<p class="list-empty">Nenhum produto. Clique em “+ Produto”.</p>';
      return;
    }

    els.productList.innerHTML = rows
      .map(({ cat, item }) => {
        const index = cat.items.findIndex((i) => i.id === item.id);
        const isFirst = index <= 0;
        const isLast = index >= cat.items.length - 1;
        const thumb = item.image
          ? `<img class="thumb" src="${item.image}" alt="">`
          : `<div class="thumb thumb-empty" aria-hidden="true"></div>`;
        return `
          <div class="list-item product-row" data-product-id="${item.id}">
            ${thumb}
            <div class="list-item-main">
              <strong>${escapeHtml(item.name)}</strong>
              <span class="muted">${escapeHtml(categoryLabel(cat))} · ${escapeHtml(item.price)}</span>
            </div>
            <div class="list-item-actions">
              <div class="reorder-btns" role="group" aria-label="Reordenar">
                <button type="button" class="btn btn-ghost btn-xs btn-icon" data-action="move-product-up" title="Subir" aria-label="Mover para cima" ${isFirst ? 'disabled' : ''}>↑</button>
                <button type="button" class="btn btn-ghost btn-xs btn-icon" data-action="move-product-down" title="Descer" aria-label="Mover para baixo" ${isLast ? 'disabled' : ''}>↓</button>
              </div>
              <button type="button" class="btn btn-ghost btn-xs" data-action="edit-product">Editar</button>
              <button type="button" class="btn btn-danger-ghost btn-xs" data-action="del-product">Excluir</button>
            </div>
          </div>
        `;
      })
      .join('');
  }

  function onProductSubmit(e) {
    e.preventDefault();
    const categoryId = els.productCategory.value;
    const cat = findCategory(categoryId);
    if (!cat) {
      alert('Selecione uma categoria válida.');
      return;
    }

    const payload = {
      name: els.productName.value.trim(),
      price: els.productPrice.value.trim(),
      description: els.productDescription.value.trim(),
      showPhoto: els.productShowPhoto.checked,
      image: pendingImageData,
    };

    if (!payload.name || !payload.price) return;

    if (editingProductId) {
      const found = findProduct(editingProductId);
      if (!found) return;

      // Move entre categorias se necessário
      if (found.category.id !== categoryId) {
        found.category.items = found.category.items.filter(
          (i) => i.id !== editingProductId
        );
        cat.items.push({ id: editingProductId, ...payload });
      } else {
        Object.assign(found.item, payload);
      }
    } else {
      cat.items.push({ id: createId(), ...payload });
    }

    closeProductForm();
    persist();
  }

  function onProductListClick(e) {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const row = btn.closest('[data-product-id]');
    const id = row?.dataset.productId;
    if (!id) return;

    if (btn.dataset.action === 'edit-product') {
      openProductForm(id);
      return;
    }

    if (btn.dataset.action === 'move-product-up') {
      moveProduct(id, -1);
      return;
    }

    if (btn.dataset.action === 'move-product-down') {
      moveProduct(id, 1);
      return;
    }

    if (btn.dataset.action === 'del-product') {
      const found = findProduct(id);
      if (!found) return;
      if (!confirm(`Excluir o produto “${found.item.name}”?`)) return;
      found.category.items = found.category.items.filter((i) => i.id !== id);
      if (editingProductId === id) closeProductForm();
      persist();
    }
  }

  function onImageSelected(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Selecione um arquivo de imagem.');
      e.target.value = '';
      return;
    }

    const maxBytes = 2 * 1024 * 1024;
    if (file.size > maxBytes) {
      alert('Imagem muito grande. Use um arquivo de até 2 MB.');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => openCropDialog(reader.result, true);
    reader.onerror = () => {
      alert('Não foi possível ler a imagem.');
      e.target.value = '';
    };
    reader.readAsDataURL(file);
  }

  function loadImage(dataUrl) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = dataUrl;
    });
  }

  function getCropViewportSize() {
    return els.cropViewport.clientWidth || 280;
  }

  function getDisplayScale() {
    if (!cropState) return 1;
    return cropState.minScale * cropState.zoom;
  }

  function clampCropOffset() {
    if (!cropState) return;
    const V = getCropViewportSize();
    const scale = getDisplayScale();
    const displayW = cropState.img.naturalWidth * scale;
    const displayH = cropState.img.naturalHeight * scale;
    const minX = Math.min(0, V - displayW);
    const minY = Math.min(0, V - displayH);
    cropState.offsetX = Math.min(0, Math.max(minX, cropState.offsetX));
    cropState.offsetY = Math.min(0, Math.max(minY, cropState.offsetY));
  }

  function renderCropTransform() {
    if (!cropState) return;
    clampCropOffset();
    const scale = getDisplayScale();
    const displayW = cropState.img.naturalWidth * scale;
    const displayH = cropState.img.naturalHeight * scale;
    els.cropImage.style.width = `${displayW}px`;
    els.cropImage.style.height = `${displayH}px`;
    els.cropImage.style.left = `${cropState.offsetX}px`;
    els.cropImage.style.top = `${cropState.offsetY}px`;
  }

  function centerCropImage() {
    if (!cropState) return;
    const V = getCropViewportSize();
    const scale = getDisplayScale();
    const displayW = cropState.img.naturalWidth * scale;
    const displayH = cropState.img.naturalHeight * scale;
    cropState.offsetX = (V - displayW) / 2;
    cropState.offsetY = (V - displayH) / 2;
    renderCropTransform();
  }

  async function openCropDialog(dataUrl, fromNewUpload) {
    try {
      const img = await loadImage(dataUrl);
      // Viewport may be 0 before dialog is shown; open first then measure.
      cropState = {
        img,
        offsetX: 0,
        offsetY: 0,
        zoom: 1,
        minScale: 1,
        fromNewUpload: !!fromNewUpload,
      };

      els.cropImage.src = dataUrl;
      els.cropZoom.value = '1';
      els.cropDialog.showModal();

      requestAnimationFrame(() => {
        if (!cropState) return;
        const size = getCropViewportSize();
        cropState.minScale = Math.max(
          size / img.naturalWidth,
          size / img.naturalHeight
        );
        centerCropImage();
      });
    } catch {
      alert('Não foi possível abrir a imagem para recorte.');
      if (fromNewUpload) els.productImage.value = '';
    }
  }

  function closeCropDialog({ clearFileInput = false } = {}) {
    if (els.cropDialog.open) els.cropDialog.close();
    cropState = null;
    cropDragging = false;
    cropDragStart = null;
    els.cropViewport.classList.remove('is-dragging');
    els.cropImage.removeAttribute('src');
    els.cropImage.style.width = '';
    els.cropImage.style.height = '';
    els.cropImage.style.left = '';
    els.cropImage.style.top = '';
    if (clearFileInput) els.productImage.value = '';
  }

  function cancelCrop() {
    const clearFile = !!cropState?.fromNewUpload;
    closeCropDialog({ clearFileInput: clearFile });
  }

  function applyCrop() {
    if (!cropState) return;

    const V = getCropViewportSize();
    const scale = getDisplayScale();
    const sx = -cropState.offsetX / scale;
    const sy = -cropState.offsetY / scale;
    const sSize = V / scale;

    const canvas = document.createElement('canvas');
    canvas.width = CROP_OUTPUT_SIZE;
    canvas.height = CROP_OUTPUT_SIZE;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(
      cropState.img,
      sx,
      sy,
      sSize,
      sSize,
      0,
      0,
      CROP_OUTPUT_SIZE,
      CROP_OUTPUT_SIZE
    );

    try {
      const dataUrl = canvas.toDataURL('image/jpeg', CROP_JPEG_QUALITY);
      setImagePreview(dataUrl);
      closeCropDialog({ clearFileInput: true });
    } catch {
      alert('Falha ao gerar a imagem recortada.');
    }
  }

  function onCropPointerDown(e) {
    if (!cropState) return;
    cropDragging = true;
    cropDragStart = {
      x: e.clientX,
      y: e.clientY,
      offsetX: cropState.offsetX,
      offsetY: cropState.offsetY,
    };
    els.cropViewport.classList.add('is-dragging');
    els.cropViewport.setPointerCapture?.(e.pointerId);
  }

  function onCropPointerMove(e) {
    if (!cropDragging || !cropState || !cropDragStart) return;
    cropState.offsetX = cropDragStart.offsetX + (e.clientX - cropDragStart.x);
    cropState.offsetY = cropDragStart.offsetY + (e.clientY - cropDragStart.y);
    renderCropTransform();
  }

  function onCropPointerUp(e) {
    if (!cropDragging) return;
    cropDragging = false;
    cropDragStart = null;
    els.cropViewport.classList.remove('is-dragging');
    try {
      els.cropViewport.releasePointerCapture?.(e.pointerId);
    } catch {
      /* ignore */
    }
  }

  function onCropZoomInput() {
    if (!cropState) return;
    const prevScale = getDisplayScale();
    const V = getCropViewportSize();
    const cx = V / 2;
    const cy = V / 2;
    // Keep the point under the viewport center stable while zooming.
    const imgX = (cx - cropState.offsetX) / prevScale;
    const imgY = (cy - cropState.offsetY) / prevScale;
    cropState.zoom = parseFloat(els.cropZoom.value) || 1;
    const nextScale = getDisplayScale();
    cropState.offsetX = cx - imgX * nextScale;
    cropState.offsetY = cy - imgY * nextScale;
    renderCropTransform();
  }

  function onAdjustImage() {
    if (!pendingImageData) return;
    openCropDialog(pendingImageData, false);
  }

  function renderEditorLists() {
    fillCategorySelects();
    renderCategoryList();
    renderProductList();
  }

  /* ---------- Exportar HTML (medidas em cm) ---------- */

  function openExportDialog() {
    els.exportStatus.hidden = true;
    els.exportStatus.textContent = '';
    if (els.btnDownloadHtml) els.btnDownloadHtml.disabled = false;
    els.exportDialog.showModal();
    els.exportWidth.focus();
  }

  function closeExportDialog() {
    if (els.exportDialog.open) els.exportDialog.close();
  }

  function setExportStatus(message) {
    els.exportStatus.hidden = !message;
    els.exportStatus.textContent = message || '';
  }

  function onExportSubmit(e) {
    e.preventDefault();

    const widthCm = parseFloat(els.exportWidth.value);
    const heightCm = parseFloat(els.exportHeight.value);

    if (!widthCm || !heightCm || widthCm < 5 || heightCm < 5) {
      setExportStatus('Informe largura e altura válidas (mínimo 5 cm).');
      return;
    }
    if (widthCm > 200 || heightCm > 300) {
      setExportStatus('Medidas máximas: 200 cm de largura e 300 cm de altura.');
      return;
    }

    saveMenuState(state);
    setExportStatus('Gerando HTML…');
    if (els.btnDownloadHtml) els.btnDownloadHtml.disabled = true;

    try {
      if (!window.HTML_EXPORT || typeof window.HTML_EXPORT.downloadHtml !== 'function') {
        throw new Error('Módulo de exportação HTML não carregou.');
      }
      window.HTML_EXPORT.downloadHtml(state, widthCm, heightCm);
      setExportStatus('HTML baixado com sucesso!');
      setTimeout(closeExportDialog, 600);
    } catch (err) {
      console.error(err);
      setExportStatus(err?.message || 'Falha ao gerar o HTML. Tente novamente.');
    } finally {
      if (els.btnDownloadHtml) els.btnDownloadHtml.disabled = false;
    }
  }

  /* ---------- Init ---------- */

  function bindEvents() {
    ['input', 'change'].forEach((evt) => {
      els.brandEyebrow.addEventListener(evt, onBrandChange);
      els.brandTitle.addEventListener(evt, onBrandChange);
      els.brandSubtitle.addEventListener(evt, onBrandChange);
      els.brandFooter.addEventListener(evt, onBrandChange);
    });

    els.btnAddCategory.addEventListener('click', () => openCategoryForm());
    els.btnCancelCategory.addEventListener('click', closeCategoryForm);
    els.categoryForm.addEventListener('submit', onCategorySubmit);
    els.categoryList.addEventListener('click', onCategoryListClick);

    els.btnAddProduct.addEventListener('click', () => openProductForm());
    els.btnCancelProduct.addEventListener('click', closeProductForm);
    els.productForm.addEventListener('submit', onProductSubmit);
    els.productList.addEventListener('click', onProductListClick);
    els.filterCategory.addEventListener('change', renderProductList);

    els.productImage.addEventListener('change', onImageSelected);
    els.btnAdjustImage.addEventListener('click', onAdjustImage);
    els.btnRemoveImage.addEventListener('click', () => {
      setImagePreview(null);
      els.productImage.value = '';
    });

    els.btnCancelCrop.addEventListener('click', cancelCrop);
    els.btnApplyCrop.addEventListener('click', applyCrop);
    els.cropZoom.addEventListener('input', onCropZoomInput);
    els.cropViewport.addEventListener('pointerdown', onCropPointerDown);
    els.cropViewport.addEventListener('pointermove', onCropPointerMove);
    els.cropViewport.addEventListener('pointerup', onCropPointerUp);
    els.cropViewport.addEventListener('pointercancel', onCropPointerUp);
    els.cropDialog.addEventListener('cancel', (e) => {
      e.preventDefault();
      cancelCrop();
    });

    els.btnOpenExport.addEventListener('click', openExportDialog);
    els.btnCancelExport.addEventListener('click', closeExportDialog);
    els.exportForm.addEventListener('submit', onExportSubmit);
  }

  document.addEventListener('DOMContentLoaded', () => {
    syncBrandInputs();
    bindEvents();
    renderEditorLists();
    renderMenu(state);
  });
})();
