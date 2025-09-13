-- This script creates the orders table and necessary triggers for real-time updates

-- Create the orders table with required fields
CREATE TABLE IF NOT EXISTS orders (
    id SERIAL PRIMARY KEY,
    customer_name VARCHAR(255) NOT NULL,
    product_name VARCHAR(255) NOT NULL,
    status VARCHAR(50) NOT NULL CHECK (status IN ('pending', 'shipped', 'delivered')),
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create an index on status for better query performance
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);

-- Create an index on updated_at for sorting
CREATE INDEX IF NOT EXISTS idx_orders_updated_at ON orders(updated_at);

-- Function to notify clients about order changes
CREATE OR REPLACE FUNCTION notify_order_changes()
RETURNS TRIGGER AS $$
BEGIN
    -- Notify about INSERT operations
    IF TG_OP = 'INSERT' THEN
        PERFORM pg_notify('order_changes', 
            json_build_object(
                'operation', 'INSERT',
                'id', NEW.id,
                'customer_name', NEW.customer_name,
                'product_name', NEW.product_name,
                'status', NEW.status,
                'updated_at', NEW.updated_at
            )::text
        );
        RETURN NEW;
    END IF;
    
    -- Notify about UPDATE operations
    IF TG_OP = 'UPDATE' THEN
        PERFORM pg_notify('order_changes', 
            json_build_object(
                'operation', 'UPDATE',
                'id', NEW.id,
                'customer_name', NEW.customer_name,
                'product_name', NEW.product_name,
                'status', NEW.status,
                'updated_at', NEW.updated_at,
                'old_status', OLD.status
            )::text
        );
        RETURN NEW;
    END IF;
    
    -- Notify about DELETE operations
    IF TG_OP = 'DELETE' THEN
        PERFORM pg_notify('order_changes', 
            json_build_object(
                'operation', 'DELETE',
                'id', OLD.id,
                'customer_name', OLD.customer_name,
                'product_name', OLD.product_name,
                'status', OLD.status,
                'updated_at', OLD.updated_at
            )::text
        );
        RETURN OLD;
    END IF;
    
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for order changes
DROP TRIGGER IF EXISTS order_changes_trigger ON orders;
CREATE TRIGGER order_changes_trigger
    AFTER INSERT OR UPDATE OR DELETE ON orders
    FOR EACH ROW EXECUTE FUNCTION notify_order_changes();

-- Insert some sample data for testing
INSERT INTO orders (customer_name, product_name, status) VALUES
    ('John Doe', 'Laptop', 'pending'),
    ('Jane Smith', 'Phone', 'shipped'),
    ('Bob Johnson', 'Tablet', 'delivered'),
    ('Alice Brown', 'Headphones', 'pending')
ON CONFLICT DO NOTHING;

-- Display setup completion message
SELECT 'Database setup completed successfully!' as message;
