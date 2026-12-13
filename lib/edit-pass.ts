/** 수정 화면에서 쓸 비밀번호를 이 탭에만 잠깐 보관 (확인 창 → 수정 화면) */
const key = (id: number) => `juri-edit-${id}`;
export const saveEditPass = (id: number, pw: string) => sessionStorage.setItem(key(id), pw);
export const readEditPass = (id: number) => sessionStorage.getItem(key(id));
export const clearEditPass = (id: number) => sessionStorage.removeItem(key(id));
