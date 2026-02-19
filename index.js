const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();


const app = express();
app.use(cors());
app.use(express.json());


// --- 2. DATABASE CONNECTION ---
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('✅ MongoDB Connected Successfully'))
    .catch((err) => { 
        console.error('❌ DB Connection Error:', err); 
        process.exit(1); 
    });

// --- 3. SCHEMA & MODEL ---
const billSchema = new mongoose.Schema({
    billNo: { type: String, required: true, unique: true },
    date: { type: Date, default: Date.now }, // Created Time (Fixed)
    updatedAt: { type: Date },               // Last Edited Time (Changes on update)
    customerName: { type: String, default: '' },
    customerPhone: { type: String, default: '' },
    items: [
        {
            name: { type: String, required: true },
            rate: { type: Number, required: true },
            qty: { type: Number, required: true },
            total: { type: Number, required: true }
        }
    ],
    subTotal: { type: Number, required: true },
    discount: { type: Number, default: 0 },
    gstAmount: { type: Number, default: 0 },
    grandTotal: { type: Number, required: true }
});

const Bill = mongoose.model('Bill', billSchema);

// --- 4. API ROUTES ---

// ROUTE 1: SAVE NEW BILL
app.post('/api/save-bill', async (req, res) => {
    try {
        const newBill = new Bill(req.body);
        const savedBill = await newBill.save();
        console.log(`[SAVED] Bill #${savedBill.billNo}`);
        res.status(201).json({ message: 'Bill saved successfully!', id: savedBill._id });
    } catch (error) {
        console.error("Error saving bill:", error);
        res.status(500).json({ message: 'Failed to save bill', error: error.message });
    }
});

// ROUTE 2: SEARCH BILL (For Editing)
app.get('/api/bills/:billNo', async (req, res) => {
    try {
        const bill = await Bill.findOne({ billNo: req.params.billNo });
        if (!bill) {
            return res.status(404).json({ message: 'Bill not found' });
        }
        res.json(bill);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// ROUTE 3: UPDATE BILL
app.put('/api/bills/:billNo', async (req, res) => {
    try {
        const updates = req.body;
        
        // 1. Set the Update Time
        updates.updatedAt = new Date();
        
        // 2. Protect specific fields (Cannot change original Bill No or Creation Date)
        delete updates.billNo;
        delete updates.date;

        // 3. Find and Update
        const updatedBill = await Bill.findOneAndUpdate(
            { billNo: req.params.billNo },
            { $set: updates },
            { new: true } // This option returns the updated document
        );

        if (!updatedBill) {
            return res.status(404).json({ message: 'Bill not found to update' });
        }

        console.log(`[UPDATED] Bill #${req.params.billNo}`);
        res.json({ message: 'Bill Updated Successfully!', bill: updatedBill });

    } catch (error) {
        console.error("Error updating bill:", error);
        res.status(500).json({ message: 'Failed to update bill', error: error.message });
    }
});
// ROUTE 4: GET ALL BILLS (Business Tracker)
app.get('/api/all-bills', async (req, res) => {
    try {
        // Fetch all bills and sort by Date (Newest First)
        const bills = await Bill.find().sort({ date: -1 });
        res.json(bills);
    } catch (error) {
        console.error("Error fetching bills:", error);
        res.status(500).json({ message: "Failed to fetch data" });
    }
});

// --- 5. START SERVER ---
const PORT = 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));