export function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`환경 변수 ${name} 가 설정되지 않았습니다. .env.example 을 참고하세요.`);
  return v;
}
