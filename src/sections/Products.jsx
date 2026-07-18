import React, { useEffect, useState } from 'react';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Tag from '../components/ui/Tag';
import ErrorState from '../components/ui/ErrorState';
import { useReveal } from '../hooks/useReveal';
import useProductStore from '../stores/useProductStore';

const Products = () => {
  const { ref, isVisible } = useReveal();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const products = useProductStore((s) => s.products);
  const loading = useProductStore((s) => s.loading);
  const error = useProductStore((s) => s.error);
  const fetchProducts = useProductStore((s) => s.fetchProducts);
  const categoryFilters = useProductStore((s) => s.CATEGORY_FILTERS);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const filtered = selectedCategory === 'All'
    ? products
    : products.filter((p) => p.category === selectedCategory);
  const displayProducts = filtered.slice(0, 4);

  return (
    <section id="products" className="bg-background py-24 md:py-32 px-6 relative z-20">
      <div className="max-w-container-max mx-auto" ref={ref}>
        <div 
          className={`flex justify-between items-end flex-wrap gap-8 mb-16 transition-all duration-1000 ease-out ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}
        >
          <div className="max-w-xl">
            <Badge variant="green" className="font-bold">Fresh Inventory</Badge>
            <h2 className="font-display font-bold text-[clamp(32px,4.5vw,60px)] text-on-surface mt-4 mb-4 leading-[1.02] tracking-tighter">
              What's available<br/>this week.
            </h2>
            <p className="font-body font-medium text-lg text-on-surface-variant">Real-time supply from our partner farms across Nigeria.</p>
          </div>
          <Button variant="ghost" size="md" href="/signup" className="hidden sm:inline-flex">View All Products</Button>
        </div>

        <div 
          className={`flex gap-3 flex-wrap mb-12 transition-all duration-1000 delay-150 ease-out ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}
        >
          {categoryFilters.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`font-body text-sm rounded-full px-6 py-2.5 cursor-pointer transition-all duration-300 focus-visible:ring-2 focus-visible:ring-secondary-container focus-visible:ring-offset-2 outline-none min-h-[44px] active:scale-95 ${
                selectedCategory === cat
                  ? 'bg-primary text-on-primary font-bold shadow-md'
                  : 'bg-surface-container-low text-on-surface-variant border border-outline-variant/30 font-bold hover:bg-surface-container-high hover:scale-105'
              }`}
            >
              {cat === 'All' ? 'All Items' : cat}
            </button>
          ))}
        </div>

        {error ? (
          <ErrorState variant="server" message={error} onRetry={fetchProducts} />
        ) : loading && displayProducts.length === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-surface-container-lowest rounded-3xl overflow-hidden shadow-level-1">
                <div className="aspect-square w-full bg-surface-container animate-pulse" />
                <div className="p-6 flex flex-col gap-3">
                  <div className="h-4 w-16 bg-surface-container rounded-full animate-pulse" />
                  <div className="h-5 w-32 bg-surface-container rounded-lg animate-pulse" />
                  <div className="h-3 w-24 bg-surface-container rounded-lg animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : (
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
          {displayProducts.map((product, idx) => (
            <li 
              key={product.id} 
              className={`bg-surface-container-lowest rounded-3xl overflow-hidden shadow-level-1 hover:shadow-level-2 hover:-translate-y-2 hover:scale-[1.02] transition-all duration-500 ease-out outline-none focus-within:ring-2 focus-within:ring-secondary-container focus-within:ring-offset-2 cursor-pointer flex flex-col group ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}
              style={{ transitionDelay: `${idx * 100 + 300}ms` }}
              tabIndex={0}
            >
              <div className="aspect-square w-full bg-surface-container relative overflow-hidden">
                <img src={product.image || '/product_rice.png'} alt={product.name} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
              </div>
              <div className="p-6 flex flex-col flex-1">
                <div className="mb-3"><Tag className="font-bold">{product.category}</Tag></div>
                <h3 className="font-display font-bold text-xl text-on-surface tracking-tight leading-tight group-hover:text-primary transition-colors">{product.name}</h3>
                <p className="font-body text-xs font-bold text-on-surface-variant mt-1.5 mb-6 opacity-70 uppercase tracking-wider">{product.location}</p>
                <div className="flex items-center justify-between mt-auto pt-4 border-t border-outline-variant/20">
                  <span className="font-display font-bold text-2xl text-primary">
                    {product.price}<span className="font-body font-medium text-xs text-on-surface-variant ml-0.5 opacity-60">/kg</span>
                  </span>
                </div>
              </div>
            </li>
          ))}
        </ul>
        )}

        <div 
          className={`mt-16 text-center transition-all duration-1000 delay-700 ease-out ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}
        >
          <p className="font-body text-sm font-bold text-on-surface-variant mb-6 opacity-80 uppercase tracking-widest">Prices update weekly based on farm supply.</p>
          <Button variant="primary" size="lg" href="/signup" className="!px-12">Browse Full Catalogue</Button>
        </div>
      </div>
    </section>
  );
};

export default Products;
