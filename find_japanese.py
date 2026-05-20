import os
import requests
import json

# Get env vars
url = os.environ.get('VITE_SUPABASE_URL')
key = os.environ.get('VITE_SUPABASE_ANON_KEY')

if not url or not key:
    print("Missing Supabase env vars")
    exit(1)

def query_sql(sql):
    headers = {
        'apikey': key,
        'Authorization': f'Bearer {key}',
        'Content-Type': 'application/json'
    }
    r = requests.post(f"{url}/rest/v1/rpc/execute_sql", headers=headers, json={'query': sql})
    if r.status_code != 200:
        print(f"Error querying SQL: {r.text}")
        return []
    return r.json()

# This is a bit complex via REST, I'll use the tool instead but call it for each table.
