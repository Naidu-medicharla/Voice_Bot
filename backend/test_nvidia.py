#!/usr/bin/env python3
"""Test NVIDIA NIM API connectivity and model availability."""

import httpx
import json
import sys
from dotenv import load_dotenv
import os

# Load .env
load_dotenv()

NVIDIA_API_KEY = os.getenv("NVIDIA_API_KEY", "").strip()
NVIDIA_BASE_URL = os.getenv("NVIDIA_BASE_URL", "").strip()
NVIDIA_MODEL = os.getenv("NVIDIA_MODEL", "").strip()

print("=" * 60)
print("NVIDIA NIM Test")
print("=" * 60)

if not NVIDIA_API_KEY:
    print("❌ NVIDIA_API_KEY is empty or not set!")
    sys.exit(1)

if not NVIDIA_BASE_URL:
    print("❌ NVIDIA_BASE_URL is empty or not set!")
    sys.exit(1)

if not NVIDIA_MODEL:
    print("❌ NVIDIA_MODEL is empty or not set!")
    sys.exit(1)

print(f"✓ API Key: {NVIDIA_API_KEY[:20]}...")
print(f"✓ Base URL: {NVIDIA_BASE_URL}")
print(f"✓ Model: {NVIDIA_MODEL}")
print()

# Test 1: Chat completions endpoint
print("Test 1: Chat Completions Endpoint")
print("-" * 60)
try:
    url = f"{NVIDIA_BASE_URL.rstrip('/')}/chat/completions"
    headers = {
        "Authorization": f"Bearer {NVIDIA_API_KEY}",
        "Content-Type": "application/json"
    }
    payload = {
        "model": NVIDIA_MODEL,
        "messages": [
            {"role": "system", "content": "You are a helpful assistant."},
            {"role": "user", "content": "Hello"}
        ]
    }
    
    print(f"POST {url}")
    r = httpx.post(url, headers=headers, json=payload, timeout=30.0)
    print(f"Status: {r.status_code}")
    
    if r.status_code == 200:
        body = r.json()
        print(f"✓ Response received!")
        print(f"Response: {json.dumps(body, indent=2)[:500]}")
    else:
        print(f"✗ Error: {r.status_code}")
        print(f"Response: {r.text[:500]}")
except Exception as e:
    print(f"✗ Exception: {e}")

print()

# Test 2: Completions endpoint (fallback)
print("Test 2: Completions Endpoint (Fallback)")
print("-" * 60)
try:
    url = f"{NVIDIA_BASE_URL.rstrip('/')}/completions"
    headers = {
        "Authorization": f"Bearer {NVIDIA_API_KEY}",
        "Content-Type": "application/json"
    }
    payload = {
        "model": NVIDIA_MODEL,
        "prompt": "Hello, how are you?",
        "max_tokens": 50
    }
    
    print(f"POST {url}")
    r = httpx.post(url, headers=headers, json=payload, timeout=30.0)
    print(f"Status: {r.status_code}")
    
    if r.status_code == 200:
        body = r.json()
        print(f"✓ Response received!")
        print(f"Response: {json.dumps(body, indent=2)[:500]}")
    else:
        print(f"✗ Error: {r.status_code}")
        print(f"Response: {r.text[:500]}")
except Exception as e:
    print(f"✗ Exception: {e}")

print()
print("=" * 60)
print("Test Summary:")
print("- If both endpoints returned 200, NVIDIA is working correctly.")
print("- If you see 401/403, check your API key.")
print("- If you see 404, check the base URL and model name.")
print("=" * 60)
