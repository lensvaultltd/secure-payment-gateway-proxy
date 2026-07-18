const express = require('express');
const app = express();
app.use(express.json());

// Mock Database representing the E-Commerce Order table
const OrderDatabase = [];

app.post('/api/orders', (req, res) => {
    const payload = req.body;
    console.log("[E-COMMERCE API] Received Order Payload:", payload);
    
    // The API should NEVER see the raw credit_card_number. 
    // It should only see the 'payment_token' injected by the proxy.
    
    if (payload.credit_card_number) {
        console.error("FATAL: PCI-DSS VIOLATION. Raw PAN hit the backend!");
        return res.status(500).json({ error: "PCI Compliance Violation" });
    }

    const orderRecord = {
        order_id: `ORD_${Math.floor(Math.random() * 10000)}`,
        amount: payload.amount,
        payment_token: payload.payment_token, // Safe token stored in main DB
        status: "PROCESSING"
    };
    
    OrderDatabase.push(orderRecord);
    
    res.json({ 
        message: "Order received successfully", 
        order: orderRecord,
        backend_note: "Notice that I never saw the raw credit card number! I am completely out of PCI scope."
    });
});

app.get('/api/database', (req, res) => {
    // Expose DB state purely for the Dashboard UI demo
    res.json(OrderDatabase);
});

app.listen(8080, () => console.log('E-Commerce Backend API running on port 8080'));
