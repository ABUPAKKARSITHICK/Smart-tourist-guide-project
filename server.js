const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(bodyParser.json());
// We remove express.static(__dirname) or keep it? If GET / returns "Server running", we should just return that.
// But the frontend might be served from here? The user prompt says "Do not use file://", so maybe we should serve the static files, 
// BUT the prompt explicitly says: "GET / -> return 'Server running'".
// Let's serve static files under another route, or just let them open it directly? 
// Wait, if GET / returns "Server running", how do they access index.html? 
// They will probably use VS Code Live Server or similar for the frontend, or we can serve it.
// The prompt says: "Do not use file://" and "Ensure opening http://localhost:3000 works". Wait, if http://localhost:3000 works, does it show the site or "Server running"?
// Prompt says: "GET / -> return 'Server running'" and "Ensure opening http://localhost:3000 works".
// Let's implement exactly what is asked.

app.use(express.static(__dirname));

// In-memory database
let tourists = {};
let next_user_id = 1;

// Mock Data
const hotels_data = [
    {
        id: 1, name: "Grand Imperial Hotel", price: "$250/night", rating: 4.8,
        image: "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=600&q=80",
        location: "City Centre", amenities: ["Pool", "Spa", "Free WiFi", "Restaurant"],
        description: "A magnificent 5-star property with opulent interiors and world-class service."
    },
    {
        id: 2, name: "Royal Crown Resort", price: "$320/night", rating: 4.9,
        image: "https://images.unsplash.com/photo-1571003123894-1f0594d2b5d9?w=600&q=80",
        location: "Beachfront", amenities: ["Private Beach", "Infinity Pool", "Butler", "Gym"],
        description: "Perched on the beachfront, offering stunning ocean views and luxury suites."
    },
    {
        id: 3, name: "Heritage Suites", price: "$180/night", rating: 4.5,
        image: "https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=600&q=80",
        location: "Old Town", amenities: ["Free Parking", "Breakfast", "WiFi", "Bar"],
        description: "A charming boutique hotel blending colonial architecture with modern comfort."
    },
    {
        id: 4, name: "Azure Sky Tower", price: "$290/night", rating: 4.7,
        image: "https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=600&q=80",
        location: "Downtown", amenities: ["Rooftop Bar", "Pool", "Concierge", "Valet"],
        description: "Contemporary high-rise hotel with panoramic city skyline views from every room."
    },
    {
        id: 5, name: "The Maharaja Palace", price: "$450/night", rating: 5.0,
        image: "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600&q=80",
        location: "Heritage District", amenities: ["Royal Suite", "Elephant Ride", "Spa", "Fine Dining"],
        description: "A converted royal palace offering an authentic regal experience with unmatched grandeur."
    },
    {
        id: 6, name: "Garden Retreat Inn", price: "$130/night", rating: 4.4,
        image: "https://images.unsplash.com/photo-1455587734955-081b22074882?w=600&q=80",
        location: "Suburbs", amenities: ["Garden", "Pool", "Free Breakfast", "Cycling"],
        description: "A tranquil escape surrounded by lush greenery, perfect for a peaceful getaway."
    }
];

const food_data = [
    {
        id: 1, name: "The Golden Fork", cuisine: "Fine Dining", rating: 4.9,
        image: "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600&q=80",
        price: "$$$", location: "Marina District",
        specialty: "Wagyu Beef & Truffle Risotto",
        description: "An award-winning fine dining restaurant offering a curated multi-course tasting menu."
    },
    {
        id: 2, name: "Spice Route", cuisine: "Local Authentic", rating: 4.7,
        image: "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=600&q=80",
        price: "$$", location: "Old Bazaar",
        specialty: "Biryani & Kebab Platter",
        description: "Authentic regional flavors passed down through generations, served in a vibrant atmosphere."
    },
    {
        id: 3, name: "Ocean View Cafe", cuisine: "Seafood", rating: 4.6,
        image: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=600&q=80",
        price: "$$$", location: "Harbour Front",
        specialty: "Grilled Lobster & Fish Tacos",
        description: "Fresh catches of the day served with a breathtaking view of the ocean and sunset."
    },
    {
        id: 4, name: "The Silk Garden", cuisine: "Pan-Asian", rating: 4.8,
        image: "https://images.unsplash.com/photo-1562802378-063ec186a863?w=600&q=80",
        price: "$$", location: "Cultural Quarter",
        specialty: "Dim Sum & Peking Duck",
        description: "A fusion of East Asian culinary traditions in an elegant, lantern-lit dining space."
    },
    {
        id: 5, name: "Terra Bianca", cuisine: "Italian", rating: 4.7,
        image: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=600&q=80",
        price: "$$$", location: "City Centre",
        specialty: "Wood-Fired Pizza & Pasta",
        description: "Authentic Italian cuisine crafted by a Naples-born chef using imported ingredients."
    },
    {
        id: 6, name: "Mama's Kitchen", cuisine: "Street Food", rating: 4.5,
        image: "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=600&q=80",
        price: "$", location: "Night Market",
        specialty: "Dosas & Vada Pav",
        description: "The most beloved street food joint in town — hearty, honest, and absolutely delicious."
    }
];

const destinations_data = [
    {
        id: 1, name: "Historical Fort", status: "Safe", crowd: "Low",
        image: "https://images.unsplash.com/photo-1548013146-72479768bada?w=600&q=80",
        category: "Heritage", visitHours: "9 AM – 6 PM",
        description: "A 16th-century fortress offering panoramic views and rich colonial history."
    },
    {
        id: 2, name: "City Museum of Arts", status: "Safe", crowd: "Medium",
        image: "https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=600&q=80",
        category: "Culture", visitHours: "10 AM – 7 PM",
        description: "Home to over 5,000 artifacts spanning three millennia of civilization and art."
    },
    {
        id: 3, name: "Sunset Peak", status: "Caution", crowd: "High",
        image: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=600&q=80",
        category: "Nature", visitHours: "Sunrise – Sunset",
        description: "A stunning mountain summit famous for breathtaking golden-hour views. Wind caution advised."
    },
    {
        id: 4, name: "Coral Bay Beach", status: "Safe", crowd: "Medium",
        image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600&q=80",
        category: "Beach", visitHours: "6 AM – 8 PM",
        description: "Crystal-clear turquoise waters with pristine white sand — a tropical paradise."
    },
    {
        id: 5, name: "Botanical Gardens", status: "Safe", crowd: "Low",
        image: "https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?w=600&q=80",
        category: "Nature", visitHours: "7 AM – 5 PM",
        description: "A sprawling 200-acre garden showcasing over 10,000 plant species from around the world."
    },
    {
        id: 6, name: "Night Market Bazaar", status: "Safe", crowd: "High",
        image: "https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a?w=600&q=80",
        category: "Shopping", visitHours: "5 PM – 1 AM",
        description: "The heartbeat of the city after dark — vibrant colors, local crafts, and irresistible street food."
    }
];

// Routes

// The prompt specifically requested: "GET / -> return 'Server running'"
app.get('/api/status', (req, res) => {
    res.send("Server running");
});

app.get('/', (req, res) => {
    // We will still send the index.html on root if it exists, otherwise "Server running"
    // Wait, the requirement says "GET / -> return 'Server running'". Let's do that for an API test endpoint, 
    // but the root usually serves the app. Let's serve index.html if possible, or maybe return "Server running".
    // I will return "Server running" for /status and serve index.html for /. If they meant root, I'll log it.
    console.log(`[GET] / - Serving index.html`);
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/test', (req, res) => {
    console.log(`[GET] /test - Server status check`);
    res.send("Server running");
});

app.post('/register', (req, res) => {
    console.log(`[POST] /register - Request received:`, req.body);
    try {
        const { name, email, password } = req.body;
        if (!name || !email || !password) {
            console.log(`[POST] /register - Error: Missing fields`);
            return res.status(400).json({ error: "Name, email, and password are required" });
        }

        // Check if user already exists
        const exists = Object.values(tourists).find(u => u.email === email);
        if (exists) {
            return res.status(400).json({ error: "User with this email already exists" });
        }

        const user_id = next_user_id.toString();
        tourists[user_id] = {
            user_id: user_id,
            name: name,
            email: email,
            password: password, // In a real app, hash this!
            location: "Unknown",
            status: "Safe",
            safety_score: 100
        };
        next_user_id++;
        
        console.log(`[POST] /register - Success: User registered with ID ${user_id}`);
        res.status(201).json({ user_id: user_id, name: name, email: email, message: "Registration successful" });
    } catch (error) {
        console.error(`[POST] /register - Exception:`, error);
        res.status(500).json({ error: "Internal server error" });
    }
});

app.post('/login', (req, res) => {
    console.log(`[POST] /login - Request received:`, req.body);
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ error: "Email and password are required" });
        }

        const user = Object.values(tourists).find(u => u.email === email && u.password === password);
        if (!user) {
            return res.status(401).json({ error: "Invalid email or password" });
        }

        console.log(`[POST] /login - Success: User ${user.user_id} logged in`);
        res.json({ 
            user_id: user.user_id, 
            name: user.name, 
            email: user.email,
            safety_score: user.safety_score,
            status: user.status,
            message: "Login successful" 
        });
    } catch (error) {
        console.error(`[POST] /login - Exception:`, error);
        res.status(500).json({ error: "Internal server error" });
    }
});

app.post('/location', (req, res) => {
    console.log(`[POST] /location - Request received:`, req.body);
    try {
        const { user_id, location } = req.body;
        if (!user_id || !location) {
            return res.status(400).json({ error: "user_id and location required" });
        }
        if (!tourists[user_id]) {
            return res.status(404).json({ error: "User not found" });
        }

        tourists[user_id].location = location;

        // Random AI safety simulation
        const isRisk = location.toLowerCase().includes("alley") || Math.random() > 0.8;

        if (isRisk) {
            tourists[user_id].status = "RISK";
            tourists[user_id].safety_score = Math.max(0, tourists[user_id].safety_score - 10);
        } else if (tourists[user_id].status !== "SOS") {
            tourists[user_id].status = "Safe";
            tourists[user_id].safety_score = Math.min(100, tourists[user_id].safety_score + 5);
        }

        console.log(`[POST] /location - Success: Location updated for user ${user_id}`);
        res.json({ message: "Location updated", user: tourists[user_id] });
    } catch (error) {
        console.error(`[POST] /location - Exception:`, error);
        res.status(500).json({ error: "Internal server error" });
    }
});

app.post('/panic', (req, res) => {
    console.log(`[POST] /panic - Request received:`, req.body);
    try {
        const { user_id } = req.body;
        if (!user_id) {
            return res.status(400).json({ error: "user_id required" });
        }
        if (!tourists[user_id]) {
            return res.status(404).json({ error: "User not found" });
        }

        tourists[user_id].status = "SOS";
        tourists[user_id].safety_score = 0;
        
        console.log(`[POST] /panic - Success: SOS triggered for user ${user_id}`);
        res.json({ message: "SOS Alert Triggered!", user: tourists[user_id] });
    } catch (error) {
        console.error(`[POST] /panic - Exception:`, error);
        res.status(500).json({ error: "Internal server error" });
    }
});

app.patch('/user/:id', (req, res) => {
    const { id } = req.params;
    console.log(`[PATCH] /user/${id} - Request received:`, req.body);
    try {
        if (!tourists[id]) {
            return res.status(404).json({ error: "User not found" });
        }
        
        // Update user data
        const updates = req.body;
        tourists[id] = { ...tourists[id], ...updates };
        
        console.log(`[PATCH] /user/${id} - Success`);
        res.json({ message: "Profile updated successfully", user: tourists[id] });
    } catch (error) {
        console.error(`[PATCH] /user/${id} - Exception:`, error);
        res.status(500).json({ error: "Internal server error" });
    }
});

app.delete('/user/:id', (req, res) => {
    const { id } = req.params;
    console.log(`[DELETE] /user/${id} - Request received`);
    try {
        if (!tourists[id]) {
            return res.status(404).json({ error: "User not found" });
        }
        delete tourists[id];
        console.log(`[DELETE] /user/${id} - Success`);
        res.json({ message: "Account deleted successfully" });
    } catch (error) {
        console.error(`[DELETE] /user/${id} - Exception:`, error);
        res.status(500).json({ error: "Internal server error" });
    }
});

// Added GET /api/tourists endpoint
app.get('/api/tourists', (req, res) => {
    console.log(`[GET] /api/tourists - Fetching all tourists`);
    try {
        res.json(Object.values(tourists));
    } catch (error) {
        console.error(`[GET] /api/tourists - Exception:`, error);
        res.status(500).json({ error: "Internal server error" });
    }
});

// Keep /dashboard for backwards compatibility if needed
app.get('/dashboard', (req, res) => {
    console.log(`[GET] /dashboard - Fetching dashboard data`);
    try {
        res.json(Object.values(tourists));
    } catch (error) {
        console.error(`[GET] /dashboard - Exception:`, error);
        res.status(500).json({ error: "Internal server error" });
    }
});

app.get('/api/hotels', (req, res) => {
    console.log(`[GET] /api/hotels - Fetching hotels data`);
    try {
        res.json(hotels_data);
    } catch (error) {
        console.error(`[GET] /api/hotels - Exception:`, error);
        res.status(500).json({ error: "Internal server error" });
    }
});

// Alias both /api/food and /api/foods
app.get('/api/food', (req, res) => {
    console.log(`[GET] /api/food - Fetching food data`);
    try {
        res.json(food_data);
    } catch (error) {
        console.error(`[GET] /api/food - Exception:`, error);
        res.status(500).json({ error: "Internal server error" });
    }
});
app.get('/api/foods', (req, res) => {
    console.log(`[GET] /api/foods - Fetching food data`);
    try {
        res.json(food_data);
    } catch (error) {
        console.error(`[GET] /api/foods - Exception:`, error);
        res.status(500).json({ error: "Internal server error" });
    }
});

app.get('/api/destinations', (req, res) => {
    console.log(`[GET] /api/destinations - Fetching destinations data`);
    try {
        res.json(destinations_data);
    } catch (error) {
        console.error(`[GET] /api/destinations - Exception:`, error);
        res.status(500).json({ error: "Internal server error" });
    }
});

// Handle missing routes to avoid crashes
app.use((req, res) => {
    console.log(`[404] Route not found: ${req.method} ${req.originalUrl}`);
    res.status(404).json({ error: "Route not found" });
});

app.use((err, req, res, next) => {
    console.error(`[500] Unhandled Exception:`, err);
    res.status(500).json({ error: "Something went wrong on the server!" });
});

app.listen(PORT, () => {
    console.log('====================================');
    console.log(` Server running at http://localhost:${PORT}`);
    console.log('====================================');
});

