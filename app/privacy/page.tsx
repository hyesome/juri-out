import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "개인정보처리방침 · 서주리 회장 퇴임 촉구 본부" };

export const dynamic = "force-dynamic"; // 문의처(PRIVACY_CONTACT)를 실행 시점에 읽음

const UPDATED = "2026년 12월 13일";

export default function PrivacyPage() {
  const contact = process.env.PRIVACY_CONTACT || "사이트 운영자";
  return (
    <main>
      <div className="topbar">
        <Link href="/">← 본부로</Link>
        <span>개인정보처리방침</span>
      </div>
      <article className="page" style={{ lineHeight: 1.75, fontSize: 15 }}>
        <h1 className="display" style={{ fontSize: 30, margin: "6px 0 4px" }}>개인정보처리방침</h1>
        <p className="muted" style={{ fontSize: 13, marginTop: 0 }}>시행일: {UPDATED}</p>
        <p>
          ‘서주리 회장 퇴임 촉구 본부’(이하 “사이트”)는 서주리 회장 퇴임을 기념해 지인들이 모여 만든 비영리 기념 사이트입니다.
          사이트는 아래와 같이 최소한의 정보만 받고, 기념 행사 목적 외에는 쓰지 않습니다.
        </p>

        <h2 className="display" style={{ fontSize: 20, marginTop: 28 }}>1. 받는 정보</h2>
        <ul>
          <li><b>구글 로그인 정보</b>: 이름, 이메일 주소, 구글 계정 식별자. 서명하거나 얼굴 조각을 등록할 때만 받습니다.</li>
          <li><b>직접 작성한 내용</b>: 서명인 이름, 촉구 메시지, 첨부한 사진.</li>
          <li><b>얼굴 게임 조각</b>: 얼굴 조각 만들기에서 등록한 얼굴형·눈·코·입 이미지와 조각 이름.</li>
          <li><b>쿠키</b>: 로그인 상태 유지와 입장 코드 확인을 위한 쿠키.</li>
        </ul>
        <p>
          사진은 올리기 전에 브라우저에서 다시 그려 위치 정보(EXIF)를 지웁니다. 얼굴 조각 만들기의 얼굴 인식은 이용자의 기기 안에서만 이루어지며,
          원본 사진은 서버로 보내지 않고 잘라 낸 조각만 저장합니다.
        </p>

        <h2 className="display" style={{ fontSize: 20, marginTop: 28 }}>2. 쓰는 곳</h2>
        <ul>
          <li>서명부, 퇴임 촉구 근거 모음집, 얼굴 게임에 내용을 보여 주기 위해</li>
          <li>누가 서명했는지 운영자가 확인하고, 부적절한 글·사진을 숨기기 위해</li>
        </ul>
        <p>이메일 주소는 화면에 공개하지 않으며, 광고나 마케팅에 쓰지 않고 제3자에게 팔거나 넘기지 않습니다.</p>

        <h2 className="display" style={{ fontSize: 20, marginTop: 28 }}>3. 보관과 삭제</h2>
        <ul>
          <li>정보는 기념 행사가 끝나고 사이트를 닫을 때 함께 지웁니다.</li>
          <li>그 전이라도 본인의 글·사진·얼굴 조각을 지워 달라고 요청하면 지체 없이 지웁니다.</li>
        </ul>

        <h2 className="display" style={{ fontSize: 20, marginTop: 28 }}>4. 처리를 맡기는 곳</h2>
        <ul>
          <li>Supabase: 데이터베이스와 사진 저장, 구글 로그인 처리</li>
          <li>Vercel: 사이트 호스팅</li>
          <li>Google: 구글 계정 로그인</li>
        </ul>

        <h2 className="display" style={{ fontSize: 20, marginTop: 28 }}>5. 문의</h2>
        <p>
          정보 확인·수정·삭제 요청과 문의는 <b>{contact}</b>에게 해 주세요.
        </p>
      </article>
    </main>
  );
}
