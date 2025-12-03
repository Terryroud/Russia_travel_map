from flask import Flask, render_template, jsonify, request, send_from_directory
import json
import os
from datetime import datetime

app = Flask(__name__)

DATA_FILE = os.environ.get('DATA_FILE', 'data.json')

def load_data():
    """Загружает данные из JSON файла"""
    if os.path.exists(DATA_FILE):
        with open(DATA_FILE, 'r', encoding='utf-8') as f:
            return json.load(f)
    return {
        "visited_regions": [],
        "last_updated": datetime.now().isoformat(),
        "total_regions": 83,
        "notes": {}
    }

def save_data(data):
    """Сохраняет данные в JSON файл"""
    data["last_updated"] = datetime.now().isoformat()

    os.makedirs(os.path.dirname(DATA_FILE) or '.', exist_ok=True)

    with open(DATA_FILE, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/data', methods=['GET'])
def get_data():
    return jsonify(load_data())

@app.route('/api/visit', methods=['POST'])
def toggle_visit():
    data = load_data()
    region_id = request.json.get('region_id')
    
    if not region_id:
        return jsonify({"error": "No region_id provided"}), 400
    
    if region_id in data["visited_regions"]:
        data["visited_regions"].remove(region_id)
        action = "removed"
    else:
        data["visited_regions"].append(region_id)
        action = "added"
    
    save_data(data)
    
    # Рассчитываем статистику
    visited_count = len(data["visited_regions"])
    percentage = round((visited_count / data["total_regions"]) * 100, 1)
    
    return jsonify({
        "action": action,
        "visited_regions": data["visited_regions"],
        "statistics": {
            "visited": visited_count,
            "total": data["total_regions"],
            "percentage": percentage,
            "remaining": data["total_regions"] - visited_count
        }
    })

@app.route('/api/note', methods=['POST'])
def save_note():
    data = load_data()
    region_id = request.json.get('region_id')
    note = request.json.get('note', '')
    
    if not region_id:
        return jsonify({"error": "No region_id provided"}), 400
    
    if note:
        data["notes"][region_id] = note
    elif region_id in data["notes"]:
        del data["notes"][region_id]
    
    save_data(data)
    return jsonify({"success": True})

@app.route('/api/reset', methods=['POST'])
def reset_data():
    data = {
        "visited_regions": [],
        "last_updated": datetime.now().isoformat(),
        "total_regions": 83,
        "notes": {}
    }
    save_data(data)
    return jsonify({"success": True})

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=False)
