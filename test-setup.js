
/**
 * Test script to verify the real-time orders system setup
 * Run this after setting up your database and environment variables
 */

import { Pool } from 'pg';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
});

async function testDatabaseConnection() {
    console.log('🔍 Testing database connection...');
    
    try {
        const client = await pool.connect();
        console.log('✅ Database connection successful');
        
        // Test if orders table exists
        const tableCheck = await client.query(`
            SELECT EXISTS (
                SELECT FROM information_schema.tables 
                WHERE table_schema = 'public' 
                AND table_name = 'orders'
            );
        `);
        
        if (tableCheck.rows[0].exists) {
            console.log('✅ Orders table exists');
        } else {
            console.log('❌ Orders table does not exist. Run database/setup.sql');
            return false;
        }
        
        // Test if trigger exists
        const triggerCheck = await client.query(`
            SELECT EXISTS (
                SELECT FROM information_schema.triggers 
                WHERE trigger_name = 'order_changes_trigger'
            );
        `);
        
        if (triggerCheck.rows[0].exists) {
            console.log('✅ Order changes trigger exists');
        } else {
            console.log('❌ Order changes trigger does not exist. Run database/setup.sql');
            return false;
        }
        
        // Test LISTEN capability
        await client.query('LISTEN test_channel');
        console.log('✅ LISTEN capability confirmed');
        
        // Clean up
        await client.query('UNLISTEN test_channel');
        client.release();
        
        return true;
        
    } catch (error) {
        console.error('❌ Database connection failed:', error.message);
        return false;
    }
}

async function testSampleData() {
    console.log('\n🔍 Testing sample data...');
    
    try {
        const result = await pool.query('SELECT COUNT(*) FROM orders');
        const count = parseInt(result.rows[0].count);
        
        if (count > 0) {
            console.log(`✅ Found ${count} orders in database`);
            
            // Show sample orders
            const orders = await pool.query('SELECT * FROM orders ORDER BY id LIMIT 3');
            console.log('\n📦 Sample orders:');
            orders.rows.forEach(order => {
                console.log(`   Order #${order.id}: ${order.customer_name} - ${order.product_name} (${order.status})`);
            });
        } else {
            console.log('⚠️  No orders found. Sample data may not be loaded.');
        }
        
        return true;
        
    } catch (error) {
        console.error('❌ Error testing sample data:', error.message);
        return false;
    }
}

async function testNotificationSystem() {
    console.log('\n🔍 Testing notification system...');
    
    try {
        const client = await pool.connect();
        
        // Set up a test listener
        await client.query('LISTEN test_notification');
        
        // Create a test notification
        await client.query("SELECT pg_notify('test_notification', 'test_message')");
        
        console.log('✅ Notification system test initiated');
        console.log('   (Check server logs for notification handling)');
        
        // Clean up
        await client.query('UNLISTEN test_notification');
        client.release();
        
        return true;
        
    } catch (error) {
        console.error('❌ Error testing notification system:', error.message);
        return false;
    }
}

async function runTests() {
    console.log('🚀 Real-Time Orders System - Setup Test\n');
    
    const tests = [
        { name: 'Database Connection', fn: testDatabaseConnection },
        { name: 'Sample Data', fn: testSampleData },
        { name: 'Notification System', fn: testNotificationSystem }
    ];
    
    let passed = 0;
    let total = tests.length;
    
    for (const test of tests) {
        try {
            const result = await test.fn();
            if (result) {
                passed++;
            }
        } catch (error) {
            console.error(`❌ Test "${test.name}" failed:`, error.message);
        }
    }
    
    console.log(`\n📊 Test Results: ${passed}/${total} tests passed`);
    
    if (passed === total) {
        console.log('🎉 All tests passed! Your setup is ready.');
        console.log('\nNext steps:');
        console.log('1. Run: npm start');
        console.log('2. Open: http://localhost:3000');
        console.log('3. Test real-time updates in multiple browser tabs');
    } else {
        console.log('⚠️  Some tests failed. Please check the errors above.');
        console.log('\nTroubleshooting:');
        console.log('1. Verify your DATABASE_URL in .env file');
        console.log('2. Run database/setup.sql on your Neon database');
        console.log('3. Check your Neon database connection');
    }
    
    await pool.end();
}

// Run tests if this script is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
    runTests().catch(console.error);
}

export { testDatabaseConnection, testSampleData, testNotificationSystem };
