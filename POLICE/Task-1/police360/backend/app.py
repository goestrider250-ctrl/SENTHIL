
from flask import Flask, request, jsonify
from flask_cors import CORS
import mysql.connector
import requests
import re

app = Flask(__name__)
CORS(app)


# DATABASE CONNECTION
def get_db():
    return mysql.connector.connect(
        host="localhost",
        user="root",
        password="root",
        database="police360_db"
    )


# COMMON RESPONSE
def error_response(error, status=500):
    return jsonify({"error": str(error)}), status


# HOME
@app.route("/", methods=["GET"])
def home():
    return jsonify({"message": "POLICE360 Backend Running Successfully"})


# DASHBOARD
@app.route("/api/dashboard", methods=["GET"])
def dashboard():
    conn = get_db()
    cursor = conn.cursor(dictionary=True)

    try:
        cursor.execute("SELECT COUNT(*) AS total FROM crime_reports")
        crime = cursor.fetchone()["total"]

        cursor.execute("SELECT COUNT(*) AS total FROM cybercrime_reports")
        cybercrime = cursor.fetchone()["total"]

        cursor.execute("SELECT COUNT(*) AS total FROM women_safety")
        women = cursor.fetchone()["total"]

        cursor.execute("SELECT COUNT(*) AS total FROM traffic_reports")
        traffic = cursor.fetchone()["total"]

        return jsonify({
            "crime": crime,
            "cybercrime": cybercrime,
            "women": women,
            "traffic": traffic
        })

    except Exception as e:
        return error_response(e)

    finally:
        cursor.close()
        conn.close()


# RISK LEVEL
def get_risk_level(count):
    if count >= 25:
        return "Critical"
    elif count >= 15:
        return "High"
    elif count >= 8:
        return "Medium"
    return "Low"


# GET LOCATION COORDINATES
def get_location_coordinates(location):
    try:
        response = requests.get(
            "https://nominatim.openstreetmap.org/search",
            params={
                "q": str(location).strip() + ", Tamil Nadu, India",
                "format": "json",
                "limit": 1
            },
            headers={"User-Agent": "POLICE360-Hackathon/1.0"},
            timeout=10
        )

        response.raise_for_status()
        data = response.json()

        if data:
            return float(data[0]["lat"]), float(data[0]["lon"])

    except Exception as e:
        print("Location Error:", e)

    return None, None


# SOS GPS COORDINATES
def get_sos_coordinates(location):
    text = str(location).strip()

    gps = re.search(
        r"Latitude\s*:\s*(-?\d+(?:\.\d+)?).*?Longitude\s*:\s*(-?\d+(?:\.\d+)?)",
        text,
        re.IGNORECASE
    )

    if not gps:
        gps = re.fullmatch(
            r"\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*",
            text
        )

    if gps:
        latitude = float(gps.group(1))
        longitude = float(gps.group(2))

        if -90 <= latitude <= 90 and -180 <= longitude <= 180:
            return latitude, longitude

    return get_location_coordinates(text)


# NEAREST POLICE STATION
@app.route("/api/nearest-police-station", methods=["GET"])
def nearest_police_station():
    latitude = request.args.get("latitude", type=float)
    longitude = request.args.get("longitude", type=float)

    if latitude is None or longitude is None:
        return error_response("Latitude and longitude are required", 400)

    if not (-90 <= latitude <= 90 and -180 <= longitude <= 180):
        return error_response("Invalid latitude or longitude", 400)

    try:
        query = f"""
        [out:json][timeout:20];
        (
          node["amenity"="police"](around:10000,{latitude},{longitude});
          way["amenity"="police"](around:10000,{latitude},{longitude});
          relation["amenity"="police"](around:10000,{latitude},{longitude});
        );
        out center tags;
        """

        response = requests.post(
            "https://overpass-api.de/api/interpreter",
            data={"data": query},
            headers={"User-Agent": "POLICE360/1.0"},
            timeout=25
        )
        response.raise_for_status()
        stations = response.json().get("elements", [])

        if not stations:
            return error_response("No police station found within 10 km", 404)

        from math import radians, sin, cos, sqrt, atan2

        def get_station_coordinates(station):
            if station.get("lat") is not None and station.get("lon") is not None:
                return float(station["lat"]), float(station["lon"])

            center = station.get("center", {})
            if center.get("lat") is not None and center.get("lon") is not None:
                return float(center["lat"]), float(center["lon"])

            return None

        def distance_km(station_lat, station_lon):
            earth_radius = 6371.0
            lat1 = radians(latitude)
            lat2 = radians(station_lat)
            delta_lat = radians(station_lat - latitude)
            delta_lon = radians(station_lon - longitude)

            value = (
                sin(delta_lat / 2) ** 2
                + cos(lat1) * cos(lat2) * sin(delta_lon / 2) ** 2
            )
            return 2 * earth_radius * atan2(sqrt(value), sqrt(1 - value))

        nearest = None
        nearest_distance = None
        nearest_coordinates = None

        for station in stations:
            coordinates = get_station_coordinates(station)
            if coordinates is None:
                continue

            station_lat, station_lon = coordinates
            distance = distance_km(station_lat, station_lon)

            if nearest_distance is None or distance < nearest_distance:
                nearest = station
                nearest_distance = distance
                nearest_coordinates = coordinates

        if nearest is None:
            return error_response("Police station coordinates are unavailable", 404)

        station_lat, station_lon = nearest_coordinates
        station_tags = nearest.get("tags", {})

        return jsonify({
            "name": station_tags.get("name", "Nearby Police Station"),
            "distance_km": round(nearest_distance, 2),
            "maps_url": (
                "https://www.google.com/maps/search/?api=1&query="
                f"{station_lat},{station_lon}"
            )
        })

    except requests.RequestException as e:
        return error_response("Police station service is temporarily unavailable: " + str(e), 502)
    except Exception as e:
        return error_response(e)


# =================================
# CRIME ANALYSIS
# =================================

# ADD CRIME
@app.route("/api/crime", methods=["POST"])
def add_crime():
    data = request.get_json() or {}

    crime_type = data.get("crime_type")
    description = data.get("description")
    location = data.get("location")

    if not crime_type or not description or not location:
        return error_response("All fields are required", 400)

    conn = get_db()
    cursor = conn.cursor(dictionary=True)

    try:
        cursor.execute(
            "SELECT id, crime_count FROM crime_locations WHERE area_name=%s",
            (location,)
        )
        area = cursor.fetchone()

        if area:
            new_count = area["crime_count"] + 1
            risk = get_risk_level(new_count)

            cursor.execute("""
                UPDATE crime_locations
                SET crime_count=%s, risk_level=%s
                WHERE id=%s
            """, (new_count, risk, area["id"]))

        else:
            latitude, longitude = get_location_coordinates(location)

            cursor.execute("""
                INSERT INTO crime_locations
                (area_name, crime_count, risk_level, latitude, longitude)
                VALUES (%s, %s, %s, %s, %s)
            """, (location, 1, "Low", latitude, longitude))

        cursor.execute("""
            INSERT INTO crime_reports
            (crime_type, description, location, status)
            VALUES (%s, %s, %s, %s)
        """, (crime_type, description, location, "Pending"))

        conn.commit()
        return jsonify({"message": "Crime Report Added Successfully"}), 201

    except Exception as e:
        conn.rollback()
        return error_response(e)

    finally:
        cursor.close()
        conn.close()


# GET CRIME REPORTS
@app.route("/api/crime-alerts", methods=["GET"])
def get_crime_alerts():
    conn = get_db()
    cursor = conn.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT id, crime_type, description, location,
            status, reported_date
            FROM crime_reports
            ORDER BY id DESC
        """)

        data = cursor.fetchall()

        for item in data:
            item["reported_date"] = str(item["reported_date"])

        return jsonify(data)

    except Exception as e:
        return error_response(e)

    finally:
        cursor.close()
        conn.close()


# UPDATE CRIME STATUS
@app.route("/api/crime-status/<int:id>", methods=["PUT"])
def update_crime_status(id):
    data = request.get_json() or {}
    status = data.get("status")

    if status not in ["Pending", "Under Investigation", "Resolved"]:
        return error_response("Invalid status", 400)

    conn = get_db()
    cursor = conn.cursor()

    try:
        cursor.execute("""
            UPDATE crime_reports
            SET status=%s WHERE id=%s
        """, (status, id))

        if cursor.rowcount == 0:
            cursor.execute("SELECT id FROM crime_reports WHERE id=%s", (id,))
            if not cursor.fetchone():
                return error_response("Crime report not found", 404)

        conn.commit()
        return jsonify({"message": "Crime Status Updated"})

    except Exception as e:
        conn.rollback()
        return error_response(e)

    finally:
        cursor.close()
        conn.close()


# GET CRIME LOCATIONS
@app.route("/api/crime-locations", methods=["GET"])
def get_crime_locations():
    conn = get_db()
    cursor = conn.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT area_name, crime_count, risk_level, latitude, longitude
            FROM crime_locations
            ORDER BY crime_count DESC
        """)

        return jsonify(cursor.fetchall())

    except Exception as e:
        return error_response(e)

    finally:
        cursor.close()
        conn.close()


# CRIME PREDICTION
@app.route("/api/crime-prediction", methods=["GET"])
def crime_prediction():
    conn = get_db()
    cursor = conn.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT area_name, crime_count, risk_level, latitude, longitude
            FROM crime_locations
            ORDER BY crime_count DESC
        """)

        locations = cursor.fetchall()

        for item in locations:
            item["prediction"] = (
                "High Risk" if item["crime_count"] >= 15
                else "Moderate Risk" if item["crime_count"] >= 8
                else "Low Risk"
            )

        return jsonify(locations)

    except Exception as e:
        return error_response(e)

    finally:
        cursor.close()
        conn.close()


# =================================
# CYBERCRIME MANAGEMENT
# =================================

# ADD CYBERCRIME
@app.route("/api/cybercrime", methods=["POST"])
def add_cybercrime():
    data = request.get_json() or {}

    url = data.get("url")
    threat_type = data.get("threat_type")
    description = data.get("description")

    if not url or not threat_type or not description:
        return error_response("All fields are required", 400)

    conn = get_db()
    cursor = conn.cursor()

    try:
        cursor.execute("""
            INSERT INTO cybercrime_reports
            (url, threat_type, description)
            VALUES (%s, %s, %s)
        """, (url, threat_type, description))

        conn.commit()

        return jsonify({
            "message": "Cybercrime Report Added Successfully"
        }), 201

    except Exception as e:
        conn.rollback()
        return error_response(e)

    finally:
        cursor.close()
        conn.close()


# GET CYBERCRIME
@app.route("/api/cybercrime", methods=["GET"])
def get_cybercrime():
    conn = get_db()
    cursor = conn.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT id, url, threat_type, description, status, created_at
            FROM cybercrime_reports
            ORDER BY id DESC
        """)

        data = cursor.fetchall()

        for item in data:
            if item.get("created_at"):
                item["created_at"] = str(item["created_at"])

        return jsonify(data)

    except Exception as e:
        return error_response(e)

    finally:
        cursor.close()
        conn.close()


# UPDATE CYBERCRIME
@app.route("/api/cybercrime/<int:id>", methods=["PUT"])
def update_cybercrime(id):
    data = request.get_json() or {}

    url = data.get("url")
    threat_type = data.get("threat_type")
    description = data.get("description")
    status = data.get("status")

    if not url or not threat_type or not description:
        return error_response("All fields are required", 400)

    if status not in ["Pending", "Under Investigation", "Resolved"]:
        return error_response("Invalid status", 400)

    conn = get_db()
    cursor = conn.cursor()

    try:
        cursor.execute("""
            UPDATE cybercrime_reports
            SET url=%s,
                threat_type=%s,
                description=%s,
                status=%s
            WHERE id=%s
        """, (url, threat_type, description, status, id))

        if cursor.rowcount == 0:
            cursor.execute(
                "SELECT id FROM cybercrime_reports WHERE id=%s",
                (id,)
            )

            if not cursor.fetchone():
                return error_response("Cybercrime report not found", 404)

        conn.commit()

        return jsonify({
            "message": "Cybercrime Report Updated"
        })

    except Exception as e:
        conn.rollback()
        return error_response(e)

    finally:
        cursor.close()
        conn.close()


# DELETE CYBERCRIME
@app.route("/api/cybercrime/<int:id>", methods=["DELETE"])
def delete_cybercrime(id):
    conn = get_db()
    cursor = conn.cursor()

    try:
        cursor.execute(
            "DELETE FROM cybercrime_reports WHERE id=%s",
            (id,)
        )

        if cursor.rowcount == 0:
            return error_response("Cybercrime report not found", 404)

        conn.commit()

        return jsonify({
            "message": "Cybercrime Report Deleted"
        })

    except Exception as e:
        conn.rollback()
        return error_response(e)

    finally:
        cursor.close()
        conn.close()


# =================================
# WOMEN SAFETY MANAGEMENT
# =================================

# GET WOMEN SAFETY
@app.route("/api/women-safety", methods=["GET"])
def get_women_safety():
    conn = get_db()
    cursor = conn.cursor(dictionary=True)

    try:
        cursor.execute("SELECT * FROM women_safety ORDER BY id DESC")
        data = cursor.fetchall()

        for item in data:
            if item.get("created_at"):
                item["created_at"] = str(item["created_at"])

        return jsonify(data)

    except Exception as e:
        return error_response(e)

    finally:
        cursor.close()
        conn.close()


# ADD WOMEN SAFETY
@app.route("/api/women-safety", methods=["POST"])
def add_women_safety():
    data = request.get_json() or {}

    name = data.get("name")
    phone = data.get("phone")
    location = data.get("location")

    if not name or not phone or not location:
        return error_response("All fields are required", 400)

    conn = get_db()
    cursor = conn.cursor()

    try:
        latitude, longitude = get_sos_coordinates(location)

        cursor.execute("""
            INSERT INTO women_safety
            (name, phone, location, emergency_status, latitude, longitude)
            VALUES (%s, %s, %s, %s, %s, %s)
        """, (
            name,
            phone,
            location,
            "Active",
            latitude,
            longitude
        ))

        conn.commit()

        return jsonify({
            "message": "Women Safety Report Added",
            "latitude": latitude,
            "longitude": longitude
        }), 201

    except Exception as e:
        conn.rollback()
        return error_response(e)

    finally:
        cursor.close()
        conn.close()


# UPDATE WOMEN SAFETY
@app.route("/api/women-safety/<int:id>", methods=["PUT"])
def update_women_safety(id):
    data = request.get_json() or {}

    name = data.get("name")
    phone = data.get("phone")
    location = data.get("location")
    status = data.get("emergency_status")

    if not name or not phone or not location:
        return error_response("All fields are required", 400)

    if status not in ["Active", "Resolved"]:
        return error_response("Invalid emergency status", 400)

    conn = get_db()
    cursor = conn.cursor()

    try:
        latitude, longitude = get_sos_coordinates(location)

        cursor.execute("""
            UPDATE women_safety
            SET name=%s,
                phone=%s,
                location=%s,
                emergency_status=%s,
                latitude=%s,
                longitude=%s
            WHERE id=%s
        """, (
            name,
            phone,
            location,
            status,
            latitude,
            longitude,
            id
        ))

        if cursor.rowcount == 0:
            cursor.execute("SELECT id FROM women_safety WHERE id=%s", (id,))
            if not cursor.fetchone():
                return error_response("Alert not found", 404)

        conn.commit()

        return jsonify({
            "message": "Women Safety Report Updated",
            "latitude": latitude,
            "longitude": longitude
        })

    except Exception as e:
        conn.rollback()
        return error_response(e)

    finally:
        cursor.close()
        conn.close()


# DELETE WOMEN SAFETY
@app.route("/api/women-safety/<int:id>", methods=["DELETE"])
def delete_women_safety(id):
    conn = get_db()
    cursor = conn.cursor()

    try:
        cursor.execute("DELETE FROM women_safety WHERE id=%s", (id,))

        if cursor.rowcount == 0:
            return error_response("Alert not found", 404)

        conn.commit()
        return jsonify({"message": "Women Safety Report Deleted"})

    except Exception as e:
        conn.rollback()
        return error_response(e)

    finally:
        cursor.close()
        conn.close()


# =================================
# TRAFFIC MANAGEMENT
# =================================

# ADD TRAFFIC
@app.route("/api/traffic", methods=["POST"])
def add_traffic():
    data = request.get_json() or {}

    vehicle = data.get("vehicle_number")
    issue = data.get("issue_type")
    description = data.get("description")
    location = data.get("location")

    if not vehicle or not issue or not description or not location:
        return error_response("All fields are required", 400)

    conn = get_db()
    cursor = conn.cursor()

    try:
        cursor.execute("""
            INSERT INTO traffic_reports
            (vehicle_number, issue_type, description, location, status)
            VALUES (%s, %s, %s, %s, %s)
        """, (vehicle, issue, description, location, "Pending"))

        conn.commit()
        return jsonify({"message": "Traffic Report Added"}), 201

    except Exception as e:
        conn.rollback()
        return error_response(e)

    finally:
        cursor.close()
        conn.close()


# GET TRAFFIC
@app.route("/api/traffic", methods=["GET"])
def get_traffic():
    conn = get_db()
    cursor = conn.cursor(dictionary=True)

    try:
        cursor.execute("SELECT * FROM traffic_reports ORDER BY id DESC")
        data = cursor.fetchall()

        for item in data:
            if item.get("created_at"):
                item["created_at"] = str(item["created_at"])

        return jsonify(data)

    except Exception as e:
        return error_response(e)

    finally:
        cursor.close()
        conn.close()


# UPDATE TRAFFIC STATUS
@app.route("/api/traffic/<int:id>", methods=["PUT"])
def update_traffic(id):
    data = request.get_json() or {}
    status = data.get("status")

    if status not in ["Pending", "Under Investigation", "Resolved"]:
        return error_response("Invalid status", 400)

    conn = get_db()
    cursor = conn.cursor()

    try:
        cursor.execute("""
            UPDATE traffic_reports
            SET status=%s WHERE id=%s
        """, (status, id))

        if cursor.rowcount == 0:
            cursor.execute("SELECT id FROM traffic_reports WHERE id=%s", (id,))
            if not cursor.fetchone():
                return error_response("Traffic report not found", 404)

        conn.commit()
        return jsonify({"message": "Traffic Status Updated"})

    except Exception as e:
        conn.rollback()
        return error_response(e)

    finally:
        cursor.close()
        conn.close()


# =================================
# OFFICER MANAGEMENT
# =================================

# GET OFFICERS
@app.route("/api/officers", methods=["GET"])
def get_officers():
    conn = get_db()
    cursor = conn.cursor(dictionary=True)

    try:
        cursor.execute("SELECT * FROM officers ORDER BY id DESC")
        return jsonify(cursor.fetchall())

    except Exception as e:
        return error_response(e)

    finally:
        cursor.close()
        conn.close()


# ADD OFFICER
@app.route("/api/officers", methods=["POST"])
def add_officer():
    data = request.get_json() or {}

    officer_id = data.get("officer_id")
    name = data.get("name")
    rank = data.get("officer_rank") or data.get("rank")
    district = data.get("district")

    if not officer_id or not name or not rank or not district:
        return error_response("All fields are required", 400)

    conn = get_db()
    cursor = conn.cursor()

    try:
        cursor.execute("""
            INSERT INTO officers
            (officer_id, name, officer_rank, district)
            VALUES (%s, %s, %s, %s)
        """, (officer_id, name, rank, district))

        conn.commit()
        return jsonify({"message": "Officer Added"}), 201

    except Exception as e:
        conn.rollback()
        return error_response(e)

    finally:
        cursor.close()
        conn.close()


# UPDATE OFFICER
@app.route("/api/officers/<int:id>", methods=["PUT"])
def update_officer(id):
    data = request.get_json() or {}

    officer_id = data.get("officer_id")
    name = data.get("name")
    rank = data.get("officer_rank") or data.get("rank")
    district = data.get("district")

    if not officer_id or not name or not rank or not district:
        return error_response("All fields are required", 400)

    conn = get_db()
    cursor = conn.cursor()

    try:
        cursor.execute("""
            UPDATE officers
            SET officer_id=%s, name=%s, officer_rank=%s, district=%s
            WHERE id=%s
        """, (officer_id, name, rank, district, id))

        if cursor.rowcount == 0:
            cursor.execute("SELECT id FROM officers WHERE id=%s", (id,))
            if not cursor.fetchone():
                return error_response("Officer not found", 404)

        conn.commit()
        return jsonify({"message": "Officer Updated"})

    except Exception as e:
        conn.rollback()
        return error_response(e)

    finally:
        cursor.close()
        conn.close()


# DELETE OFFICER
@app.route("/api/officers/<int:id>", methods=["DELETE"])
def delete_officer(id):
    conn = get_db()
    cursor = conn.cursor()

    try:
        cursor.execute("DELETE FROM officers WHERE id=%s", (id,))

        if cursor.rowcount == 0:
            return error_response("Officer not found", 404)

        conn.commit()
        return jsonify({"message": "Officer Deleted"})

    except Exception as e:
        conn.rollback()
        return error_response(e)

    finally:
        cursor.close()
        conn.close()


# =================================
# DAILY INTELLIGENCE REPORT
# =================================

@app.route("/api/daily-report", methods=["GET"])
def daily_report():
    conn = get_db()
    cursor = conn.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT COUNT(*) AS total
            FROM crime_reports
            WHERE DATE(reported_date) = CURDATE()
        """)
        crime = cursor.fetchone()["total"]

        cursor.execute("""
            SELECT COUNT(*) AS total
            FROM cybercrime_reports
            WHERE DATE(created_at) = CURDATE()
        """)
        cybercrime = cursor.fetchone()["total"]

        cursor.execute("""
            SELECT COUNT(*) AS total
            FROM women_safety
            WHERE DATE(created_at) = CURDATE()
        """)
        women = cursor.fetchone()["total"]

        cursor.execute("""
            SELECT COUNT(*) AS total
            FROM traffic_reports
            WHERE DATE(created_at) = CURDATE()
        """)
        traffic = cursor.fetchone()["total"]

        cursor.execute("""
            SELECT area_name, crime_count, risk_level, latitude, longitude
            FROM crime_locations
            WHERE risk_level IN ('High', 'Critical')
            ORDER BY crime_count DESC
        """)
        high_risk = cursor.fetchall()

        return jsonify({
            "crime": crime,
            "cybercrime": cybercrime,
            "women": women,
            "traffic": traffic,
            "high_risk_locations": high_risk
        })

    except Exception as e:
        return error_response(e)

    finally:
        cursor.close()
        conn.close()


# RUN SERVER
if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=5000,
        debug=True
    )
