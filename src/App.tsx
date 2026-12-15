import React, { useState, useEffect } from 'react';
import { dbService } from './database';
import { Product, Order, Review } from './types';
import ProductCard from './components/ProductCard';
import ProductDetailModal from './components/ProductDetailModal';
import CartPanel from './components/CartPanel';
import { ShoppingBag, Search, SlidersHorizontal, Info, Layers, Compass, HelpCircle, ShieldCheck } from 'lucide-react';

export default function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cart, setCart] = useState<{ product: Product; quantity: number }[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [cartError, setCartError] = useState<string>('');

  useEffect(() => {
    // Initialise and set page titles
    document.title = 'AESTHET. METRIC THREADS & CO. — Ready-To-Wear';
    dbService.init();
    
    // Read starting database records
    setProducts(dbService.getProducts());
    setOrders(dbService.getOrders());
    setReviews(dbService.getReviews());

    // Subscribe to any changes occurring in our emulated backend
    const unsubscribe = dbService.subscribe(() => {
      setProducts(dbService.getProducts());
      setOrders(dbService.getOrders());
      setReviews(dbService.getReviews());
    });

    return () => unsubscribe();
  }, []);

  // Sync cart prices and quantities with DB tables.
  useEffect(() => {
    if (cart.length === 0) return;
    
    const freshProducts = dbService.getProducts();
    setCart(prevCart => {
      const updated = prevCart.map(item => {
        const dbProduct = freshProducts.find(p => p.id === item.product.id);
        if (!dbProduct) return null; // Deleted from db
        
        // Pin quantity to updated stock if stock reduced below current cart count
        const newQty = Math.min(item.quantity, dbProduct.stock);
        return {
          product: dbProduct,
          quantity: newQty
        };
      }).filter((item): item is { product: Product; quantity: number } => item !== null && item.quantity > 0);
      
      return updated;
    });
  }, [products]);

  // Categories list extracted from initial data
  const categories = ['All', 'Outerwear', 'T-Shirts', 'Bottoms', 'Shirts', 'Footwear', 'Accessories'];

  // Filter products by tag and search inputs
  const filteredProducts = products.filter(product => {
    const matchesCategory = selectedCategory === 'All' || product.category.toLowerCase() === selectedCategory.toLowerCase();
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          product.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          product.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Shopping Cart Handlers
  const handleAddToCart = (product: Product) => {
    setCartError('');
    
    // Retain latest snapshot
    const latestProducts = dbService.getProducts();
    const dbProduct = latestProducts.find(p => p.id === product.id);
    
    if (!dbProduct) {
      setCartError('This item is no longer available in the catalogue.');
      return;
    }

    if (dbProduct.stock <= 0) {
      setCartError(`Sorry, "${product.name}" is completely out of stock.`);
      return;
    }

    setCart(prevCart => {
      const existingIndex = prevCart.findIndex(item => item.product.id === product.id);
      
      if (existingIndex > -1) {
        const currentQty = prevCart[existingIndex].quantity;
        if (currentQty >= dbProduct.stock) {
          setCartError(`Limit reached. Only ${dbProduct.stock} items of "${product.name}" are available in our warehouse.`);
          return prevCart;
        }
        const updated = [...prevCart];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: currentQty + 1
        };
        return updated;
      } else {
        return [...prevCart, { product: dbProduct, quantity: 1 }];
      }
    });
  };

  const handleUpdateQuantity = (productId: number, delta: number) => {
    setCartError('');
    const latestProducts = dbService.getProducts();
    const dbProduct = latestProducts.find(p => p.id === productId);

    if (!dbProduct) return;

    setCart(prevCart => {
      return prevCart.map(item => {
        if (item.product.id === productId) {
          const targetQty = item.quantity + delta;
          if (targetQty <= 0) return null; // deletes
          
          if (targetQty > dbProduct.stock) {
            setCartError(`Maximum available stock reached (${dbProduct.stock} items).`);
            return item;
          }
          return { ...item, quantity: targetQty };
        }
        return item;
      }).filter((item): item is { product: Product; quantity: number } => item !== null);
    });
  };

  const handleRemoveItem = (productId: number) => {
    setCart(prevCart => prevCart.filter(item => item.product.id !== productId));
  };

  const handleClearCart = () => {
    setCart([]);
  };

  return (
    <div className="min-h-screen flex flex-col md:h-screen md:overflow-hidden bg-[#fafafa] selection:bg-gray-200 font-sans leading-relaxed text-gray-900 p-0 md:p-0 gap-0">
      
      {/* Structural Minimalist Header Section */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white py-3 px-6 border-b border-gray-100 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-black flex items-center justify-center text-white select-none font-black text-sm font-sans tracking-widest shrink-0">
            M
          </div>
          <div className="flex flex-col">
            <h1 className="text-base font-black tracking-widest text-gray-900 uppercase">
              AESTHET. METRIC THREADS & CO.
            </h1>
            <p className="text-xs text-gray-400 font-light tracking-wide">
              Contemporary ready-to-wear silhouettes and premium textiles.
            </p>
          </div>
        </div>
      </header>

      {/* Main Split Layout workspace */}
      <main className="flex-1 grid grid-cols-1 md:grid-cols-12 gap-0 md:overflow-hidden min-h-0">
        
        {/* Left Column (SPAN 8): Storefront fashion grid */}
        <div id="catalog-canvas" className="md:col-span-8 lg:col-span-8 flex flex-col h-auto md:h-full md:overflow-hidden bg-white border-r border-gray-100 relative">
          
          {/* Catalog Controls Header */}
          <div className="py-3 px-6 border-b border-gray-100 bg-white flex flex-col gap-2.5 shrink-0">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-3.5 h-3.5 text-gray-400" />
                <h2 className="text-[10px] font-sans font-bold uppercase text-gray-900 tracking-widest">RETAIL COLLECTION CATALOGUE</h2>
                <span className="text-[10px] font-mono text-gray-400">({filteredProducts.length} items)</span>
              </div>

              {/* Minimal search input */}
              <div className="relative flex items-center w-full md:w-64">
                <Search className="absolute left-3 w-3.5 h-3.5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search outerwear, material, shirts..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-white border border-gray-200 text-[11px] py-1.5 pl-9 pr-3 text-gray-900 font-sans outline-none focus:border-black transition"
                />
              </div>
            </div>

            {/* Scrolling categories menu */}
            <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap scrollbar-none">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`cursor-pointer px-3.5 py-1.5 text-[9px] font-sans font-bold uppercase tracking-widest transition border ${
                    selectedCategory === cat
                      ? 'bg-black border-black text-white'
                      : 'bg-white border-gray-200 text-gray-400 hover:text-black hover:border-black'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Cart Error Notifications */}
          {cartError && (
            <div className="mx-6 mt-4 bg-gray-50 text-gray-800 border border-gray-200/80 p-3 flex items-center gap-2.5 text-xs font-sans animate-in slide-in-from-top-2 duration-150">
              <Info className="w-4 h-4 shrink-0 text-gray-550" />
              <span className="font-light">{cartError}</span>
              <button 
                onClick={() => setCartError('')}
                className="ml-auto text-gray-400 hover:text-black font-bold px-1.5"
              >
                ×
              </button>
            </div>
          )}

          {/* Product Cards Scroll Area */}
          <div className="flex-1 md:overflow-y-auto p-6 min-h-0 bg-neutral-50/50" style={{ scrollbarWidth: 'thin' }}>
            {filteredProducts.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-center py-24 gap-4 text-gray-400 bg-white border border-dashed border-gray-200 p-8">
                <Layers className="w-10 h-10 text-gray-300 mb-1" />
                <p className="font-sans text-xs uppercase tracking-wider font-semibold text-gray-500">No items match the search filters</p>
                <p className="text-xs text-gray-400 max-w-sm font-sans font-light leading-relaxed">
                  Try clearing your search query or selecting a different apparel category above to view our curated garments.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {filteredProducts.map((p) => {
                  const cartItem = cart.find(item => item.product.id === p.id);
                  const cartQuantity = cartItem ? cartItem.quantity : 0;
                  return (
                    <ProductCard
                      key={p.id}
                      product={p}
                      cartQuantity={cartQuantity}
                      onAddToCart={handleAddToCart}
                      onViewDetails={(prod) => setSelectedProduct(prod)}
                    />
                  );
                })}
              </div>
            )}
          </div>

          {/* Footer visual indicators */}
          <div className="p-4 bg-white border-t border-gray-100 flex items-center justify-between text-[10px] text-gray-400 tracking-widest shrink-0 select-none">
            <span>© 2026 AESTHET. METRIC THREADS & CO. ALL RIGHTS RESERVED.</span>
            <span className="flex items-center gap-2 font-sans font-semibold">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
              <span>FREE EXPRESS GLOBAL SHIPPING ON ALL ORDERS</span>
            </span>
          </div>

        </div>

        {/* Right Column (SPAN 4): Elegant Shopping bag and purchase log */}
        <div className="md:col-span-4 lg:col-span-4 flex flex-col h-auto md:h-full md:overflow-hidden">
          <div className="flex-1 min-h-0 flex flex-col bg-white overflow-hidden">
            <CartPanel
              cart={cart}
              onUpdateQuantity={handleUpdateQuantity}
              onRemoveItem={handleRemoveItem}
              onClearCart={handleClearCart}
              onCheckoutSuccess={() => {
                // Keep catalog elements fresh
                setProducts(dbService.getProducts());
              }}
            />
          </div>
        </div>

      </main>

      {/* Product reviews / details modal drawers */}
      {selectedProduct && (() => {
        const cartItem = cart.find(item => item.product.id === selectedProduct.id);
        const cartQuantity = cartItem ? cartItem.quantity : 0;
        return (
          <ProductDetailModal
            product={selectedProduct}
            cartQuantity={cartQuantity}
            onClose={() => setSelectedProduct(null)}
            onAddToCart={handleAddToCart}
            onAddReviewCallback={() => {
              setReviews(dbService.getReviews());
            }}
          />
        );
      })()}

    </div>
  );
}
