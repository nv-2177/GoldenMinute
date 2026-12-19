#!/usr/bin/env bash
set -e

API_URL="${API_URL:-http://localhost:8000}"

echo "1. Resetting GoldenMinute database..."
curl -s -X POST "$API_URL/reset" | cat
echo ""

echo "2. Triggering Data-channel crash alert near Pallikonda (NH-48)..."
curl -s -X POST "$API_URL/alert" \
  -H "Content-Type: application/json" \
  -d '{"device_id":"DEMO-01","lat":12.9089,"lng":78.9520,"speed_kmh":92,"g_force":8.4,"gyro_spike":320,"location_name":"NH-48 Pallikonda Toll","highway_km":"KM 142.4"}' | cat
echo ""

echo "3. Triggering SMS-webhook crash alert in low-signal zone..."
curl -s -X POST "$API_URL/sms-webhook" \
  -H "Content-Type: application/json" \
  -d '{"payload":"GM|12.9185|79.2450|78|7.6|critical|1734600000|DEMO-SMS-02"}' | cat
echo ""

echo "Demo scenario complete. Open http://localhost:5173/dashboard to view live dispatch."
