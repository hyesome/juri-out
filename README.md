# 서주리 회장 퇴임 촉구 본부

서주리 회장 퇴임 기념 웹서비스입니다. Next.js(App Router) + Vercel Hobby + Supabase Free, 모두 무료 플랜으로 돌아갑니다.

## 화면

| 경로 | 화면 |
| --- | --- |
| `/` | 본부 (홈) |
| `/sign` | 퇴임 촉구 서명부: 카드 목록, 스크롤하면 제목이 줄어듦, 하단 '서명하러 가기' |
| `/sign/write` | 촉구문 작성 (서명인, 메시지 500자, 사진 최대 5장) |
| `/nickname` | 첫 방문 닉네임 정하기 (닉네임이 없으면 어느 페이지든 여기로 먼저 옴) |
| `/privacy` | 개인정보처리방침 |
| `/sign/[id]` | 촉구문 상세 (전체 화면, 이전/다음) |
| `/evidence` | 퇴임 촉구 근거 모음집: 서명에 첨부된 사진 갤러리 |
| `/games` | 미니게임 목록 |
| `/games/semantle` | 서맨틀 |
| `/games/face` | 얘야 얼굴이 왜그러니 (눈·코·입 룰렛, PNG 저장/공유) |
| `/games/slingshot` | 날려라 서듈 (가제) 새총 물리 게임 |

## 처음 한 번 설정하기

### 1. Supabase
1. 대시보드 **SQL Editor** 에 `supabase/schema.sql` 내용을 붙여 넣고 실행합니다. 테이블과 비공개 버킷 `photos`, `face-parts` 가 만들어집니다 (여러 번 실행해도 안전).
2. **Project Settings → API Keys** 에서 secret(service_role) 키를 확인합니다 (로그인이 없어 publishable 키는 쓰지 않음).
3. 로컬 개발용 `.env.local`:
   ```bash
   cp .env.example .env.local   # 값 채우기
   npm install
   npm run dev                  # http://localhost:3000
   ```

> `SUPABASE_SERVICE_ROLE_KEY` 는 서버 코드에서만 씁니다. 브라우저 코드나 깃, 채팅에 절대 붙이지 마세요.

### 2. 작성자 구분 (로그인 없음)
로그인은 받지 않습니다. 처음 방문하면 **닉네임 화면**(`/nickname`)에서 닉네임을 정하고(이 기기에 쿠키로 기억, 홈에서 바꿀 수 있음), 서명인·조각 이름의 기본값으로 씁니다. 서명할 때 이름은 바꿔 적을 수도 있고, 대신 처음 방문할 때 **기기별 무작위 ID** 쿠키를 만들어 촉구문에 함께 저장합니다. 화면에는 보이지 않고, 운영자가 같은 기기에서 쓴 글을 묶어 볼 때만 씁니다.

```sql
select * from signature_authors order by last_at desc;   -- 기기별 닉네임, 작성 수, 서명인 이름들
```

- 관리자 코드 `ADMIN_CODE` 는 운영자용으로 남겨 둡니다 (얼굴 게임 바탕은 웹에서 바꾸지 않음).
- 개인정보처리방침은 `/privacy` 에 있고(입장 코드 없이 열림), 문의처는 `PRIVACY_CONTACT` 로 표시합니다.

### 3. Vercel + 자동 배포 (GitHub Actions)
배포는 `.github/workflows/deploy.yml` 이 합니다. PR 을 열면 빌드 검사 + 미리보기 배포(주소를 PR 댓글로), `main` 에 머지하면 운영 배포됩니다. Vercel 자체 Git 연동 배포는 `vercel.json` 에서 꺼 두어 두 번 배포되지 않게 했습니다.

1. 로컬에서 `npx vercel login` → `npx vercel link` (새 프로젝트 만들기). `.vercel/project.json` 에 `orgId`, `projectId` 가 생깁니다.
2. Vercel 프로젝트 **Settings → Environment Variables** 에 `.env.example` 의 값들을 Production / Preview 모두에 넣습니다.
3. GitHub 레포 **Settings → Secrets and variables → Actions** 에 추가:

| 이름 | 값 |
| --- | --- |
| `VERCEL_TOKEN` | https://vercel.com/account/tokens 에서 발급 |
| `VERCEL_ORG_ID` | `.vercel/project.json` 의 `orgId` |
| `VERCEL_PROJECT_ID` | `.vercel/project.json` 의 `projectId` |
| `SUPABASE_URL` | `https://lfhwezkfehafcsudzkxk.supabase.co` (keep-alive 용) |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase secret 키 (keep-alive 용) |

시크릿이 없으면 배포 단계는 건너뛰고 빌드 검사만 합니다. `keepalive.yml` 은 3일마다 Supabase 를 깨워 둡니다 (무료 플랜은 1주일 미사용 시 일시정지).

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

사진은 레포에 넣지 않고 Supabase 비공개 버킷 `face-parts` 에 저장합니다.

**얼굴 조각 만들기** `/games/face/make`
- 정면 사진 한 장을 고르면 눈 / 코 / 입을 자동으로 잘라 줍니다. 눈: 얼굴 폭 전체 띠. 코·입: 슬롯 비율의 타원.
- 안경을 쓴 사진이면(콧대 위 브리지와 눈 아래 테두리의 진한 가로선으로 판단) 눈은 체크할 수 없고 경고가 뜹니다. 코·입은 올릴 수 있습니다.
- 눈 조각은 두 눈 안쪽 끝 사이(콧대)만 비우고, 눈이 몰린 얼굴은 코 칸 위로 겹쳐도 그대로 둡니다. 게임에서는 눈을 코 위에 그립니다.
- 저장소 파일 이름은 로마자 이름입니다 (예: `eyes/honggildong--1a2b3c4d.png`). 한글 조각 이름은 `face_parts` 표에 저장됩니다.
- **올릴 조각만 체크**해서 등록합니다. 안경을 쓴 사진이면 안경 벗은 사진을 쓰거나 눈은 체크를 풀고 코·입만 올리면 됩니다.
- 고개가 기울어진 사진은 두 눈이 수평이 되게 돌려서 자르고, 옆으로 돌아간 사진(코가 얼굴 가운데에서 8% 넘게 벗어남)은 받지 않습니다.
- 얼굴 인식은 MediaPipe Face Landmarker 로 **브라우저 안에서만** 하고, 원본 사진은 서버로 보내지 않습니다. 잘라 낸 조각만 올라갑니다.
- 등록할 때는 조각 이름과 사용 동의 체크가 필요합니다(로그인 없음). 같은 기기·같은 이름은 한 세트이고, 다시 올리면 덮어씁니다.
- 참가자의 얼굴형은 올리지 않습니다. **게임 바탕(서주리 회장 얼굴형)은 하나로 고정**입니다. 눈썹만 남기고 눈·코·입을 지운 이미지를 레포의 `public/face/base.png` 로 두고, 칸 위치는 `lib/face-base.ts` 에 있습니다 (원본 정면 사진에서 잰 값). 원본 사진은 레포에 넣지 않습니다.
- wasm 과 모델 파일은 `npm install` 때 `scripts/copy-mediapipe.mjs` 가 `public/mediapipe/` 로 준비합니다 (깃에는 안 올라감).

눈·코·입 조각을 터미널로 직접 올리고 싶다면:

```bash
node --env-file=.env.local scripts/upload-face.mjs eyes  ./눈.png  "홍길동"
```

- 바탕 위 눈·코·입 자리는 `lib/face-base.ts` 의 `BASE_LAYOUT` 비율입니다.
- 조각이 아직 없으면 그림 조각(샘플)으로 게임이 돌아갑니다.

### 서맨틀

정답 데이터는 서버에서만 읽고 브라우저로 보내지 않습니다. 데이터가 없으면 게임 화면에 "준비 중"이 뜹니다.

1. fastText 한국어 벡터 `cc.ko.300.vec.gz` (약 1.2GB, CC BY-SA 3.0) 를 https://fasttext.cc/docs/en/crawl-vectors.html 에서 받아 `scripts/` 에 둡니다.
2. `scripts/semantle-answers.txt` 에 정답 단어를 한 줄에 하나씩 적습니다 (2026-12-14 부터 하루에 하나씩, 다 쓰면 처음부터 반복. 그 전날까지는 `data/semantle/test.json` 테스트 퍼즐(정답 "테스트")이 나옴. 정답 보기 버튼은 없음).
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
