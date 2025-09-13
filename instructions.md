What We Are Building
A backend service that pushes real-time updates to clients whenever the orders table changes, without client polling.

Technologies We Will Use
Neon DB (serverless Postgres with LISTEN/NOTIFY support)

Node.js (express, pg, socket.io) backend

Simple Socket.IO JS client

Steps to Build
1. Setup Neon DB
Create orders table and Postgres triggers using pg_notify.

Ensure persistent connection by disabling Neon’s scale-to-zero or bypassing pooling.

2. Backend 
Use Node.js to connect and LISTEN to Neon DB notifications.

Broadcast changes over WebSockets with Socket.IO.

3. Client
Build basic JS client connecting to backend WebSocket.

Display received real-time order updates.

4. Run & Test
Run backend and client concurrently in Cursor terminal.

Confirm live updates on DB changes.


5.Database Changes – Assume you have a table called 'orders' with fields:
id (int, primary key), customer_name (string), product_name (string),
status (string: 'pending', 'shipped', 'delivered'), updated_at (timestamp).
Any insert/update/delete on this table should trigger an update to
clients.


!IMPORTANT:
Design Thinking –consider scalability and efficiency
Code Quality – code SHOULD BE clean, modular, and readable