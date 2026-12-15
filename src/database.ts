import alasql from 'alasql';
import { INITIAL_PRODUCTS, INITIAL_CUSTOMERS, INITIAL_ORDERS, INITIAL_ORDER_ITEMS, INITIAL_REVIEWS } from './data';
import { Product, Customer, Order, OrderItem, Review } from './types';

// Let's configure AlaSQL to run in standard mode.
// We'll create our database state manager
class SQLDatabase {
  private subscribers: (() => void)[] = [];
  public initialized = false;

  constructor() {
    // Configure AlaSQL to use standard MySQL compatibility mode, enabling MySQL-specific syntax, functions, and behaviors
    alasql.options.mysql = true;
    this.init();
  }

  public init(force = false) {
    if (this.initialized && !force) {
      return;
    }
    try {
      // Clear tables if they already exist
      alasql('DROP TABLE IF EXISTS products');
      alasql('DROP TABLE IF EXISTS customers');
      alasql('DROP TABLE IF EXISTS orders');
      alasql('DROP TABLE IF EXISTS order_items');
      alasql('DROP TABLE IF EXISTS reviews');

      // Create tables with ANSI SQL schemas
      alasql('CREATE TABLE products (id INT, name STRING, category STRING, price DOUBLE, stock INT, image_url STRING, description STRING)');
      alasql('CREATE TABLE customers (id INT, name STRING, email STRING, join_date STRING)');
      alasql('CREATE TABLE orders (id INT, customer_name STRING, customer_email STRING, total_amount DOUBLE, created_at STRING, status STRING)');
      alasql('CREATE TABLE order_items (id INT, order_id INT, product_id INT, quantity INT, price DOUBLE)');
      alasql('CREATE TABLE reviews (id INT, product_id INT, rating INT, comment STRING, reviewer_name STRING)');

      // Seed tables
      alasql('INSERT INTO products SELECT * FROM ?', [INITIAL_PRODUCTS]);
      alasql('INSERT INTO customers SELECT * FROM ?', [INITIAL_CUSTOMERS]);
      alasql('INSERT INTO orders SELECT * FROM ?', [INITIAL_ORDERS]);
      alasql('INSERT INTO order_items SELECT * FROM ?', [INITIAL_ORDER_ITEMS]);
      alasql('INSERT INTO reviews SELECT * FROM ?', [INITIAL_REVIEWS]);

      this.initialized = true;
      this.notifySubscribers();
    } catch (err) {
      console.error('Failed to initialize AlaSQL database:', err);
    }
  }

  public subscribe(callback: () => void): () => void {
    this.subscribers.push(callback);
    return () => {
      this.subscribers = this.subscribers.filter(sub => sub !== callback);
    };
  }

  private notifySubscribers() {
    this.subscribers.forEach(sub => sub());
  }

  // Get active lists of each entity
  public getProducts(): Product[] {
    try {
      return alasql('SELECT * FROM products') as Product[];
    } catch {
      return [];
    }
  }

  public getCustomers(): Customer[] {
    try {
      return alasql('SELECT * FROM customers') as Customer[];
    } catch {
      return [];
    }
  }

  public getOrders(): Order[] {
    try {
      return alasql('SELECT * FROM orders') as Order[];
    } catch {
      return [];
    }
  }

  public getOrderItems(): OrderItem[] {
    try {
      return alasql('SELECT * FROM order_items') as OrderItem[];
    } catch {
      return [];
    }
  }

  public getReviews(): Review[] {
    try {
      return alasql('SELECT * FROM reviews') as Review[];
    } catch {
      return [];
    }
  }

  /**
   * Run a custom SQL query and trigger updates on mutation queries
   */
  public query(sql: string): { success: boolean; data?: any; error?: string; affectedRows?: number } {
    const trimmedSql = sql.trim().toLowerCase();
    
    // Check if it represents a modifying statement
    const isMutation = 
      trimmedSql.startsWith('insert') || 
      trimmedSql.startsWith('update') || 
      trimmedSql.startsWith('delete') || 
      trimmedSql.startsWith('create') || 
      trimmedSql.startsWith('drop') || 
      trimmedSql.startsWith('alter') || 
      trimmedSql.startsWith('replace') ||
      trimmedSql.startsWith('truncate');

    try {
      // Execute with AlaSQL
      const result = alasql(sql);
      
      if (isMutation) {
        // If it's a mutation query, notify reactive components to update UI.
        this.notifySubscribers();
        
        let affectedRows = 0;
        if (typeof result === 'number') {
          affectedRows = result;
        } else if (Array.isArray(result)) {
          affectedRows = result.length;
        } else {
          affectedRows = 1; // standard feedback
        }

        return { success: true, data: result, affectedRows };
      }

      return { success: true, data: result };
    } catch (err: any) {
      return { success: false, error: err?.message || String(err) };
    }
  }

  /**
   * Helper function to check tables and schema structure
   */
  public getSchema() {
    return {
      products: ['id', 'name', 'category', 'price', 'stock', 'image_url', 'description'],
      customers: ['id', 'name', 'email', 'join_date'],
      orders: ['id', 'customer_name', 'customer_email', 'total_amount', 'created_at', 'status'],
      order_items: ['id', 'order_id', 'product_id', 'quantity', 'price'],
      reviews: ['id', 'product_id', 'rating', 'comment', 'reviewer_name']
    };
  }
}

export const dbService = new SQLDatabase();
