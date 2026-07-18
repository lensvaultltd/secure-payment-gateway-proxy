const express = require('express');
const { createProxyMiddleware, responseInterceptor } = require('http-proxy-middleware');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');

const app = express();
app.use(cors());

// Mock Secure Vault (In-Memory for Demo, typically Redis/Postgres)
const SecureVault = {};

// Body parsing middleware to inspect requests BEFORE they hit the proxy
app.use(express.json());

app.post('/checkout', (req, res, next) => {
    const rawBody = req.body;
    
    // 1. Intercept and Extract Sensitive PAN
    if (rawBody && rawBody.credit_card_number) {
        const pan = rawBody.credit_card_number;
        
        // 2. Generate Safe Token
        const safeToken = `tok_${uuidv4()}`;
        
        // 3. Store in Vault (Simulating Encryption at Rest)
        SecureVault[safeToken] = `ENCRYPTED_AES256GCM_${pan}`;
        console.log(`[PROXY] Intercepted PAN. Generated Token: ${safeToken}`);
        
        // 4. Mutate Request Payload to remove PAN and insert Token
        delete req.body.credit_card_number;
        req.body.payment_token = safeToken;
    }
    
    // Proxy the mutated request to the E-Commerce API
    next();
});

// Proxy Configuration
const backendProxy = createProxyMiddleware({
    target: 'http://ecommerce-api:8080',
    changeOrigin: true,
    pathRewrite: { '^/checkout': '/api/orders' },
    onProxyReq: (proxyReq, req, res) => {
        // We must manually write the mutated JSON body back into the proxy stream
        if (req.body) {
            const bodyData = JSON.stringify(req.body);
            proxyReq.setHeader('Content-Type', 'application/json');
            proxyReq.setHeader('Content-Length', Buffer.byteLength(bodyData));
            proxyReq.write(bodyData);
        }
    }
});

app.use('/checkout', backendProxy);

app.get('/vault/state', (req, res) => {
    // Expose vault state purely for the Dashboard UI demo
    res.json(SecureVault);
});

app.listen(8000, () => console.log('PCI Tokenization Proxy running on port 8000'));
