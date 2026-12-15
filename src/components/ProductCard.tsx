import React from 'react';
import { Product } from '../types';
import { ShoppingCart, AlertTriangle, Eye } from 'lucide-react';

interface ProductCardProps {
  key?: React.Key | number;
  product: Product;
  cartQuantity?: number;
  onAddToCart: (product: Product) => void;
  onViewDetails: (product: Product) => void;
}

export default function ProductCard({ product, cartQuantity = 0, onAddToCart, onViewDetails }: ProductCardProps) {
  const effectiveStock = Math.max(0, product.stock - cartQuantity);
  const isOutOfStock = effectiveStock <= 0;

  return (
    <div 
      id={`product-card-${product.id}`} 
      className="group bg-white border border-gray-100 rounded-none overflow-hidden transition-all duration-500 flex flex-col relative h-[480px] hover:shadow-lg hover:border-gray-300 hover:-translate-y-1"
    >
      {/* Product Image Stage */}
      <div className="relative w-full h-[310px] overflow-hidden bg-gray-50 shrink-0">
        <img 
          src={product.image_url} 
          alt={product.name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
        />
        
        {/* Category Label Overlay */}
        <span className="absolute top-3 left-3 bg-white/95 backdrop-blur-sm text-gray-955 font-sans font-black text-[9px] px-3 py-1.5 rounded-none border border-gray-150 uppercase tracking-widest shadow-sm">
          {product.category}
        </span>

        {/* Stock Status Badge */}
        {isOutOfStock ? (
          <span className="absolute top-3 right-3 bg-black text-white font-sans font-bold text-[9px] px-3 py-1.5 rounded-none uppercase tracking-widest flex items-center gap-1 shadow-sm">
            <AlertTriangle className="w-3 h-3" />
            <span>SOLDOUT</span>
          </span>
        ) : effectiveStock <= 5 ? (
          <span className="absolute top-3 right-3 bg-amber-500 text-white font-sans font-bold text-[9px] px-3 py-1.5 rounded-none uppercase tracking-widest shadow-sm">
            ONLY {effectiveStock} LEFT
          </span>
        ) : (
          <span className="absolute top-3 right-3 bg-white/95 backdrop-blur-sm text-emerald-750 border border-emerald-100 font-sans font-bold text-[9px] px-3 py-1.5 rounded-none uppercase tracking-widest shadow-sm">
            {effectiveStock} AVAILABLE
          </span>
        )}

        {/* Cover Action Overlays (Hover-triggered eye) */}
        <div className="absolute inset-0 bg-black/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
          <button
            onClick={() => onViewDetails(product)}
            className="px-6 py-3 bg-black hover:bg-neutral-900 text-white text-[11px] font-bold uppercase tracking-widest flex items-center gap-2 border border-black shadow-lg transition duration-200 rounded-none cursor-pointer"
          >
            <Eye className="w-4 h-4" />
            <span>View Details</span>
          </button>
        </div>
      </div>

      {/* Product Information */}
      <div className="p-5 flex-1 flex flex-col justify-between bg-white border-t border-gray-50">
        <div className="flex flex-col gap-2">
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-sans font-black text-sm text-gray-900 tracking-wider uppercase group-hover:text-black line-clamp-1">
              {product.name}
            </h3>
            <span className="font-mono text-sm font-black text-gray-955 shrink-0 select-all">
              ${Number(product.price).toFixed(2)}
            </span>
          </div>
          <p className="text-gray-400 text-xs line-clamp-2 leading-relaxed font-light">
            {product.description}
          </p>
        </div>

        {/* Minimalist Footer Row */}
        <div className="flex items-center justify-between border-t border-gray-100/80 pt-3.5 mt-auto shrink-0">
          <span className="font-sans text-[9px] text-gray-400 uppercase tracking-widest">
            SKU: <span className="font-bold text-gray-600">AMT-0{product.id}</span>
          </span>
          
          <button
            onClick={() => onAddToCart(product)}
            disabled={isOutOfStock}
            className={`cursor-pointer px-4.5 py-2.5 font-sans font-black text-[10px] uppercase tracking-widest transition duration-200 flex items-center gap-1.5 rounded-none border ${
              isOutOfStock 
                ? 'bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed'
                : 'bg-black border-black text-white hover:bg-neutral-800'
            }`}
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            <span>{isOutOfStock ? 'Sold out' : 'Add to bag'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
