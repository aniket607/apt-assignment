# Real-Time Orders Dashboard

A backend service that pushes real-time updates to clients whenever the orders table changes, without any client polling. This project demonstrates how to build an efficient real-time system using PostgreSQL's LISTEN/NOTIFY mechanism combined with WebSockets.

## Why This Approach?

When building real-time applications, there are several approaches to consider:

**❌ Polling**: Clients repeatedly ask the server "any updates?" - inefficient and creates unnecessary load
**❌ Server-Sent Events**: Good for one-way communication, but limited for complex real-time scenarios  
**✅ PostgreSQL LISTEN/NOTIFY + WebSockets**: Database-level triggers notify the server immediately when data changes, then broadcast to all connected clients

I chose the LISTEN/NOTIFY approach because:
- **Zero polling overhead** - updates only happen when data actually changes
- **Database-level reliability** - PostgreSQL handles the notification mechanism
- **Scalable** - works efficiently with many concurrent clients
- **Real-time** - instant updates without any delays

## How It Works

The system uses a three-layer architecture:

1. **Database Layer**: PostgreSQL triggers fire `pg_notify` when orders change
2. **Server Layer**: Node.js listens for notifications and broadcasts via Socket.IO
3. **Client Layer**: Web browsers receive real-time updates and update the UI

This creates a seamless flow: Database change → Server notification → Client update, all happening in milliseconds.

## Quick Start

### Prerequisites
- Node.js (v18 or higher)
- A Neon database account
- psql command-line tool (install with `brew install libpq` on macOS)

### Installation

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Set up your database**:
   - Create a database at [Neon Console](https://console.neon.tech/)
   - Copy your connection string
   - Create a `.env` file:
     ```bash
     cp env.example .env
     # Edit .env and add your DATABASE_URL
     ```

3. **Initialize the database**:
   ```bash
   psql "your_database_connection_string" -f database/setup.sql
   ```

4. **Start the server**:
   ```bash
   npm start
   ```

5. **Open your browser** to `http://localhost:3000`

That's it! The dashboard will load with sample orders and you can test real-time updates by making changes directly in your Neon database console.

### Optional: Verify Your Setup

If you want to double-check that everything is working correctly, run the test script:

```bash
npm test
```

This will verify:
- Database connection
- Orders table exists
- Real-time triggers are installed
- LISTEN/NOTIFY functionality works
- Sample data is loaded

## Testing Real-Time Updates

The best way to see this system in action is to test the real-time functionality:

### Method 1: Multiple Browser Tabs
1. Open `http://localhost:3000` in 2-3 different browser tabs
2. Make changes in your Neon database console (SQL Editor)
3. Watch all tabs update instantly with toast notifications

### Method 2: Direct Database Changes
Try these SQL commands in your Neon console:

```sql
-- Update a customer name
UPDATE orders SET customer_name = 'New Customer Name' WHERE id = 1;

-- Change order status  
UPDATE orders SET status = 'shipped' WHERE id = 2;

-- Add a new order
INSERT INTO orders (customer_name, product_name, status) 
VALUES ('Test User', 'Test Product', 'pending');

-- Delete an order
DELETE FROM orders WHERE id = 3;
```

Each change will trigger an instant update across all connected browser tabs, complete with visual animations and toast notifications.

## Database Schema

The orders table is simple but effective:

```sql
CREATE TABLE orders (
    id SERIAL PRIMARY KEY,
    customer_name VARCHAR(255) NOT NULL,
    product_name VARCHAR(255) NOT NULL,
    status VARCHAR(50) NOT NULL CHECK (status IN ('pending', 'shipped', 'delivered')),
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Performance indexes for efficient queries
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_updated_at ON orders(updated_at);
```

The magic happens in the PostgreSQL trigger that fires `pg_notify` whenever any row changes, sending structured JSON data to the server. The indexes ensure fast queries even with thousands of orders.

## Technical Implementation



### Key Components

**Database Triggers**: PostgreSQL functions that automatically fire `pg_notify` when orders change
**Server Listener**: Node.js process that listens for database notifications and broadcasts via Socket.IO
**Client Interface**: Simple HTML/JavaScript that receives updates and animates the UI

### Why This Stack?

- **Neon DB**: Serverless PostgreSQL with excellent LISTEN/NOTIFY support
- **Node.js**: Perfect for handling WebSocket connections and database events
- **Socket.IO**: Reliable WebSocket library with automatic fallbacks
- **PostgreSQL Triggers**: Database-level notifications ensure no updates are missed
- **Database Indexes**: Optimized queries for status filtering and time-based sorting

## Configuration

The system only needs two environment variables:

```bash
DATABASE_URL=postgresql://username:password@hostname/database?sslmode=require
PORT=3000
```

## Troubleshooting

**Can't connect to database?**
- Double-check your `DATABASE_URL` in the `.env` file
- Make sure your Neon database is running

**Real-time updates not working?**
- Verify the database setup script ran successfully
- Check the server console for LISTEN/NOTIFY messages
- Ensure your browser shows "Connected" status

**Port already in use?**
- Change the `PORT` in your `.env` file
- Or kill existing processes: `pkill -f "node server.js"`

## Conclusion

The foundation is solid and scalable - the LISTEN/NOTIFY approach can handle thousands of concurrent users efficiently.
