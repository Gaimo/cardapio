/**
 * Dados iniciais do cardápio e utilitários de estado.
 */

function createId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

function createDefaultMenu() {
  return {
    brand: {
      eyebrow: 'SABOR NA BRASA',
      title: 'CARDÁPIO',
      subtitle: 'HAMBURGUERIA',
      footer: 'FEITO NA BRASA',
    },
    categories: [
      {
        id: createId(),
        title: 'Hambúrguer',
        titleAccent: 'Tradicional',
        items: [
          {
            id: createId(),
            name: 'Clássico da Casa',
            price: 'R$ 28,90',
            description: 'Pão, blend 160g, queijo, alface e molho da casa',
            showPhoto: true,
            image: null,
          },
          {
            id: createId(),
            name: 'Bacon Crocante',
            price: 'R$ 32,90',
            description: 'Blend 160g, bacon, cheddar e cebola crispy',
            showPhoto: true,
            image: null,
          },
        ],
      },
      {
        id: createId(),
        title: 'Hambúrguer',
        titleAccent: 'Artesanal',
        items: [
          {
            id: createId(),
            name: 'Brasa Especial',
            price: 'R$ 36,90',
            description: 'Blend 180g, queijo gouda, rúcula e maionese defumada',
            showPhoto: true,
            image: null,
          },
        ],
      },
      {
        id: createId(),
        title: 'Combos',
        titleAccent: '',
        items: [
          {
            id: createId(),
            name: 'Combo Clássico',
            price: 'R$ 42,90',
            description: 'Hambúrguer + batata + refrigerante',
            showPhoto: true,
            image: null,
          },
        ],
      },
      {
        id: createId(),
        title: 'Bebidas',
        titleAccent: '',
        items: [
          {
            id: createId(),
            name: 'Refrigerante lata',
            price: 'R$ 7,00',
            description: '',
            showPhoto: false,
            image: null,
          },
          {
            id: createId(),
            name: 'Suco natural 500ml',
            price: 'R$ 12,00',
            description: '',
            showPhoto: false,
            image: null,
          },
        ],
      },
    ],
  };
}

const STORAGE_KEY = 'cardapio-editor-v1';

function loadMenuState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultMenu();
    const parsed = JSON.parse(raw);
    if (!parsed?.brand || !Array.isArray(parsed.categories)) {
      return createDefaultMenu();
    }
    return parsed;
  } catch {
    return createDefaultMenu();
  }
}

function saveMenuState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('Não foi possível salvar no localStorage (limite de imagens?):', err);
  }
}
