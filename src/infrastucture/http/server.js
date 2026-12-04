
const express = require('express');
const cors = require('cors');

const { 
  kioskController,
  productController,
  planogramController,
  transactionController,
} = require('../container');

const kioskRoutes = require('../../interface/http/api/kiosk');
const productRoutes = require('../../interface/http/api/product');
const planogramRoutes = require('../../interface/http/api/planogram');
const transactionRoutes = require('../../interface/http/api/transaction');

const errorHandler = require('../../interface/middleware/error-handler');
const multerError = require('../../interface/middleware/multer-error');


const app = express();

// CORS
const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((origin) => origin.trim())
  : [];

app.use(cors({
  origin: allowedOrigins.length ? allowedOrigins : true,
  methods: [
    'GET',
    'POST',
    'PUT',
    'PATCH',
    'DELETE',
    'OPTIONS',
  ],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
  ],
  credentials: true,
}));

// Request parser
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'SVM API is running',
  });
});

// API Routes
app.use('/api/kiosk', kioskRoutes(kioskController));
app.use('/api/product', productRoutes(productController));
app.use('/api/planogram', planogramRoutes(planogramController));
app.use('/api/transaction', transactionRoutes(transactionController));

// 404
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint not found',
    data: null,
  });
});

// Error Handler - must be last
app.use(multerError);
app.use(errorHandler);

module.exports = app;
