// require("dotenv").config();
// require("./config/db.conn");
// const express = require("express");
// const app = express();
// const fs = require('fs');
// const cors = require('cors');
// const path = require('path');

// // const puppeteer = require('puppeteer');
// // app.use(bodyParser.json());

// // Handle error
// const errorHandler = require("./middleware/errorhandler.middleware");

// app.use(require('cors'));  //({ origin: '*' })
// app.use(express.json());
// app.use(express.urlencoded({ extended: false }));

// // Contain all routes
// app.use("/api", require("./routers/index"));

// // app.use("/uploads", express.static("uploads"));.
// app.use("/uploads", express.static("uploads"))

// // Handle error which come from the any routes
// app.use(errorHandler);

// const pdfDir = path.join(__dirname, "generated-pdfs");
// if (!fs.existsSync(pdfDir)) {
//     fs.mkdirSync(pdfDir);
// }
// app.use("/invoice", express.static(path.join(__dirname, "controllers/invoice/generated-pdfs")));

// app.use('/images', express.static(path.join(__dirname, 'images')));

// // Listen to the port
// app.listen(process.env.PORT, () => {
//     console.log(`🚀 SERVER RUNNING ON PORT: ${process.env.PORT} 🚀`);
// });

// // Use CORS
// app.use(cors({
//     origin: ['http://localhost:3000'], // allow your frontend dev origin
//     methods: ['GET', 'POST', 'PUT', 'DELETE'],
//     credentials: true
// }));

require('dotenv').config();
require('./config/db.conn');
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const app = express();

//connection();
const port = process.env.PORT || 5000;
const allowedOrigins = [
  process.env.FRONTEND_URL || 'http://localhost:3000',
  'http://localhost:4000',
  'http://localhost:5000',
  'http://localhost:5173',
];

// ✅ CORS MUST BE FIRST
const corsOptions = {
  origin: allowedOrigins,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  credentials: true,
};
//const cors = require("cors");
//app.use(corsOptions({
//origin: ["http://localhost:3000", "https://your-frontend-domain.com"],
//credentials: true
//}));

// mongoose.connect(process.env.MONGO_URI)
// .then(()=>{
//   console.log('Connect');
// })
// .catch((error)=>{
//   console.log(error.message);
// })
// console.log('MongoDB URL:', process.env.MONGO_URL); // debugging

// mongoose.connect(process.env.MONGO_URL)
//   .then(() => console.log('MongoDB connected'))
//   .catch(err => console.error('MongoDB connection error:', err));

app.use(cors(corsOptions));
app.options('*', cors(corsOptions)); // ✅ handle preflight

// ✅ Body parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ✅ Routes
app.use('/api', require('./routers/index'));

// ✅ Static files
app.use('/uploads', express.static('uploads'));
app.use(
  '/invoice',
  express.static(path.join(__dirname, 'controllers/invoice/generated-pdfs'))
);
app.use('/images', express.static(path.join(__dirname, 'images')));

// ✅ Error handler
const errorHandler = require('./middleware/errorhandler.middleware');
app.use(errorHandler);

// ✅ Ensure PDF dir exists
const pdfDir = path.join(__dirname, 'controllers/invoice/generated-pdfs');
fs.mkdirSync(pdfDir, { recursive: true });

// ✅ Start server
app.listen(port, () => {
  console.log(` SERVER RUNNING ON PORT: ${port} `);
});
