import requests
import json

url = "https://cjcyvhsmkdzburzsuxnb.supabase.co/functions/v1/analyze-thyroid"
headers = {
    "Content-Type": "application/json",
    "Authorization": "Bearer sb_publishable_ORrHp2VYJfFzxZ5upZHD-Q_qq5CFnln"
}
payload = {
    "image": "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
    "tumorSize": 1.5
}

response = requests.post(url, headers=headers, json=payload)
print(f"Status Code: {response.status_code}")
print(f"Response: {response.text}")
