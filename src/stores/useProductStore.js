/**
 * useProductStore — Products, Search, Filtering & Categories
 *
 * Extracts product-related state from CustomerContext.
 * Includes fetch, filter/sort logic, selected product for modal,
 * and per-product quantity adjustments for the browse page.
 */
import { create } from 'zustand';
import api from '../services/api';

const useProductStore = create((set, get) => ({
  // ── Raw products from API ──────────────────────────────────────────────
  products: [],

  // ── Per-product quantities (for BrowseTab +/- buttons) ─────────────────
  productQuantities: {},

  // ── Search & Filter State ──────────────────────────────────────────────
  selectedCategory: 'All',
  searchQuery: '',
  sortType: 'default',
  minPrice: '',
  maxPrice: '',
  selectedLocation: 'All',
  autoFocusSearch: false,

  // ── Product Details Modal ──────────────────────────────────────────────
  selectedProduct: null,
  modalQuantity: 1,

  // ── Derived ────────────────────────────────────────────────────────────
  CATEGORY_FILTERS: ['All'],

  // ── Loading ────────────────────────────────────────────────────────────
  loading: false,
  error: null,

  // ── Computed / Derived values ──────────────────────────────────────────

  /** Filtered and sorted products based on current search/filter state */
  getFilteredProducts: () => {
    const { products, selectedCategory, searchQuery, minPrice, maxPrice, selectedLocation, sortType } = get();
    return products
      .filter((product) => {
        const matchesCategory = selectedCategory === 'All' || (product.category && product.category === selectedCategory);
        const matchesSearch = `${product.name || ''} ${product.location || ''}`.toLowerCase().includes(searchQuery.trim().toLowerCase());
        const minVal = Number(minPrice);
        const maxVal = Number(maxPrice);
        const matchesMinPrice = minPrice === '' || (!isNaN(minVal) && product.priceValue >= minVal);
        const matchesMaxPrice = maxPrice === '' || (!isNaN(maxVal) && product.priceValue <= maxVal);
        const matchesLocation = selectedLocation === 'All' || product.location === selectedLocation;
        return matchesCategory && matchesSearch && matchesMinPrice && matchesMaxPrice && matchesLocation;
      })
      .sort((a, b) => {
        if (sortType === 'price-asc') return a.priceValue - b.priceValue;
        if (sortType === 'price-desc') return b.priceValue - a.priceValue;
        if (sortType === 'name-asc') return (a.name || '').localeCompare(b.name || '');
        return 0;
      });
  },

  // ── Actions ────────────────────────────────────────────────────────────

  /** Fetch all products from API and map them */
  fetchProducts: async () => {
    set({ loading: true, error: null });
    try {
      const data = await api.products.list({ status: 'Approved', in_stock: true });
      if (Array.isArray(data)) {
        const mapped = data.filter((p) => p.status === 'Approved' && Number(p.stock) > 0).map((p) => ({
          id: p.id,
          name: p.name,
          category: p.category,
          price: p.price ? `₦${(p.price / 100).toLocaleString()}` : '',
            priceValue: p.price ? p.price / 100 : 0,
          priceKobo: p.price || 0,
          location: p.origin || '',
          inSeason: true,
          image: p.image_url || '/product_rice.png',
          description: p.description || '',
          stock: p.stock || 0,
        }));

        const cats = ['All', ...new Set(mapped.map((p) => p.category).filter(Boolean))];

        // Init product quantities
        const quantities = mapped.reduce((acc, product) => ({ ...acc, [product.id]: 1 }), {});

        set({
          products: mapped,
          CATEGORY_FILTERS: cats,
          productQuantities: quantities,
          loading: false,
        });
      } else {
        throw { detail: 'Invalid product response.' };
      }
    } catch (err) {
      set({ products: [], loading: false, error: err.detail || 'Failed to load products.' });
    }
  },

  // ── Setters ────────────────────────────────────────────────────────────
  setSelectedCategory: (category) => set({ selectedCategory: category }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setSortType: (type) => set({ sortType: type }),
  setMinPrice: (price) => set({ minPrice: price }),
  setMaxPrice: (price) => set({ maxPrice: price }),
  setSelectedLocation: (location) => set({ selectedLocation: location }),
  setAutoFocusSearch: (focus) => set({ autoFocusSearch: focus }),

  clearFilters: () => set({
    minPrice: '',
    maxPrice: '',
    selectedLocation: 'All',
    sortType: 'default',
    searchQuery: '',
    selectedCategory: 'All',
  }),

  /** Adjust per-product quantity for the browse page +/- buttons */
  adjustProductQuantity: (productId, delta) => {
    set((state) => ({
      productQuantities: {
        ...state.productQuantities,
        [productId]: Math.min(state.products.find((product) => product.id === productId)?.stock || Infinity, Math.max(1, (state.productQuantities[productId] ?? 1) + delta)),
      },
    }));
  },

  // ── Modal Actions ──────────────────────────────────────────────────────
  setSelectedProduct: (product) => set({ selectedProduct: product }),
  setModalQuantity: (qty) => set({ modalQuantity: qty }),
  adjustModalQuantity: (delta) => set((state) => ({ modalQuantity: Math.min(state.selectedProduct?.stock || Infinity, Math.max(1, state.modalQuantity + delta)) })),

  openProductDetails: (product) => {
    const { productQuantities } = get();
    set({
      selectedProduct: product,
      modalQuantity: productQuantities[product.id] ?? 1,
    });
  },

  closeProductDetails: () => set({ selectedProduct: null }),
  clearProductsError: () => set({ error: null }),
}));

export default useProductStore;
