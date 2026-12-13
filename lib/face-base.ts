import type { FaceLayout } from "./face";

/**
 * 게임 바탕: 서주리 회장 얼굴형 (눈썹만 남기고 눈·코·입을 지운 이미지, public/face/base.png)
 * 칸 위치는 원본 정면 사진에서 잰 값 (바탕 이미지 기준 0~1 비율). 바탕은 이 하나로 고정입니다.
 */
export const BASE_URL = "/face/base.png";
export const BASE_LAYOUT: FaceLayout = {
  "eyes": {
    "left": 0.2,
    "width": 0.6,
    "top": 0.41601088831784305,
    "height": 0.10106436078153266
  },
  "nose": {
    "left": 0.4071064336114195,
    "width": 0.1970707556119869,
    "top": 0.41601088831784305,
    "height": 0.22752594908325527
  },
  "mouth": {
    "left": 0.332914041378887,
    "width": 0.3424038840067139,
    "top": 0.6435368374010983,
    "height": 0.11704023633956015
  }
};
