import React, { useState, useEffect } from 'react';
import { Product, Review } from '../types';
import { dbService } from '../database';
import { X, Star, User, MessageSquare } from 'lucide-react';

interface ProductDetailModalProps {
  product: Product;
  cartQuantity?: number;
  onClose: () => void;
  onAddToCart: (product: Product) => void;
  onAddReviewCallback?: () => void; // Refresh store state
}

export default function ProductDetailModal({ product, cartQuantity = 0, onClose, onAddToCart, onAddReviewCallback }: ProductDetailModalProps) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewerName, setReviewerName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const effectiveStock = Math.max(0, product.stock - cartQuantity);

  // Fetch reviews using DB Service
  const loadReviews = () => {
    const queryStr = `SELECT * FROM reviews WHERE product_id = ${product.id};`;
    const res = dbService.query(queryStr);
    if (res.success && Array.isArray(res.data)) {
      setReviews(res.data);
    } else {
      setReviews([]);
    }
  };

  useEffect(() => {
    loadReviews();
  }, [product.id]);

  // Handle Review Insertion through SQL insert behind-the-scenes
  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewerName.trim() || !comment.trim()) {
      setErrorMsg('Please supply your name and review details.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    setSuccessMsg('');

    // Escape quotes
    const escapedName = reviewerName.replace(/'/g, "''");
    const escapedComment = comment.replace(/'/g, "''");

    const allReviews = dbService.getReviews();
    const nextId = allReviews.length > 0 ? Math.max(...allReviews.map(r => r.id)) + 1 : 1;

    const sqlQuery = `INSERT INTO reviews (id, product_id, rating, comment, reviewer_name) VALUES (${nextId}, ${product.id}, ${rating}, '${escapedComment}', '${escapedName}');`;

    setTimeout(() => {
      const res = dbService.query(sqlQuery);
      
      if (res.success) {
        setSuccessMsg('Thank you! Your feedback has been published.');
        setReviewerName('');
        setComment('');
        setRating(5);
        loadReviews(); // Refresh local reviews list
        if (onAddReviewCallback) {
          onAddReviewCallback();
        }
      } else {
        setErrorMsg(`Failed to submit review: ${res.error}`);
      }
      setSubmitting(false);
    }, 500);
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
      <div 
        id="product-detail-modal" 
        className="bg-white border border-gray-150 rounded-none w-full max-w-3xl overflow-hidden max-h-[90vh] flex flex-col md:flex-row shadow-2xl animate-in fade-in duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left Column: Image */}
        <div className="md:w-[45%] h-56 md:h-auto relative bg-gray-50 border-r border-[#ececec]">
          <img 
            src={product.image_url} 
            alt={product.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <button 
            onClick={onClose}
            className="absolute top-4 left-4 bg-white border border-gray-200 p-2 text-black hover:bg-gray-55 transition shadow-lg md:hidden rounded-none cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Right Column: Scrollable Information */}
        <div className="flex-1 p-6 md:p-8 overflow-y-auto flex flex-col gap-5 max-h-[90vh]" style={{ scrollbarWidth: 'thin' }}>
          
          {/* Header */}
          <div className="flex justify-between items-start">
            <div className="flex flex-col gap-0.5">
              <span className="text-[9px] text-gray-500 font-sans font-bold uppercase tracking-widest">{product.category}</span>
              <h2 className="text-lg font-bold text-gray-900 uppercase tracking-tight">{product.name}</h2>
            </div>
            <button 
              onClick={onClose}
              className="hidden md:flex text-gray-400 hover:text-black transition cursor-pointer"
            >
              <X className="w-5 h-5 font-light" />
            </button>
          </div>

          {/* Price & Availability details */}
          <div className="flex items-center justify-between bg-gray-50 p-4 border border-gray-150/80">
            <div>
              <span className="text-[9px] text-gray-500 uppercase font-sans font-bold tracking-widest block">PIECE PRICE</span>
              <span className="text-lg font-bold font-mono text-gray-950">${Number(product.price).toFixed(2)}</span>
            </div>
            <div className="text-right">
              <span className="text-[9px] text-gray-500 uppercase font-sans font-bold tracking-widest block">PIECE SKU / AVAILABILITY</span>
              <span className="text-xs font-sans font-bold text-[#111111]">
                SKU: AMT-0{product.id} • {effectiveStock > 0 ? `${effectiveStock} IN STOCK` : 'SOLD OUT'}
              </span>
            </div>
          </div>

          {/* Description */}
          <div className="flex flex-col gap-1.5">
            <h4 className="text-[10px] font-sans text-gray-900 tracking-widest font-bold uppercase">Material & Build Specifications</h4>
            <p className="text-gray-600 text-xs leading-relaxed font-sans font-light">{product.description}</p>
          </div>

          {/* Customer Reviews Section */}
          <div className="flex flex-col gap-3 py-4 border-t border-gray-100">
            <div className="flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-gray-400" />
              <h4 className="text-[10px] font-sans text-gray-900 font-bold tracking-widest uppercase">CUSTOMER REVIEWS ({reviews.length})</h4>
            </div>

            {/* List existing reviews */}
            {reviews.length === 0 ? (
              <p className="text-gray-400 text-xs italic py-2 font-sans font-light">No reviews posted yet. Be the first to share your purchase experience!</p>
            ) : (
              <div className="flex flex-col gap-2 max-h-40 overflow-y-auto" style={{ scrollbarWidth: 'thin' }}>
                {reviews.map((rev) => (
                  <div key={rev.id} className="bg-white p-3 border border-gray-100 flex flex-col gap-1 rounded-none">
                    <div className="flex items-center justify-between text-[11px]">
                      <div className="flex items-center gap-1.5 text-gray-950 font-bold font-sans">
                        <User className="w-3 h-3 text-gray-400" />
                        <span>{rev.reviewer_name}</span>
                      </div>
                      <div className="flex text-amber-500">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star 
                            key={i} 
                            className={`w-3 h-3 ${i < rev.rating ? 'fill-amber-500 text-amber-500' : 'text-gray-255'}`} 
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-gray-600 text-xs text-left italic font-sans font-light">"{rev.comment}"</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Write Review Form */}
          <div className="flex flex-col gap-3 border-t border-gray-100 pt-4">
            <h4 className="text-[10px] font-sans text-gray-900 font-bold tracking-widest uppercase">WRITE A CUSTOMER REVIEW</h4>

            {errorMsg && (
              <div className="bg-red-50 text-red-700 p-2 text-xs border border-red-200">
                {errorMsg}
              </div>
            )}
            {successMsg && (
              <div className="bg-green-50 text-green-800 p-2 text-xs border border-green-200">
                {successMsg}
              </div>
            )}

            <form onSubmit={handleReviewSubmit} className="flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-3 font-sans">
                <div className="flex flex-col gap-1">
                  <label className="text-[9px] text-gray-400 font-bold tracking-widest uppercase mb-0.5">Your Name</label>
                  <input 
                    type="text" 
                    value={reviewerName}
                    onChange={(e) => setReviewerName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="bg-white text-gray-950 border border-gray-200 text-xs px-3 py-2 rounded-none outline-none focus:border-black font-sans"
                    required
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[9px] text-gray-400 font-bold tracking-widest uppercase mb-0.5">Rating (1-5 Stars)</label>
                  <div className="flex items-center gap-1.5 h-8 pl-1">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <button
                        type="button"
                        key={idx}
                        onClick={() => setRating(idx + 1)}
                        className="p-1 hover:scale-110 transition cursor-pointer"
                      >
                        <Star className={`w-4 h-4 ${idx < rating ? 'fill-amber-500 text-amber-500' : 'text-gray-300'}`} />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[9px] text-gray-400 font-bold tracking-widest uppercase mb-0.5">Review Commentary</label>
                <textarea 
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Incredible fabric quality, gorgeous cut and elegant detailing."
                  rows={2}
                  className="bg-white text-gray-950 border border-gray-200 text-xs px-3 py-2 rounded-none outline-none focus:border-black font-sans resize-none"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-black hover:bg-gray-800 disabled:bg-gray-200 text-white font-sans text-[10px] uppercase tracking-widest font-bold py-3 text-center transition cursor-pointer rounded-none"
              >
                {submitting ? 'PUBLISHING REVIEW...' : 'SUBMIT RECOGNITION'}
              </button>
            </form>
          </div>

          {/* Main Action Footer */}
          <div className="border-t border-gray-100 pt-5 flex items-center gap-3 shrink-0">
            <button
              onClick={() => {
                onAddToCart(product);
                onClose();
              }}
              disabled={effectiveStock <= 0}
              className="w-full bg-black hover:bg-gray-800 disabled:bg-gray-200 disabled:text-gray-450 py-3.5 text-white font-sans text-[10px] uppercase tracking-widest font-bold transition flex items-center justify-center gap-2 cursor-pointer rounded-none"
            >
              {effectiveStock <= 0 ? 'SOLDOUT' : `Add to shopping bag • $${Number(product.price).toFixed(2)}`}
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}
