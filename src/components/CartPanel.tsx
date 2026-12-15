import React, { useState, useEffect } from 'react';
import { Product, Order, OrderItem } from '../types';
import { dbService } from '../database';
import { ShoppingBag, ArrowRight, User, Trash2, ShieldCheck, List, ShoppingCart, Calendar, CheckCircle } from 'lucide-react';

interface CartItem {
  product: Product;
  quantity: number;
}

interface CartPanelProps {
  cart: CartItem[];
  onUpdateQuantity: (productId: number, delta: number) => void;
  onRemoveItem: (productId: number) => void;
  onClearCart: () => void;
  onCheckoutSuccess: () => void;
}

export default function CartPanel({
  cart,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onCheckoutSuccess,
}: CartPanelProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [nameError, setNameError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [activeSubPanel, setActiveSubPanel] = useState<'cart' | 'history'>('cart');
  const [isProcessing, setIsProcessing] = useState(false);
  const [checkoutDone, setCheckoutDone] = useState(false);

  const handleNameChange = (val: string) => {
    setCustomerName(val);
    if (nameError) {
      const trimmed = val.trim();
      if (!/\d/.test(trimmed) && trimmed.length >= 2 && /^[A-Za-z\s'\-.]+$/.test(trimmed)) {
        setNameError('');
      }
    }
  };

  const handleEmailChange = (val: string) => {
    setCustomerEmail(val);
    if (emailError) {
      const trimmed = val.trim().toLowerCase();
      const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
      if (emailRegex.test(trimmed) && !trimmed.includes('gamil.com')) {
        const parts = trimmed.split('.');
        const tld = parts[parts.length - 1];
        if (tld.length >= 2) {
          setEmailError('');
        }
      }
    }
  };

  // Load orders table from DB
  const loadRecentOrders = () => {
    const res = dbService.query('SELECT * FROM orders ORDER BY id DESC;');
    if (res.success && Array.isArray(res.data)) {
      setRecentOrders(res.data);
    } else {
      setRecentOrders([]);
    }
  };

  useEffect(() => {
    loadRecentOrders();
  }, [cart, checkoutDone]);

  // Calculate pricing
  const subtotal = cart.reduce((acc, item) => acc + item.product.price * item.quantity, 0);
  const salesTax = subtotal * 0.0825; // 8.25% State Sales Tax
  const grandTotal = subtotal + salesTax;

  const handleCheckoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;

    setNameError('');
    setEmailError('');
    let hasError = false;

    // Check Name for extreme validation
    const trimmedName = customerName.trim();
    if (/\d/.test(trimmedName)) {
      setNameError('Name cannot contain numeric digits.');
      hasError = true;
    } else if (trimmedName.length < 2) {
      setNameError('Name must be at least 2 characters long.');
      hasError = true;
    } else if (!/^[A-Za-z\s'\-.]+$/.test(trimmedName)) {
      setNameError('Name can only contain letters, spaces, hyphens and dots.');
      hasError = true;
    }

    // Check Email for proper suffixes and typos
    const trimmedEmail = customerEmail.trim().toLowerCase();
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!trimmedEmail) {
      setEmailError('Email is required.');
      hasError = true;
    } else if (!emailRegex.test(trimmedEmail)) {
      setEmailError('Please enter a valid email (e.g. name@domain.com).');
      hasError = true;
    } else if (trimmedEmail.includes('gamil.com')) {
      setEmailError('Invalid email typo: Did you mean @gmail.com instead of @gamil.com?');
      hasError = true;
    } else {
      const parts = trimmedEmail.split('.');
      const tld = parts[parts.length - 1];
      if (tld.length < 2) {
        setEmailError('Email must have an ending with at least 2 characters (e.g., .com).');
        hasError = true;
      }
    }

    if (hasError) {
      return;
    }

    setIsProcessing(true);
    setCheckoutDone(false);

    // Dynamic IDs
    const currentOrders = dbService.getOrders();
    const nextOrderId = currentOrders.length > 0 ? Math.max(...currentOrders.map(o => o.id)) + 1 : 1001;
    const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 19);

    const escapesName = customerName.replace(/'/g, "''");
    const escapesEmail = customerEmail.replace(/'/g, "''");

    const batchQueries: string[] = [];

    // 1. Check if client email already exists in customers. Parse or insert.
    const allCusts = dbService.getCustomers();
    const existingCust = allCusts.find(c => c.email.toLowerCase() === customerEmail.trim().toLowerCase());
    if (!existingCust) {
      const nextCustId = allCusts.length > 0 ? Math.max(...allCusts.map(c => c.id)) + 1 : 1;
      batchQueries.push(`INSERT INTO customers (id, name, email, join_date) VALUES (${nextCustId}, '${escapesName}', '${escapesEmail}', '${nowStr.split(' ')[0]}');`);
    }

    // 2. Insert into orders table
    batchQueries.push(`INSERT INTO orders (id, customer_name, customer_email, total_amount, created_at, status) VALUES (${nextOrderId}, '${escapesName}', '${escapesEmail}', ${grandTotal.toFixed(2)}, '${nowStr}', 'Confirmed');`);

    // 3. Insert order_items list & decrease products stock via UPDATE
    const currentItems = dbService.getOrderItems();
    let nextItemId = currentItems.length > 0 ? Math.max(...currentItems.map(i => i.id)) + 1 : 1;

    const latestProducts = dbService.getProducts();

    cart.forEach(item => {
      const dbProduct = latestProducts.find(p => p.id === item.product.id);
      const currentStock = dbProduct ? dbProduct.stock : item.product.stock;
      const newStock = Math.max(0, currentStock - item.quantity);

      batchQueries.push(`INSERT INTO order_items (id, order_id, product_id, quantity, price) VALUES (${nextItemId++}, ${nextOrderId}, ${item.product.id}, ${item.quantity}, ${item.product.price.toFixed(2)});`);
      batchQueries.push(`UPDATE products SET stock = ${newStock} WHERE id = ${item.product.id};`);
    });

    // Sequentially run all statements behind the scenes
    setTimeout(() => {
      let isAllOk = true;
      let lastError = '';

      for (const queryStr of batchQueries) {
        const queryRes = dbService.query(queryStr);
        if (!queryRes.success) {
          isAllOk = false;
          lastError = queryRes.error || '';
          break;
        }
      }

      if (isAllOk) {
        setCheckoutDone(true);
        onClearCart();
        setCustomerName('');
        setCustomerEmail('');
        loadRecentOrders();
        if (onCheckoutSuccess) {
          onCheckoutSuccess();
        }
      } else {
        alert(`Checkout order context: ${lastError}`);
      }

      setIsProcessing(false);
    }, 1200);
  };

  return (
    <div id="cart-workspace-panel" className="bg-white rounded-none h-full flex flex-col overflow-hidden text-xs shadow-none">
      
      {/* Sub Header Selector Tabs */}
      <div className="bg-white border-b border-gray-100 flex items-center p-1 font-sans shrink-0">
        <button
          onClick={() => {
            setActiveSubPanel('cart');
            setCheckoutDone(false);
          }}
          className={`cursor-pointer flex-1 py-3.5 text-[10px] font-sans font-bold uppercase tracking-widest transition flex items-center justify-center gap-1.5 ${
            activeSubPanel === 'cart'
              ? 'bg-black text-white'
              : 'text-gray-400 hover:text-black hover:bg-gray-50'
          }`}
        >
          <ShoppingCart className="w-3.5 h-3.5" />
          <span>SHOPPING BAG ({cart.length})</span>
        </button>
        <button
          onClick={() => {
            setActiveSubPanel('history');
            loadRecentOrders();
            setCheckoutDone(false);
          }}
          className={`cursor-pointer flex-1 py-3.5 text-[10px] font-sans font-bold uppercase tracking-widest transition flex items-center justify-center gap-1.5 ${
            activeSubPanel === 'history'
              ? 'bg-black text-white'
              : 'text-gray-400 hover:text-black hover:bg-gray-50'
          }`}
        >
          <List className="w-3.5 h-3.5" />
          <span>ORDER HISTORY ({recentOrders.length})</span>
        </button>
      </div>

      {activeSubPanel === 'cart' ? (
        checkoutDone ? (
          // RENDER CONFIRMATION SCREEN INSIDE THE CART SECTION
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8 gap-5 bg-white animate-in zoom-in-98 duration-150">
            <div className="w-16 h-16 rounded-full bg-black flex items-center justify-center mb-2 shadow-sm shrink-0">
              <CheckCircle className="w-8 h-8 text-[#10b981]" />
            </div>
            <h3 className="font-sans font-black text-sm md:text-base text-gray-950 uppercase tracking-widest leading-none">ORDER RECEIVED</h3>
            <p className="text-gray-500 text-xs md:text-sm max-w-xs leading-relaxed font-sans font-light px-4">
              Your order has been placed successfully. A summary has been saved to your Order History.
            </p>
            <button
              onClick={() => setCheckoutDone(false)}
              className="mt-2 px-8 py-3.5 bg-black text-white text-[10px] font-sans font-bold uppercase tracking-widest hover:bg-neutral-900 border border-black rounded-none cursor-pointer duration-200 transition shrink-0"
            >
              CONTINUE SHOPPING
            </button>
          </div>
        ) : (
          // RENDER CART VIEW
          <div className="flex-1 flex flex-col overflow-hidden min-h-0">
            
            {/* Cart Contents Scroll area */}
            <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4 max-h-[40vh] md:max-h-[320px] bg-[#fafafa] border-b border-gray-150" style={{ scrollbarWidth: 'thin' }}>
              {cart.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-12 gap-4 text-gray-400 bg-white border border-dashed border-gray-205 m-2">
                  <ShoppingBag className="w-16 h-16 text-gray-300 mb-2" />
                  <p className="font-sans text-sm uppercase tracking-widest font-black text-gray-800">Your luxury bag is empty.</p>
                  <p className="text-xs text-gray-400 max-w-sm font-sans font-light leading-relaxed">Choose garments from our retail catalogue to construct a checkout ledger.</p>
                </div>
              ) : (
              // Active Product Rows
              cart.map((item) => (
                <div 
                  key={item.product.id} 
                  className="bg-white p-5 border border-gray-200 flex flex-col gap-4 rounded-none hover:border-black transition-all duration-200 relative group shadow-sm"
                >
                  {/* Top Row: Product thumbnail, name, SKU, and unit price */}
                  <div className="flex items-start gap-4">
                    <img
                      src={item.product.image_url}
                      alt={item.product.name}
                      referrerPolicy="no-referrer"
                      className="w-20 h-20 object-cover rounded-none bg-gray-50 border border-gray-200 shadow-sm transition-transform duration-300 group-hover:scale-102 shrink-0"
                    />
                    <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                      <div>
                        <span className="text-gray-950 font-sans font-black text-xs md:text-sm uppercase tracking-wider block leading-snug break-words">
                          {item.product.name}
                        </span>
                        <span className="text-[10px] text-gray-400 font-sans font-bold tracking-widest uppercase block mt-1.5">
                          SKU: AMT-0{item.product.id}
                        </span>
                      </div>
                      <div className="mt-3 flex items-baseline gap-2">
                        <span className="text-sm font-sans font-black text-gray-950">
                          ${Number(item.product.price).toFixed(2)}
                        </span>
                        {item.quantity > 1 && (
                          <span className="text-[10px] text-gray-450 font-sans font-medium">
                            (${Number(item.product.price).toFixed(2)} each)
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Bottom Row: Quantity increment-widgets & and item row total */}
                  <div className="flex items-center justify-between pt-3.5 border-t border-gray-150 mt-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-gray-400 font-sans font-black uppercase tracking-wider select-none">QTY:</span>
                      <div className="flex items-center border border-gray-300 bg-white rounded-none select-none overflow-hidden h-9">
                        <button
                          onClick={() => onUpdateQuantity(item.product.id, -1)}
                          className="px-3.5 hover:bg-neutral-50 text-neutral-500 font-black hover:text-black pb-0.5 text-base transition cursor-pointer h-full flex items-center justify-center"
                          title="Reduce quantity"
                        >
                          -
                        </button>
                        <span className="text-neutral-950 font-sans font-black text-xs text-center px-2 min-w-[24px]">{item.quantity}</span>
                        <button
                          onClick={() => onUpdateQuantity(item.product.id, 1)}
                          disabled={item.quantity >= item.product.stock}
                          className="px-3.5 hover:bg-neutral-50 disabled:opacity-30 text-neutral-500 font-black hover:text-black pb-0.5 text-base transition cursor-pointer h-full flex items-center justify-center"
                          title="Increase quantity"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-4.5">
                      {/* Calculated total price for this product index */}
                      <span className="text-xs font-mono font-black text-gray-950">
                        ${(Number(item.product.price) * item.quantity).toFixed(2)}
                      </span>

                      {/* Right Column: Square delete container */}
                      <button
                        onClick={() => onRemoveItem(item.product.id)}
                        className="text-neutral-400 hover:text-red-650 h-9 w-10 bg-neutral-50 hover:bg-red-50 border border-gray-200 hover:border-red-200 flex items-center justify-center rounded-none transition cursor-pointer shrink-0"
                        title="Delete item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Pricing Ledger */}
          {cart.length > 0 && (
            <div className="bg-white border-t border-gray-105 p-5 flex flex-col gap-4.5">
              
              {/* Financial Subtotals */}
              <div className="flex flex-col gap-1.5 border-b border-gray-100 pb-3.5 font-sans text-xs">
                <div className="flex justify-between text-gray-550">
                  <span>Subtotal</span>
                  <span className="font-bold text-gray-900 font-mono">${subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-gray-550">
                  <span>Local Import Duty & Tax (8.25%)</span>
                  <span className="font-bold text-gray-900 font-mono">${salesTax.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-gray-950 font-bold pt-3 border-t border-dashed border-gray-200 mt-1">
                  <span className="uppercase tracking-wider text-xs font-black">Grand Total</span>
                  <span className="font-black text-black font-mono text-lg">${grandTotal.toFixed(2)}</span>
                </div>
              </div>

              {/* Secure Checkout form input fields */}
              <form onSubmit={handleCheckoutSubmit} className="flex flex-col gap-4 font-sans">
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs text-gray-400 font-sans font-bold tracking-widest uppercase">Your Name</label>
                    <div className="relative flex items-center">
                      <User className="absolute left-3 w-4 h-4 text-gray-400" />
                      <input
                        type="text"
                        value={customerName}
                        onChange={(e) => handleNameChange(e.target.value)}
                        placeholder="Alex Rivera"
                        required
                        className={`bg-white text-gray-900 font-sans text-sm pl-9 pr-3 py-3 w-full rounded-none border focus:border-black outline-none transition ${nameError ? 'border-amber-500 bg-amber-50/10' : 'border-gray-250'}`}
                      />
                    </div>
                    {nameError && (
                      <span className="text-[10px] text-amber-600 font-bold tracking-wide mt-1 animate-in fade-in-50">
                        {nameError}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs text-gray-400 font-sans font-bold tracking-widest uppercase">Email address</label>
                    <input
                      type="text"
                      value={customerEmail}
                      onChange={(e) => handleEmailChange(e.target.value)}
                      placeholder="alex@rivera.design"
                      required
                      className={`bg-white text-gray-900 font-sans text-sm px-4 py-3 w-full rounded-none border focus:border-black outline-none transition ${emailError ? 'border-amber-500 bg-amber-50/10' : 'border-gray-250'}`}
                    />
                    {emailError && (
                      <span className="text-[10px] text-amber-600 font-bold tracking-wide mt-1 animate-in fade-in-50">
                        {emailError}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 pl-0.5 select-none text-gray-400 text-xs uppercase tracking-wider">
                  <ShieldCheck className="w-4.5 h-4.5 text-[#10b981]" />
                  <span>Verified 256-bit Secure SSL Connection</span>
                </div>

                <button
                  type="submit"
                  disabled={isProcessing}
                  className="w-full bg-black hover:bg-neutral-900 disabled:bg-gray-200 disabled:text-gray-450 font-sans text-xs uppercase tracking-widest font-black py-4.5 text-white transition flex items-center justify-center gap-2.5 cursor-pointer rounded-none shadow-md"
                >
                  {isProcessing ? 'PROCESSING SECURE CHECKOUT...' : 'SUBMIT CHECKOUT ORDER'}
                </button>
              </form>

            </div>
          )}

        </div>
        )
      ) : (
        // RENDER LIVE ORDERS TABLE AS HISTORIC TRANSACTIONS
        <div className="flex-1 flex flex-col overflow-hidden min-h-0 bg-[#fafafa]">
          <div className="p-4 bg-white border-b border-gray-100 shrink-0 flex items-center justify-between text-[10px] font-sans text-gray-500 uppercase tracking-widest">
            <span>MY RECENT PURCHASES</span>
            <span className="text-black font-bold font-sans">Live Log</span>
          </div>

          <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3 min-h-0" style={{ scrollbarWidth: 'thin' }}>
            {recentOrders.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8 gap-2 text-gray-400 bg-white border border-dashed border-gray-200">
                <p className="font-sans text-xs uppercase tracking-wider font-semibold">No order logs mapped</p>
                <p className="text-xs text-gray-450 font-sans font-light">Place an order securely to record historic invoice items in real-time.</p>
              </div>
            ) : (
              recentOrders.map((ord) => (
                <div key={ord.id} className="bg-white p-4 rounded-none border border-gray-100 flex flex-col gap-1 text-[11px] hover:border-gray-300 transition h-auto">
                  <div className="flex items-center justify-between font-bold">
                    <span className="text-gray-950 font-sans">ORDER REFERENCE ID: #AMT-0{ord.id}</span>
                    <span className="text-black font-mono font-bold">${Number(ord.total_amount).toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between text-gray-550 mt-1 font-sans">
                    <span className="text-xs font-semibold text-gray-800">{ord.customer_name}</span>
                    <span className="text-[10px] text-gray-450 flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-gray-400" />
                      <span>{ord.created_at.split(' ')[0]}</span>
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t border-gray-100 pt-2 mt-1.5 text-[10px] font-sans">
                    <span className="text-gray-400">{ord.customer_email}</span>
                    <span className="px-2 py-0.5 text-[9px] bg-green-500/10 text-green-800 font-bold uppercase tracking-wider border border-green-250">
                      {ord.status || 'Confirmed'}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
