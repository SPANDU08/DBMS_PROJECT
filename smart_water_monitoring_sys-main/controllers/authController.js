const db = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

exports.login = async (req, res) => {
    let { username, password } = req.body;
    if (username) username = username.trim();

    try {
        console.log('Login Attempt:', { username, passwordLength: password ? password.length : 0 });
        const [users] = await db.execute('SELECT * FROM users WHERE username = ?', [username]);
        
        if (users.length === 0) {
            console.log('Login Failed: User not found ->', username);
            return res.status(401).json({ message: 'Invalid username or password' });
        }

        const user = users[0];
        console.log('User found in DB:', { 
            id: user.user_id, 
            username: user.username, 
            role: user.role,
            storedPasswordHash: user.password.substring(0, 10) + '...'
        });
        
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            console.log('Login Failed: Password mismatch for user ->', username);
            return res.status(401).json({ message: 'Invalid username or password' });
        }
        
        console.log('Login Successful for:', username);

        const token = jwt.sign(
            { id: user.user_id, role: user.role, username: user.username },
            process.env.JWT_SECRET,
            { expiresIn: '1d' }
        );

        res.json({
            token,
            user: { id: user.user_id, username: user.username, role: user.role }
        });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.register = async (req, res) => {
    const { full_name, address, phone, email, zone_id, meter_id, connection_type, password } = req.body;
    const connection = await db.getConnection();
    
    try {
        console.log('Registration Request received:', { full_name, email, phone, meter_id });
        await connection.beginTransaction();

        // 1. Create User account
        if (!password) {
            return res.status(400).json({ message: 'Password is required' });
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        const usernameForUser = (email || phone).trim();
        
        const [userResult] = await connection.execute(
            'INSERT INTO users (username, password, role) VALUES (?, ?, ?)',
            [usernameForUser, hashedPassword, 'consumer']
        );
        const userId = userResult.insertId;

        // 2. Create Consumer profile
        const [consumerResult] = await connection.execute(
            'INSERT INTO consumers (user_id, full_name, address, phone, email, zone_id) VALUES (?, ?, ?, ?, ?, ?)',
            [userId, full_name, address || '', phone, email, zone_id]
        );
        const consumerId = consumerResult.insertId;

        // 3. Create Water Connection
        await connection.execute(
            'INSERT INTO water_connections (consumer_id, meter_id, connection_type, installation_date) VALUES (?, ?, ?, CURDATE())',
            [consumerId, meter_id, connection_type || 'Domestic']
        );

        await connection.commit();
        console.log('Registration Successful for:', usernameForUser);
        res.status(201).json({ message: 'Registration successful' });
    } catch (error) {
        console.error('Registration Error:', error);
        if (connection) await connection.rollback();
        
        if (error.code === 'ER_DUP_ENTRY') {
            let message = 'Registration failed: Duplicate entry.';
            if (error.message.includes('users.username')) {
                message = 'This Email or Phone Number is already registered.';
            } else if (error.message.includes('water_connections.meter_id')) {
                message = 'This Meter ID is already registered to another user.';
            } else if (error.message.includes('consumers.email')) {
                message = 'This Email is already in use.';
            }
            return res.status(400).json({ message });
        }
        
        res.status(500).json({ message: 'Error during registration', error: error.message });
    } finally {
        if (connection) connection.release();
    }
};
