def _split(ch):
    c = ord(ch) - 0xAC00
    return (c // 588, (c % 588) // 28, c % 28) if 0 <= c < 11172 else None


def _join(cho, jung, jong=0):
    return chr(0xAC00 + cho * 588 + jung * 28 + jong)


# 어간 뒤에 바로 붙는 어미, 받침으로 붙는 어미(ㄴ·ㄹ·ㅁ·ㅂ), 모음 축약(ㅗ+ㅏ→ㅘ …)
_ENDINGS = ["다", "는", "고", "니", "면", "며", "지", "게", "기", "자", "아", "어", "아서", "어서", "았다", "었다",
            "던", "도록", "세요", "시고", "셨다", "는다", "는데", "려고", "러"]
_JONG = {4: ["", "다", "데", "지"], 8: ["", "때", "까", "래"], 16: ["", "니다"], 17: ["니다", "시다"]}
_CONTRACT = {8: 9, 13: 14, 20: 6}  # ㅗ→ㅘ, ㅜ→ㅝ, ㅣ→ㅕ
_CONTRACT_ENDINGS = ["", "서", "도", "요", "라"]


def make_skip(ans):
    """정답 자체, 정답에 조사·어미만 붙은 형태(혁명의), 동사 정답의 활용형(쏜다→쏘는·쏜·쏴)을 거른다."""
    forms = set()
    if ans.endswith("다") and len(ans) >= 2 and _split(ans[-2]):
        head, (cho, jung, jong) = ans[:-2], _split(ans[-2])
        if jong == 4 and len(ans) >= 2:  # -ㄴ다 (쏜다 → 쏘다)
            jong = 0
        stem = head + _join(cho, jung, jong)
        forms |= {stem + e for e in _ENDINGS}
        if jong == 0:
            for j, ends in _JONG.items():
                forms |= {head + _join(cho, jung, j) + e for e in ends}
            if jung in _CONTRACT:
                c = _join(cho, _CONTRACT[jung])
                forms |= {head + c + e for e in _CONTRACT_ENDINGS}
                forms |= {head + _join(cho, _CONTRACT[jung], 20) + e for e in ["다", "는데", "고", "어요", "지"]}
    return lambda w: w.startswith(ans) or w in forms
