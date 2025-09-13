import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import { Pool } from 'pg';

dotenv.config();

const app = express();
const server = createServer(app);

const io = new Server(server, {
    cors: {
        origin: "*", 
        methods: ["GET", "POST"]
    }
});

app.use(cors());
app.use(express.json());

app.use(express.static('public'));

const pool = new Pool({
    connectionString: process.env.DATABASE_URL
});

pool.on('connect', () => {
    console.log('✅ Connected to Neon database');
});

pool.on('error', (err) => {
    console.error('❌ Database connection error:', err);
});

let dbClient = null;

// Function to setup database listener
async function setupDatabaseListener() {
    try {
        dbClient = await pool.connect();
        
        await dbClient.query('LISTEN order_changes');
        
        console.log('🔔 Listening for database notifications...');
        
        dbClient.on('notification', (msg) => {
            try {
                const data = JSON.parse(msg.payload);
                
                // Broadcast to all connected clients
                io.emit('orderUpdate', data);
            } catch (error) {
                console.error('❌ Error parsing notification:', error);
            }
        });
        
        // Handle client disconnect
        dbClient.on('end', () => {
            console.log('🔌 Database client disconnected, reconnecting...');
            setTimeout(setupDatabaseListener, 1000);
        });
        
    } catch (error) {
        console.error('❌ Error setting up database listener:', error);
        setTimeout(setupDatabaseListener, 5000);
    }
}

// Routes

app.get('/', (req, res) => {
    res.sendFile('index.html', { root: 'public' });
});

// Get all orders
app.get('/api/orders', async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM orders ORDER BY updated_at DESC'
        );
        res.json(result.rows);
    } catch (error) {
        console.error('❌ Error fetching orders:', error);
        res.status(500).json({ error: 'Failed to fetch orders' });
    }
});


// Socket.IO connection handling
io.on('connection', (socket) => {
    socket.on('getOrders', async () => {
        try {
            const result = await pool.query(
                'SELECT * FROM orders ORDER BY updated_at DESC'
            );
            socket.emit('ordersData', result.rows);
        } catch (error) {
            console.error('❌ Error fetching orders for client:', error);
            socket.emit('error', { message: 'Failed to fetch orders' });
        }
    });
});

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ 
        status: 'OK', 
        timestamp: new Date().toISOString(),
        database: dbClient ? 'Connected' : 'Disconnected'
    });
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📡 WebSocket server ready for connections`);
    console.log(`🌐 Health check available at http://localhost:${PORT}/health`);
    
    setupDatabaseListener();
});

// Graceful shutdown
process.on('SIGINT', async () => {
    console.log('\n🛑 Shutting down server...');
    
    if (dbClient) {
        await dbClient.release();
    }
    
    await pool.end();
    server.close(() => {
        console.log('✅ Server shut down successfully');
        process.exit(0);
    });
});
