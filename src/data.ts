import { Product, Customer, Order, OrderItem, Review } from './types';

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 1,
    name: 'Atelier Wool Trench Coat',
    category: 'Outerwear',
    price: 189.00,
    stock: 12,
    image_url: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=600&auto=format&fit=crop&q=80',
    description: 'A structural, double-breasted coat crafted from premium heavy virgin wool. Features tailored lapels and an adjustable waist belt. Engineered for comfort and lifetime wear.'
  },
  {
    id: 2,
    name: 'Heavyweight Studio Tee',
    category: 'T-Shirts',
    price: 38.00,
    stock: 45,
    image_url: 'https://images.unsplash.com/photo-1581655353564-df123a1eb820?w=600&auto=format&fit=crop&q=80',
    description: 'Woven from a sturdy 280GSM organic combing cotton. Ribbed crewneck collar, relaxed boxy silhouette, and durable twin-needle raw finish.'
  },
  {
    id: 3,
    name: 'Structured Denim Jacket',
    category: 'Outerwear',
    price: 110.00,
    stock: 18,
    image_url: 'https://images.unsplash.com/photo-1576995853123-5a10305d93c0?w=600&auto=format&fit=crop&q=80',
    description: 'Thick, raw washed vintage 14oz indigo selvedge denim jacket featuring matte-steel hardware buttons, utility waist adjusters, and deep welt pockets.'
  },
  {
    id: 4,
    name: 'Tailored Wool Trousers',
    category: 'Bottoms',
    price: 95.00,
    stock: 22,
    image_url: 'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?w=600&auto=format&fit=crop&q=80',
    description: 'High-waisted, pleated trousers crafted in a soft winter wool blend. Finished with smart pressed creases, side slip entries, and a concealed fly closure.'
  },
  {
    id: 5,
    name: 'Ribbed Cashmere Beanie',
    category: 'Accessories',
    price: 45.00,
    stock: 30,
    image_url: 'https://images.unsplash.com/photo-1576871337632-b9aef4c17ab9?w=600&auto=format&fit=crop&q=80',
    description: 'A cozy knit beanie composed of 100% sustainably-sourced Scottish cashmere. Features a versatile 3-inch ribbed foldover cuff.'
  },
  {
    id: 6,
    name: 'Linen Vacation Shirt',
    category: 'Shirts',
    price: 65.00,
    stock: 15,
    image_url: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=600&auto=format&fit=crop&q=80',
    description: 'Relaxed campfire-collar button-up cut from airy, premium Belgian flax linen. Perfect-weight drapery keeping you cool in summer climates.'
  },
  {
    id: 7,
    name: 'Suede Chelsea Boots',
    category: 'Footwear',
    price: 160.00,
    stock: 8,
    image_url: 'https://images.unsplash.com/photo-1638247025967-b4e38f787b76?w=600&auto=format&fit=crop&q=80',
    description: 'Premium Italian calfskin suede chelsea boots with elasticated side gussets, full leather lining, and durable welted crepe rubber soles.'
  },
  {
    id: 8,
    name: 'Canvas Utility Tote',
    category: 'Accessories',
    price: 52.00,
    stock: 25,
    image_url: 'https://images.unsplash.com/photo-1544816155-12df9643f363?w=600&auto=format&fit=crop&q=80',
    description: 'Robust 18oz heavy industrial canvas tote bag. Features double-reinforced strap handles, a spacious main compartment, and interior brass keys snap hooks.'
  },
  {
    id: 9,
    name: 'Minimal Crewneck Sweater',
    category: 'Shirts',
    price: 85.00,
    stock: 20,
    image_url: 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?w=600&auto=format&fit=crop&q=80',
    description: 'An elegant knitted pullover crafted from 100% extrafine merino wool. Designed with standard crew neck trims and a beautifully minimal textured knit surface.'
  },
  {
    id: 10,
    name: 'Premium Loopback Hoodie',
    category: 'Outerwear',
    price: 120.00,
    stock: 14,
    image_url: 'https://images.unsplash.com/photo-1620799139507-2a76f79a2f4d?w=600&auto=format&fit=crop&q=80',
    description: 'Tailored from heavy 450GSM organic cotton loopback fleece. Structured hood without drawstrings, flatlock stitching seams, and a roomy kangaroo pocket.'
  },
  {
    id: 11,
    name: 'Selvedge Slim Jeans',
    category: 'Bottoms',
    price: 115.00,
    stock: 19,
    image_url: 'https://images.unsplash.com/photo-1542272604-787c3835535d?w=600&auto=format&fit=crop&q=80',
    description: 'Classic mid-rise slim-straight trousers cut from dense 13.5oz raw Japanese selvedge denim. Over time, ages and distresses uniquely to your silhouette.'
  },
  {
    id: 12,
    name: 'Aesthetic Court Sneaker',
    category: 'Footwear',
    price: 145.00,
    stock: 10,
    image_url: 'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=600&auto=format&fit=crop&q=80',
    description: 'Minimalist sneakers built in leather panel overlays. Outfitted with reinforced rubber cupsoles and removable cork insoles for adaptive posture support.'
  },
  {
    id: 13,
    name: 'Classic Poplin Shirt',
    category: 'Shirts',
    price: 72.00,
    stock: 24,
    image_url: 'https://images.unsplash.com/photo-1617137968427-85924c800a22?w=600&auto=format&fit=crop&q=80',
    description: 'Crisp woven button-down shirt constructed with long-staple Egyptian cotton thread. Features an elegant semi-spread collar and adjustable rounded cuffs.'
  },
  {
    id: 14,
    name: 'Everyday Basics Tee Pack',
    category: 'T-Shirts',
    price: 50.00,
    stock: 35,
    image_url: 'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?w=600&auto=format&fit=crop&q=80',
    description: 'A pre-curated pack of three ultra-soft premium combing cotton t-shirts in charcoal, ivory, and onyx. Optimized drape fit for everyday layering.'
  },
  {
    id: 15,
    name: 'Acetate D-Frame Sunglasses',
    category: 'Accessories',
    price: 85.00,
    stock: 12,
    image_url: 'https://images.unsplash.com/photo-1593030761757-71fae45fa0e7?w=600&auto=format&fit=crop&q=80',
    description: 'Handcrafted acetate sunglasses featuring premium polarized olive green lenses. Outfitted with heavy 5-barrel hinges and subtle signature branding plaque.'
  }
];

export const INITIAL_CUSTOMERS: Customer[] = [
  {
    id: 1,
    name: 'Alex Rivera',
    email: 'alex@rivera.design',
    join_date: '2026-01-15'
  },
  {
    id: 2,
    name: 'Sophia Chen',
    email: 'sophia.c@techcorp.io',
    join_date: '2026-03-22'
  },
  {
    id: 3,
    name: 'Marcus Miller',
    email: 'marcus_m@outlook.com',
    join_date: '2026-04-10'
  }
];

export const INITIAL_ORDERS: Order[] = [
  {
    id: 1001,
    customer_name: 'Alex Rivera',
    customer_email: 'alex@rivera.design',
    total_amount: 227.00,
    created_at: '2026-05-10 14:32:00',
    status: 'Delivered'
  },
  {
    id: 1002,
    customer_name: 'Sophia Chen',
    customer_email: 'sophia.c@techcorp.io',
    total_amount: 110.00,
    created_at: '2026-05-22 09:15:30',
    status: 'Processing'
  }
];

export const INITIAL_ORDER_ITEMS: OrderItem[] = [
  {
    id: 1,
    order_id: 1001,
    product_id: 1, // Atelier Wool Trench Coat
    quantity: 1,
    price: 189.00
  },
  {
    id: 2,
    order_id: 1001,
    product_id: 2, // Heavyweight Studio Tee
    quantity: 1,
    price: 38.00
  },
  {
    id: 3,
    order_id: 1002,
    product_id: 3, // Structured Denim Jacket
    quantity: 1,
    price: 110.00
  }
];

export const INITIAL_REVIEWS: Review[] = [
  {
    id: 1,
    product_id: 1,
    rating: 5,
    comment: 'Exceptional drape and absolute premium warmth. Easily compares with coats triple the price tags.',
    reviewer_name: 'Alex Rivera'
  },
  {
    id: 2,
    product_id: 2,
    rating: 4,
    comment: 'The fabric is incredibly heavy and dense which I love, but it fits a little oversized. Consider sizing down.',
    reviewer_name: 'Marcus Miller'
  },
  {
    id: 3,
    product_id: 3,
    rating: 5,
    comment: 'Solid construction and stiff, beautiful indigo dye. Stiff at first, breaks into a second skin.',
    reviewer_name: 'Sophia Chen'
  }
];
