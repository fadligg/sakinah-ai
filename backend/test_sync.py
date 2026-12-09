#!/usr/bin/env python
"""Test script untuk sync_corpus_from_opensource_apis"""

import sys
from pathlib import Path

# Add parent to path
sys.path.insert(0, str(Path(__file__).parent))

from app.services.opensource_rag_sync import sync_corpus_from_opensource_apis

if __name__ == "__main__":
    print("🔄 Starting corpus sync...")
    print("=" * 60)

    try:
        result = sync_corpus_from_opensource_apis()

        print("\n✅ Sync completed successfully!")
        print("=" * 60)
        print(f"Status: {result['status']}")
        print(f"Total items: {result['total_items']}")
        print("\nSources used:")
        for source in result['sources_used']:
            print(f"  - {source}")

        print("\n📊 Expected breakdown:")
        print("  - Ayat Al-Qur'an: 35")
        print("  - Hadis: 10")
        print("  - Doa: 15")
        print(f"  - Total: {result['total_items']} (expected: 60)")

        if result['total_items'] == 60:
            print("\n✅ Count matches expected!")
        else:
            print(f"\n⚠️  Count mismatch: got {result['total_items']}, expected 60")

    except Exception as e:
        print(f"\n❌ Error during sync: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
