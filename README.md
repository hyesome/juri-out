# 서주리 회장 퇴임 촉구 본부

서주리 회장 퇴임 기념 웹서비스입니다. Next.js(App Router) + Vercel Hobby + Supabase Free, 모두 무료 플랜으로 돌아갑니다.

## 화면

| 경로 | 화면 |
| --- | --- |
| `/` | 본부 (홈) |
| `/sign` | 퇴임 촉구 서명부: 카드 목록, 스크롤하면 제목이 줄어듦, 하단 '서명하러 가기' |
| `/sign/write` | 촉구문 작성 (서명인, 메시지 500자, 사진 최대 5장) |
| `/sign/[id]` | 촉구문 상세 (전체 화면, 이전/다음) |
| `/evidence` | 퇴임 촉구 근거 모음집: 서명에 첨부된 사진 갤러리 |
| `/games` | 미니게임 목록 |
| `/games/semantle` | 서맨틀 |
| `/games/face` | 얘야 얼굴이 왜그러니 (눈·코·입 룰렛, PNG 저장/공유) |
| `/games/slingshot` | 날려라 서듈 (가제) 새총 물리 게임 |

## 처음 한 번 설정하기

1. **Supabase** (https://supabase.com) 에서 새 프로젝트를 만듭니다 (Free).
2. 대시보드 **SQL Editor** 에 `supabase/schema.sql` 내용을 붙여 넣고 실행합니다. 테이블 2개와 비공개 버킷 `photos`, `face-parts` 가 만들어집니다.
3. **Project Settings → API** 에서 Project URL 과 `service_role` 키를 복사해 `.env.local` 을 만듭니다.
   ```bash
   cp .env.example .env.local   # 값 채우기
   npm install
   npm run dev                  # http://localhost:3000
   ```
4. **Vercel** (https://vercel.com) 에서 이 레포를 Import 하고, Environment Variables 에 `.env.local` 과 같은 값을 넣고 배포합니다.
5. (권장) GitHub 레포 **Settings → Secrets and variables → Actions** 에 `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` 를 넣으면 `.github/workflows/keepalive.yml` 이 3일마다 Supabase 를 깨워 둡니다 (무료 플랜은 1주일 미사용 시 일시정지).

> `service_role` 키는 서버 코드(`lib/supabase.ts`)에서만 씁니다. 브라우저 코드나 깃에 절대 넣지 마세요.

## 개인정보 보호

- **입장 코드**: `ACCESS_CODE` 를 넣으면 코드를 아는 사람만 들어올 수 있어요. 비워 두면 꺼집니다.
- 검색엔진 노출 차단 (`robots.txt`, `X-Robots-Tag: noindex`).
- 사진은 비공개 버킷에 저장하고 1시간짜리 임시 링크로만 보여 줍니다.
- 올리기 전에 브라우저에서 WebP 로 다시 그려 위치 정보(EXIF)를 지웁니다.

### 글·사진 숨기기

관리자 화면은 아직 없습니다. Supabase **Table Editor** 에서 `hidden` 을 `true` 로 바꾸면 바로 안 보입니다.

```sql
update signatures set hidden = true where id = 12;          -- 촉구문 숨기기
update signature_photos set hidden = true where id = 34;    -- 사진 한 장만 숨기기
```

## 미니게임 데이터

### 얘야 얼굴이 왜그러니

사진은 레포에 넣지 않고 Supabase 비공개 버킷 `face-parts` 에 올립니다.

```bash
node --env-file=.env.local scripts/upload-face.mjs base  ./회장정면.jpg        # 바탕 얼굴 (3:4 정면)
node --env-file=.env.local scripts/upload-face.mjs eyes  ./눈.png  "홍길동"     # 눈 조각
node --env-file=.env.local scripts/upload-face.mjs nose  ./코.png  "홍길동"
node --env-file=.env.local scripts/upload-face.mjs mouth ./입.png  "홍길동"
```

- 바탕 사진에서 눈·코·입이 놓이는 자리는 `lib/face.ts` 의 `FACE_LAYOUT` 비율로 조정합니다.
- 조각을 아직 안 올렸으면 그림 조각(샘플)으로 게임이 돌아갑니다.
- 다른 사람 얼굴 조각은 본인 동의를 받은 사진만 올려 주세요.

### 서맨틀

정답 데이터는 서버에서만 읽고 브라우저로 보내지 않습니다. 데이터가 없으면 게임 화면에 "준비 중"이 뜹니다.

1. fastText 한국어 벡터 `cc.ko.300.vec.gz` (약 1.2GB, CC BY-SA 3.0) 를 https://fasttext.cc/docs/en/crawl-vectors.html 에서 받아 `scripts/` 에 둡니다.
2. `scripts/semantle-answers.txt` 에 정답 단어를 한 줄에 하나씩 적습니다 (2026-12-01 부터 하루에 하나씩, 다 쓰면 처음부터 반복).
3. `pip install numpy && python scripts/build_semantle.py scripts/cc.ko.300.vec.gz`
4. 생성된 `data/semantle/*.json` 을 커밋하면 배포에 포함됩니다.

### 날려라 서듈 (가제)

`matter-js` 물리 엔진을 씁니다. 캐릭터와 그림은 모두 이 프로젝트용으로 새로 그린 것입니다.

## 명령어

```bash
npm run dev     # 개발 서버
npm run build   # 배포용 빌드
npm run lint    # 타입 검사
```
