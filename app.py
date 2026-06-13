import os
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from openai import OpenAI

app = Flask(__name__)
CORS(app)

client = OpenAI(api_key=os.environ.get("OPENAI_API_KEY", "default-dummy-key"))

# In-memory database
tourists = {}
next_user_id = 1

# Mock Data
hotels_data = [
    {"id": 1, "name": "Grand Imperial Hotel", "price": "$250/night", "rating": 4.8},
    {"id": 2, "name": "Royal Crown Resort", "price": "$320/night", "rating": 4.9},
    {"id": 3, "name": "Heritage Suites", "price": "$180/night", "rating": 4.5}
]

food_data = [
    {"id": 1, "name": "The Golden Fork", "cuisine": "Fine Dining", "rating": 4.9},
    {"id": 2, "name": "Spice Route", "cuisine": "Local Authentic", "rating": 4.7},
    {"id": 3, "name": "Ocean View Cafe", "cuisine": "Seafood", "rating": 4.6}
]

destinations_data = [
    {"id": 1, "name": "Historical Fort", "status": "Safe", "crowd": "Low"},
    {"id": 2, "name": "City Museum", "status": "Safe", "crowd": "Medium"},
    {"id": 3, "name": "Sunset Peak", "status": "Caution: High Winds", "crowd": "High"}
]

@app.route('/')
def index():
    return send_from_directory('.', 'index.html')

@app.route('/<path:path>')
def serve_static(path):
    return send_from_directory('.', path)

@app.route('/register', methods=['POST'])
def register():
    global next_user_id
    data = request.json
    if not data or 'name' not in data:
        return jsonify({"error": "Name is required"}), 400
    
    user_id = str(next_user_id)
    tourists[user_id] = {
        "user_id": user_id,
        "name": data['name'],
        "location": "Unknown",
        "status": "Safe",
        "safety_score": 100
    }
    next_user_id += 1
    return jsonify({"user_id": user_id, "message": "Registration successful"}), 201

@app.route('/location', methods=['POST'])
def update_location():
    data = request.json
    if not data or 'user_id' not in data or 'location' not in data:
        return jsonify({"error": "user_id and location are required"}), 400
    
    user_id = str(data['user_id'])
    if user_id not in tourists:
        return jsonify({"error": "User not found"}), 404
    
    location_str = str(data['location'])

    tourists[user_id]['location'] = location_str
    
    # Real AI Logic integration evaluating the risk of the location
    try:
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {"role": "system", "content": "You are a safety evaluation assistant. Given a location name, determine if it poses a risk to a tourist. Answer with EXACTLY one word: 'RISK' or 'SAFE'. Assume 'dark alley' or 'unsafe neighborhood' or 'combat zone' is RISK. Assume 'museum', 'hotel', 'restaurant', 'park', and normal tourist places are SAFE."},
                {"role": "user", "content": f"Location: {location_str}"}
            ],
            max_tokens=5,
            temperature=0.0
        )
        ai_assessment = response.choices[0].message.content.strip().upper()
    except Exception as e:
        print("OpenAI error:", e)
        ai_assessment = "SAFE" # Default to safe to avoid blocking the app on error

    if "RISK" in ai_assessment:
        tourists[user_id]['status'] = "RISK"
        tourists[user_id]['safety_score'] = max(0, tourists[user_id]['safety_score'] - 10)
    elif tourists[user_id]['status'] != "SOS": # Only revert to safe if not in SOS
        tourists[user_id]['status'] = "Safe"
        tourists[user_id]['safety_score'] = min(100, tourists[user_id]['safety_score'] + 5)
        
    return jsonify({"message": "Location updated", "user": tourists[user_id]}), 200

@app.route('/panic', methods=['POST'])
def panic():
    data = request.json
    if not data or 'user_id' not in data:
        return jsonify({"error": "user_id is required"}), 400
    
    user_id = str(data['user_id'])
    if user_id not in tourists:
        return jsonify({"error": "User not found"}), 404
    
    tourists[user_id]['status'] = "SOS"
    tourists[user_id]['safety_score'] = 0
    return jsonify({"message": "SOS Alert Triggered!", "user": tourists[user_id]}), 200

@app.route('/dashboard', methods=['GET'])
def get_dashboard():
    return jsonify(list(tourists.values())), 200

@app.route('/hotels', methods=['GET'])
def get_hotels():
    return jsonify(hotels_data), 200

@app.route('/food', methods=['GET'])
def get_food():
    return jsonify(food_data), 200

@app.route('/destinations', methods=['GET'])
def get_destinations():
    return jsonify(destinations_data), 200

if __name__ == '__main__':
    print("Starting Smart Tourist Safety Monitoring API...")
    app.run(debug=True, host='0.0.0.0', port=5000)
