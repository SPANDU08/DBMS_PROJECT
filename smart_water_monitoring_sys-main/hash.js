const bcrypt = require("bcrypt");

// REGISTER USER
const registerUser = async (req, res) => {
    try {
        const { username, password, role } = req.body;

        // Hash the user's own password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Save user in DB
        const newUser = await User.create({
            username,
            password: hashedPassword,
            role,
        });

        res.status(201).json({
            message: "User registered successfully",
            user: {
                id: newUser.id,
                username: newUser.username,
                role: newUser.role,
            },
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};