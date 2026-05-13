const db = require('../config/db');

exports.getDashboard = async (req, res) => {
    const userId = req.user.id;
    try {
        // 1. Get consumer info with meter_id
        const [consumers] = await db.execute(`
            SELECT c.*, wc.meter_id 
            FROM consumers c
            LEFT JOIN water_connections wc ON c.consumer_id = wc.consumer_id
            WHERE c.user_id = ?
        `, [userId]);
        if (consumers.length === 0) return res.status(404).json({ message: 'Consumer not found' });
        const consumer = consumers[0];

        // 2. Get latest bill
        const [bills] = await db.execute(
            'SELECT * FROM bills WHERE consumer_id = ? ORDER BY created_at DESC LIMIT 1',
            [consumer.consumer_id]
        );

        // 3. Get usage history (last 6 months)
        const [usage] = await db.execute(`
            SELECT r.reading_date, r.units_consumed 
            FROM meter_readings r
            JOIN water_connections wc ON r.meter_id = wc.meter_id
            WHERE wc.consumer_id = ?
            ORDER BY r.reading_date DESC LIMIT 6
        `, [consumer.consumer_id]);

        // 4. Get complaint status
        const [complaints] = await db.execute(
            'SELECT * FROM complaints WHERE consumer_id = ? ORDER BY complaint_date DESC',
            [consumer.consumer_id]
        );

        res.json({
            profile: consumer,
            latestBill: bills[0] || null,
            usageHistory: usage.reverse(),
            complaints
        });
    } catch (error) {
        res.status(500).json({ message: 'Error fetching dashboard', error: error.message });
    }
};

exports.raiseComplaint = async (req, res) => {
    const userId = req.user.id;
    const { complaint_type, description } = req.body;
    try {
        const [consumers] = await db.execute('SELECT consumer_id FROM consumers WHERE user_id = ?', [userId]);
        const consumerId = consumers[0].consumer_id;

        await db.execute(
            'INSERT INTO complaints (consumer_id, complaint_type, description) VALUES (?, ?, ?)',
            [consumerId, complaint_type, description]
        );
        res.status(201).json({ message: 'Complaint registered successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Error raising complaint', error: error.message });
    }
};

exports.getBillHistory = async (req, res) => {
    const userId = req.user.id;
    try {
        const [consumers] = await db.execute('SELECT consumer_id FROM consumers WHERE user_id = ?', [userId]);
        const consumerId = consumers[0].consumer_id;

        const [bills] = await db.execute(
            'SELECT * FROM bills WHERE consumer_id = ? ORDER BY created_at DESC',
            [consumerId]
        );
        res.json(bills);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching bills', error: error.message });
    }
};

exports.payBill = async (req, res) => {
    const { billId } = req.body;
    try {
        await db.execute('UPDATE bills SET payment_status = "Paid" WHERE bill_id = ?', [billId]);
        res.json({ message: 'Payment successful!' });
    } catch (error) {
        res.status(500).json({ message: 'Error processing payment', error: error.message });
    }
};
