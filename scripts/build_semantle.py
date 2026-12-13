"""서맨틀 퍼즐 데이터 생성기.

준비물: Facebook fastText 한국어 벡터 (무료, CC BY-SA 3.0)
  https://dl.fbaipublicfiles.com/fasttext/vectors-crawl/cc.ko.300.vec.gz  (약 1.2GB)
  내려받아 scripts/ 폴더에 두세요 (.gitignore 에 포함되어 커밋되지 않습니다).

실행:
  pip install numpy
  python scripts/build_semantle.py scripts/cc.ko.300.vec.gz

결과: data/semantle/001.json, 002.json ... (정답 목록 scripts/semantle-answers.txt 순서)
"""

import gzip
import json
import re
import sys
import unicodedata
from pathlib import Path

import numpy as np

from semantle_skip import make_skip

VOCAB = 30000  # 빈도 상위 몇 개 단어까지 사전으로 쓸지
TOP_RANK = 1000
HANGUL = re.compile(r"^[가-힣]{1,8}$")
ROOT = Path(__file__).resolve().parent.parent


def load_vectors(path: str, must: set[str]):
    """빈도 상위 VOCAB 개 한글 단어 + 정답 단어(빈도가 낮아도 끝까지 찾아서 포함)"""
    opener = gzip.open if path.endswith(".gz") else open
    words, vecs = [], []
    missing = set(must)
    with opener(path, "rt", encoding="utf-8") as f:
        next(f)  # 헤더
        for line in f:
            w = unicodedata.normalize("NFC", line[: line.find(" ")])
            full = len(words) >= VOCAB
            if full and w not in missing:
                if not missing:
                    break
                continue
            if not HANGUL.match(w) or w in seen:
                continue
            parts = line.rstrip().split(" ")
            seen.add(w)
            missing.discard(w)
            words.append(w)
            vecs.append(np.asarray(parts[1:], dtype=np.float32))
    m = np.vstack(vecs)
    m /= np.linalg.norm(m, axis=1, keepdims=True)
    return words, m


seen: set[str] = set()


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(1)
    answers = [
        unicodedata.normalize("NFC", l.strip())
        for l in (ROOT / "scripts" / "semantle-answers.txt").read_text(encoding="utf-8").splitlines()
        if l.strip() and not l.startswith("#")
    ]
    words, m = load_vectors(sys.argv[1], set(answers))
    index = {w: i for i, w in enumerate(words)}
    out_dir = ROOT / "data" / "semantle"
    out_dir.mkdir(parents=True, exist_ok=True)
    for old in out_dir.glob("*.json"):
        old.unlink()
    n = 0
    for ans in answers:
        if ans not in index:
            print(f"건너뜀: '{ans}' 은(는) 사전에 없어요")
            continue
        sims = m @ m[index[ans]]
        order = np.argsort(-sims)
        # 정답 그 자체, 조사만 붙은 형태(혁명의), 동사 활용형(쏘는, 쏜)은 뺀다
        skip = make_skip(ans)
        order = [i for i in order if not skip(words[i])]
        rank = {words[i]: r + 1 for r, i in enumerate(order[:TOP_RANK])}
        data = {
            "answer": ans,
            "top": [round(float(sims[order[min(k, len(order) - 1)]]) * 100, 2) for k in (0, 9, TOP_RANK - 1)],
            "words": {w: [round(float(sims[i]) * 100, 2), rank.get(w, 0)] for w, i in index.items() if not skip(w)},
        }
        n += 1
        (out_dir / f"{n:03d}.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(f"{n:03d}: {ans}")
    print(f"완료: {n}개 퍼즐 → {out_dir}")


if __name__ == "__main__":
    main()
