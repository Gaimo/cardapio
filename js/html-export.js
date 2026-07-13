/**
 * Exporta o cardápio como HTML autossuficiente no tamanho definido (cm).
 * Ideal para converter em PDF depois (ex.: Smallpdf HTML → PDF) com texto
 * selecionável, fontes e layout fiéis.
 */

window.HTML_EXPORT = (() => {
  function formatLabel(n) {
    return Number.isInteger(n) ? String(n) : n.toFixed(1);
  }

  function buildMenuShell() {
    return `
      <div class="page" id="menu-page">
        <header>
          <div class="brand-eyebrow"></div>
          <h1 class="logo"></h1>
          <div class="logo-sub"></div>
          <div class="flame-divider">
            <div class="bar"></div>
            <div class="bar right"></div>
          </div>
        </header>
        <div class="menu-grid" id="menu-grid"></div>
        <div class="end-flame"></div>
      </div>
    `;
  }

  /**
   * CSS do cardápio em tamanho fixo (sem UI do editor).
   * Tipografia em rem, com root escalado pela largura (base 30 cm).
   */
  function buildExportCss(widthCm, heightCm) {
    const rootPx = ((widthCm / 30) * 16).toFixed(3);

    return `
@page {
  size: ${widthCm}cm ${heightCm}cm;
  margin: 0;
}

:root {
  --black: #0a0908;
  --ember-red: #e0261c;
  --flame-orange: #ff7a1a;
  --cream: #f4ebe1;
  --smoke: #9a8f86;
  --line: #3a2a22;
}

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html {
  font-size: ${rootPx}px;
  -webkit-text-size-adjust: 100%;
}

html, body {
  width: ${widthCm}cm;
  height: ${heightCm}cm;
  margin: 0;
  padding: 0;
  background: var(--black);
  color: var(--cream);
  font-family: 'Work Sans', Helvetica, Arial, sans-serif;
  overflow: hidden;
}

.page {
  width: ${widthCm}cm;
  height: ${heightCm}cm;
  padding: 0.9cm 1cm;
  display: flex;
  flex-direction: column;
  background: var(--black);
  background-image:
    radial-gradient(ellipse 80% 55% at 15% -5%, rgba(224, 38, 28, 0.18), transparent 60%),
    radial-gradient(ellipse 70% 45% at 90% 5%, rgba(255, 122, 26, 0.12), transparent 60%);
  color: var(--cream);
  font-family: 'Work Sans', Helvetica, Arial, sans-serif;
}

.page header {
  text-align: center;
  padding-bottom: 0.9rem;
  flex-shrink: 0;
}

.brand-eyebrow {
  font-family: 'Oswald', 'Arial Narrow', Arial, sans-serif;
  letter-spacing: 0.3em;
  font-size: 0.7rem;
  color: var(--flame-orange);
  font-weight: 600;
  margin-bottom: 0.25rem;
}

h1.logo {
  font-family: 'Bebas Neue', 'Arial Narrow', Impact, sans-serif;
  font-size: 2.875rem;
  line-height: 1;
  letter-spacing: 0.04em;
  background: linear-gradient(180deg, #fff2e0 0%, var(--flame-orange) 55%, var(--ember-red) 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  color: transparent;
}

.logo-sub {
  font-family: 'Oswald', 'Arial Narrow', Arial, sans-serif;
  font-size: 0.625rem;
  letter-spacing: 0.25em;
  color: var(--smoke);
  margin-top: 0.15rem;
}

.flame-divider {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.625rem;
  margin: 0.65rem auto 0;
  max-width: min(16rem, 70%);
}

.flame-divider .bar {
  height: 1.5px;
  flex: 1;
  background: linear-gradient(90deg, transparent, var(--ember-red));
}

.flame-divider .bar.right {
  background: linear-gradient(90deg, var(--ember-red), transparent);
}

.menu-grid {
  flex: 1;
  display: grid;
  grid-template-columns: 1fr 1fr;
  column-gap: 2.125rem;
  row-gap: 0.25rem;
  align-content: start;
  min-height: 0;
}

section.category {
  break-inside: avoid;
  margin-bottom: 1.25rem;
}

section.category:last-child {
  margin-bottom: 0;
}

.cat-title {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 0.5rem 0.625rem;
  margin-bottom: 0.75rem;
  padding-bottom: 0.45rem;
  border-bottom: 1px solid var(--line);
}

.cat-title h2 {
  font-family: 'Oswald', 'Arial Narrow', Arial, sans-serif;
  font-weight: 700;
  font-size: 1.125rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--cream);
}

.cat-title h2 span {
  color: var(--flame-orange);
}

.cat-title .count {
  font-family: 'Oswald', 'Arial Narrow', Arial, sans-serif;
  font-size: 0.625rem;
  color: var(--smoke);
  letter-spacing: 0.04em;
  margin-left: auto;
}

.item {
  display: flex;
  gap: 0.75rem;
  padding: 0.5rem 0;
  border-bottom: 1px dashed var(--line);
}

.item:last-child {
  border-bottom: none;
}

.photo-box {
  flex: 0 0 3rem;
  width: 3rem;
  height: 3rem;
  border-radius: 0.5rem;
  border: 1.4px dashed #5a4136;
  background: linear-gradient(145deg, rgba(255, 122, 26, 0.06), rgba(224, 38, 28, 0.03));
  display: flex;
  align-items: center;
  justify-content: center;
  color: #5a4136;
  overflow: hidden;
}

.photo-box.has-image {
  border-style: solid;
  border-color: #5a4136;
  background: #1a1210;
}

.photo-box img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.photo-box svg {
  width: 45%;
  height: 45%;
  opacity: 0.7;
}

.item-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.item-top {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 0.5rem;
}

.item-name {
  font-family: 'Oswald', 'Arial Narrow', Arial, sans-serif;
  font-weight: 600;
  font-size: 0.8125rem;
  color: var(--cream);
  overflow-wrap: break-word;
}

.item-price {
  font-family: 'Oswald', 'Arial Narrow', Arial, sans-serif;
  font-weight: 700;
  font-size: 0.75rem;
  color: var(--flame-orange);
  white-space: nowrap;
  flex-shrink: 0;
}

.item-desc {
  font-size: 0.625rem;
  color: var(--smoke);
  margin-top: 0.2rem;
  line-height: 1.4;
}

.item.no-photo {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.4rem 0;
}

.item.no-photo .item-name {
  font-size: 0.78rem;
}

.end-flame {
  text-align: center;
  margin-top: 1rem;
  color: var(--line);
  font-family: 'Oswald', 'Arial Narrow', Arial, sans-serif;
  letter-spacing: 0.25em;
  font-size: 0.625rem;
  flex-shrink: 0;
}

.end-flame .accent {
  color: var(--ember-red);
}

.menu-empty,
.category-empty {
  font-size: 0.8rem;
  color: var(--smoke);
  padding: 0.5rem 0;
}

.menu-empty {
  grid-column: 1 / -1;
  text-align: center;
  padding: 2rem 1rem;
}
`.trim();
  }

  function buildDocument(data, widthCm, heightCm) {
    const mount = document.createElement('div');
    mount.innerHTML = buildMenuShell();
    renderMenu(data, mount);

    const pageHtml = mount.querySelector('.page')?.outerHTML || '';
    const css = buildExportCss(widthCm, heightCm);
    const w = formatLabel(widthCm);
    const h = formatLabel(heightCm);

    return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Cardápio ${w}×${h} cm</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Oswald:wght@400;600;700&family=Work+Sans:wght@400;500;600&display=swap" rel="stylesheet">
  <style>
${css}
  </style>
</head>
<body>
${pageHtml}
</body>
</html>
`;
  }

  function downloadHtml(data, widthCm, heightCm) {
    const html = buildDocument(data, widthCm, heightCm);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const w = formatLabel(widthCm);
    const h = formatLabel(heightCm);
    a.href = url;
    a.download = `cardapio-${w}x${h}cm.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  return {
    downloadHtml,
    buildDocument,
  };
})();
