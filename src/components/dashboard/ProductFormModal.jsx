import React, { useState, useEffect, useRef, useCallback } from 'react';
import Button from '../ui/Button';
import api from '../../services/api';

// ─── Constants ────────────────────────────────────────────────────────────────
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

const PRESETS = [
  { label: 'Rice',     value: '/product_rice.png' },
  { label: 'Tomatoes', value: '/product_tomatoes.png' },
  { label: 'Catfish',  value: '/product_catfish.png' },
  { label: 'Yam',      value: '/product_yam.png' },
];

const CATEGORY_OPTIONS = ['Vegetables', 'Meat & Fish', 'Fruits', 'Honey & Spices', 'Dairy & Eggs', 'Tubers & Grains', 'Oil'];

// ─── UploadZone ───────────────────────────────────────────────────────────────
const UploadZone = ({ value, onChange }) => {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [showPresets, setShowPresets] = useState(false);
  const [failedFile, setFailedFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);

  const isDataUrl = value?.startsWith('data:');

  const processFile = useCallback(async (file, isRetry = false) => {
    setUploadError('');
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setUploadError('Only JPEG, PNG, or WebP images are supported.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setUploadError('File size exceeds 5 MB limit.');
      return;
    }

    setIsUploading(true);

    // Try to upload via API; fall back to local data URL on failure
    try {
      const result = await api.uploads.productImage(file);
      if (result && result.url) {
        onChange(result.url);
        setFailedFile(null);
        setIsUploading(false);
        return;
      }
    } catch {
      // Upload failed — store file for retry
      if (!isRetry) setFailedFile(file);
      setIsUploading(false);
      return;
    }

    // Fallback: read as data URL
    const reader = new FileReader();
    reader.onload = (e) => { onChange(e.target.result); setFailedFile(null); setIsUploading(false); };
    reader.readAsDataURL(file);
  }, [onChange]);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  }, [processFile]);

  const handleDragOver = (e) => { e.preventDefault(); setIsDragging(true); };
  const handleDragLeave = () => setIsDragging(false);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
    e.target.value = '';
  };

  const handleClear = () => {
    onChange(PRESETS[0].value);
    setUploadError('');
    setShowPresets(false);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <label className="font-body font-bold text-sm text-on-surface">Product Image</label>
        <button
          type="button"
          onClick={() => setShowPresets((s) => !s)}
          className="font-body text-xs text-primary font-bold hover:underline cursor-pointer"
        >
          {showPresets ? 'Hide presets' : 'Use a preset instead'}
        </button>
      </div>

      {showPresets && (
        <div className="grid grid-cols-4 gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.value}
              type="button"
              onClick={() => { onChange(p.value); setShowPresets(false); setUploadError(''); }}
              className={`rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${value === p.value ? 'border-primary shadow-md' : 'border-transparent hover:border-outline-variant'}`}
            >
              <img src={p.value} alt={p.label} className="w-full h-16 object-cover" />
              <span className="block text-[10px] font-bold text-center text-on-surface-variant py-1 leading-tight">{p.label}</span>
            </button>
          ))}
        </div>
      )}

      {!showPresets && (
        <>
          {isDataUrl ? (
            <div className="relative rounded-2xl overflow-hidden border border-outline-variant/40 bg-background/30">
              <img src={value} alt="Product preview" className="w-full h-48 object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent pointer-events-none" />
              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                <span className="font-body text-xs font-bold text-white/90">✓ Image uploaded</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    className="px-3 py-1.5 rounded-lg bg-white/20 hover:bg-white/30 text-white text-xs font-bold transition-all cursor-pointer backdrop-blur-sm"
                  >Replace</button>
                  <button
                    type="button"
                    onClick={handleClear}
                    className="px-3 py-1.5 rounded-lg bg-error/80 hover:bg-error text-white text-xs font-bold transition-all cursor-pointer"
                  >Remove</button>
                </div>
              </div>
            </div>
          ) : (
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onClick={() => inputRef.current?.click()}
              className={`relative flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-8 cursor-pointer transition-all duration-200 ${isDragging ? 'border-primary bg-primary/5 scale-[1.01]' : 'border-outline-variant/60 bg-background/30 hover:border-primary/50 hover:bg-primary/[0.03]'}`}
            >
              {value && !isDataUrl && (
                <img src={value} alt="Current preset" className="w-14 h-14 rounded-xl object-cover opacity-50" />
              )}
              <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${isDragging ? 'bg-primary/20' : 'bg-surface-container'}`}>
                <svg className={`w-6 h-6 transition-colors ${isDragging ? 'text-primary' : 'text-on-surface-variant'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="17 8 12 3 7 8" />
                  <line x1="12" y1="3" x2="12" y2="15" />
                </svg>
              </div>
              <div className="text-center select-none">
                <p className={`font-body text-sm font-bold transition-colors ${isDragging ? 'text-primary' : 'text-on-surface'}`}>
                  {isDragging ? 'Drop your image here' : 'Upload product photo'}
                </p>
                <p className="font-body text-xs text-on-surface-variant mt-1">
                  Drag & drop or <span className="text-primary font-bold">browse</span> · JPEG, PNG, WebP · Max 5 MB
                </p>
              </div>
            </div>
          )}

          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={handleFileChange}
            id="product-image-upload"
            aria-label="Upload product image"
          />

          {uploadError && (
            <p className="font-body text-xs font-bold text-error">{uploadError}</p>
          )}

          {failedFile && !isDataUrl && (
            <div className="flex items-center gap-3 p-3 rounded-xl bg-error/5 border border-error/20">
              <p className="font-body text-xs text-on-surface-variant flex-1">Server upload failed. Image saved locally.</p>
              <button
                type="button"
                onClick={() => { processFile(failedFile, true); }}
                disabled={isUploading}
                className="px-4 py-2 rounded-lg bg-error text-white text-xs font-bold hover:bg-error/90 transition-all cursor-pointer disabled:opacity-50"
              >
                {isUploading ? 'Retrying...' : 'Retry Upload'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

// ─── ProductFormModal ─────────────────────────────────────────────────────────
const ProductFormModal = ({ isOpen, onClose, product, onSubmit }) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Vegetables');
  const [location, setLocation] = useState('Ogun State');
  const [priceValue, setPriceValue] = useState('');
  const [stock, setStock] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState(PRESETS[0].value);
  const [error, setError] = useState('');

  useEffect(() => {
    if (product) {
      setName(product.name || '');
      setCategory(product.category || 'Vegetables');
      setLocation(product.location || 'Ogun State');
      setPriceValue(product.priceValue || '');
      setStock(product.stock || product.stockValue || '');
      setDescription(product.description || '');
      setImage(product.image || product.img || PRESETS[0].value);
    } else {
      setName('');
      setCategory('Vegetables');
      setLocation('Ogun State');
      setPriceValue('');
      setStock('');
      setDescription('');
      setImage(PRESETS[0].value);
    }
    setError('');
  }, [product, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name || !priceValue || !stock || !description) {
      setError('Please fill in all required fields.');
      return;
    }

    const submittedProduct = {
      id: product?.id || `prod-${Date.now()}`,
      name,
      category,
      location,
      origin: location,
      priceValue: Number(priceValue),
      price: `\u20a6${Number(priceValue).toLocaleString()}`,
      stock: Number(stock),
      description,
      image,
      img: image,
      inSeason: true,
      status: Number(stock) === 0 ? 'Out of Stock' : Number(stock) < 50 ? 'Low Stock' : 'Active',
    };

    onSubmit(submittedProduct);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-primary/40 backdrop-blur-sm" onClick={onClose} />

      <div className="relative bg-white w-full max-w-lg rounded-3xl overflow-hidden shadow-level-3 border border-outline-variant/30 z-10 animate-in zoom-in-95 duration-300 max-h-[90vh] overflow-y-auto no-scrollbar">

        <div className="flex justify-between items-center px-6 py-5 border-b border-outline-variant bg-primary text-white">
          <h2 className="font-display font-bold text-lg tracking-tight">
            {product ? 'Edit Product' : 'Add New Product'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-white/60 hover:text-white transition-colors cursor-pointer"
            aria-label="Close form"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 md:p-8 flex flex-col gap-5 text-left">

          <div className="flex flex-col gap-1.5">
            <label className="font-body font-bold text-sm text-on-surface">Product Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Yellow Garri"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-background/50 font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20 transition-all"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="font-body font-bold text-sm text-on-surface">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-background/50 font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20 transition-all cursor-pointer"
              >
                {CATEGORY_OPTIONS.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="font-body font-bold text-sm text-on-surface">Origin Location</label>
              <input
                type="text"
                required
                placeholder="e.g. Edo State"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-background/50 font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20 transition-all"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="font-body font-bold text-sm text-on-surface">Price per kg (\u20a6) *</label>
              <input
                type="number"
                required
                placeholder="e.g. 500"
                value={priceValue}
                onChange={(e) => setPriceValue(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-background/50 font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20 transition-all"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="font-body font-bold text-sm text-on-surface">Initial Stock (kg) *</label>
              <input
                type="number"
                required
                placeholder="e.g. 150"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-background/50 font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20 transition-all"
              />
            </div>
          </div>

          <UploadZone value={image} onChange={setImage} />

          <div className="flex flex-col gap-1.5">
            <label className="font-body font-bold text-sm text-on-surface">Product Description *</label>
            <textarea
              required
              placeholder="Provide a detailed description of the crop quality, harvest date, and soil description..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-background/50 font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20 transition-all min-h-[100px] resize-none"
            />
          </div>

          {error && (
            <p className="text-error font-body text-xs font-bold text-center">{error}</p>
          )}

          <div className="flex justify-end gap-3 pt-4 border-t border-outline-variant/30">
            <Button type="button" variant="ghost" size="md" onClick={onClose} className="font-bold cursor-pointer">
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="md" className="font-bold cursor-pointer">
              {product ? 'Save Changes' : 'Create Product'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProductFormModal;
