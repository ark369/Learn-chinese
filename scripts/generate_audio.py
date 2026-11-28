#!/usr/bin/env python3
"""Pre-generate authentic Hong Kong Cantonese (zh-HK) neural audio MP3s from curriculum.json."""

import asyncio
import json
from pathlib import Path
import edge_tts

ROOT = Path(__file__).resolve().parent.parent
CURRICULUM_PATH = ROOT / "src" / "data" / "curriculum.json"
AUDIO_DIR = ROOT / "public" / "audio"
MANIFEST_PATH = ROOT / "src" / "data" / "audioManifest.json"

FEMALE_VOICE = "zh-HK-HiuMaanNeural"
MALE_VOICE = "zh-HK-WanLungNeural"
CONCURRENCY = 8


def collect_clips(data: dict) -> list[dict]:
    clips = []

    def add(clip_id: str, text: str, voice: str = FEMALE_VOICE, rate: str = "+0%"):
        clips.append({
            "id": clip_id,
            "text": text,
            "voice": voice,
            "rate": rate,
        })

    # 1. Six tones explorer (kid words + classic si1..si6)
    for t in data["tones"]:
        add(t["audioId"], t["kidWord"], FEMALE_VOICE, "-8%")
        add(t["classicAudioId"], t["classicChar"], FEMALE_VOICE, "-8%")

    # 2. Celebration cheers
    for idx, c in enumerate(data["cheers"]):
        voice = FEMALE_VOICE if idx % 2 == 0 else MALE_VOICE
        add(c["id"], c["zh"], voice, "+4%")

    # 3. 12 Zodiac animal soundboard (natural colloquial with classifier)
    for idx, z in enumerate(data["zodiacAnimals"]):
        voice = FEMALE_VOICE if idx % 2 == 0 else MALE_VOICE
        add(f"zodiac_{z['id']}", f"一{z['classifier']}{z['colloquial']}", voice, "-4%")

    # 4. Minimal pairs (9yo Tone Detective — word + carrier phrase)
    for mp in data["minimalPairs"]:
        add(f"{mp['id']}_a", f"{mp['a']['zh']}。{mp['a']['carrier']}", FEMALE_VOICE, "-6%")
        add(f"{mp['id']}_b", f"{mp['b']['zh']}。{mp['b']['carrier']}", FEMALE_VOICE, "-6%")

    # 5. Co-op Dim Sum Express orders
    for idx, order in enumerate(data["coopOrders"]):
        voice = MALE_VOICE if idx % 2 == 1 else FEMALE_VOICE
        add(order["id"], order["zh"], voice, "-5%")

    # 6. Six Zodiac Realms
    for r_idx, realm in enumerate(data["realms"]):
        realm_voice = MALE_VOICE if realm["id"] in ("ox", "dragon") else FEMALE_VOICE
        add(f"realm_{realm['id']}_greeting", realm["greetingZh"], realm_voice, "-2%")
        add(f"realm_{realm['id']}_mission", realm["dinnerMission"]["zh"], FEMALE_VOICE, "-4%")

        for w in realm["words"]:
            add(w["id"], w["zh"], FEMALE_VOICE, "-4%")
            add(f"{w['id']}_slow", w["zh"], FEMALE_VOICE, "-26%")
            add(f"{w['id']}_carrier", w["carrierZh"], FEMALE_VOICE, "-4%")

        for page in realm["story"]["pages"]:
            add(page["id"], page["zh"], realm_voice, "-6%")

    return clips


async def synthesize_one(sem: asyncio.Semaphore, clip: dict, stats: dict):
    out_file = AUDIO_DIR / f"{clip['id']}.mp3"
    if out_file.exists() and out_file.stat().st_size > 400:
        stats["skipped"] += 1
        return

    async with sem:
        for attempt in range(3):
            try:
                comm = edge_tts.Communicate(
                    text=clip["text"],
                    voice=clip["voice"],
                    rate=clip["rate"],
                )
                await comm.save(str(out_file))
                if out_file.exists() and out_file.stat().st_size > 200:
                    stats["generated"] += 1
                    return
            except Exception as exc:
                if attempt == 2:
                    stats["failed"].append((clip["id"], str(exc)))
                await asyncio.sleep(0.8 * (attempt + 1))


async def main():
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    data = json.loads(CURRICULUM_PATH.read_text(encoding="utf-8"))
    clips = collect_clips(data)
    print(f"Preparing {len(clips)} Hong Kong Cantonese neural audio clips...")

    sem = asyncio.Semaphore(CONCURRENCY)
    stats = {"generated": 0, "skipped": 0, "failed": []}

    await asyncio.gather(*(synthesize_one(sem, c, stats) for c in clips))

    manifest = {
        clip["id"]: f"/audio/{clip['id']}.mp3"
        for clip in clips
        if (AUDIO_DIR / f"{clip['id']}.mp3").exists()
    }
    MANIFEST_PATH.write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(
        f"Done! Generated: {stats['generated']}, Skipped: {stats['skipped']}, "
        f"Total in manifest: {len(manifest)}, Failed: {len(stats['failed'])}"
    )
    if stats["failed"]:
        for cid, err in stats["failed"]:
            print(f"  FAILED {cid}: {err}")


if __name__ == "__main__":
    asyncio.run(main())
