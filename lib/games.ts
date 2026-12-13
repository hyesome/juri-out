/** 미니게임 목록. 완성 전인 게임은 ready: false 로 홈·게임 목록에서 숨김 (주소로는 들어갈 수 있음) */
export const GAMES = [
  { href: "/games/semantle", no: "A", title: "서맨틀", desc: "오늘의 비밀 단어를 의미 유사도로 맞혀 보세요.", ready: true },
  { href: "/games/face", no: "B", title: "얘야 얼굴이 왜그러니", desc: "조이스틱으로 눈썹·눈·코·입을 옮겨 서주리 얼굴을 완성!", ready: true },
  { href: "/games/slingshot", no: "C", title: "날려라 서듈 (가제)", desc: "새총으로 서듈을 날려 퇴임 서류 탑을 무너뜨리세요.", ready: false },
];

export const OPEN_GAMES = GAMES.filter((g) => g.ready);
