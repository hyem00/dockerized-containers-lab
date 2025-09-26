import http from "k6/http";
import { check, sleep, group } from "k6";

// 💡 docker 내 컨테이너 이름과 포트
const BASE_URL = "http://backend-1:8080";

// --- 부하 테스트 옵션 설정 ---
export const options = {
  // 테스트 목표 (Thresholds) 설정: 병목현상을 찾기 위한 기준점
  thresholds: {
    // 95% 응답 시간이 500ms를 넘으면 실패로 간주
    http_req_duration: ["p(95)<500"],
    // 요청 성공률 99% 이상 유지
    checks: ["rate>0.99"],
  },

  // 시나리오 정의: 점진적으로 부하를 높이는 단계별 부하(Ramping) 시나리오
  // VUs를 늘려가며 병목현상이 언제 발생하는지
  scenarios: {
    stress_test: {
      executor: "ramping-vus",
      startVUs: 0,
      stages: [
        // 1. 10초 동안 10명의 가상 사용자(VU)로 증가 (웜업)
        { duration: "10s", target: 10 },
        // 2. 30초 동안 50명의 VU로 부하 유지 (실제 부하)
        { duration: "30s", target: 50 },
        // 3. 10초 동안 VU를 0으로 감소 (테스트 종료)
        { duration: "10s", target: 0 },
      ],
      // 각 VU는 시나리오가 끝날 때까지 무한 루프
      gracefulStop: "5s",
    },
  },
};

// 메인 테스트 함수
export default function () {
  // 1. 게시글 목록 전체 조회
  group("01_Get_Post_List", function () {
    const listRes = http.get(`${BASE_URL}/posts`);

    check(listRes, {
      "List status is 200": (r) => r.status === 200,
      "List response body size is acceptable": (r) => r.body.length > 100,
    });
    sleep(0.5);
  });

  // 2. 새 게시글 생성 (WRITE - DB Lock 및 I/O 부하 테스트)
  group("02_Create_New_Post", function () {
    const title = `Load Test Title ${__VU}_${Date.now()}`;
    const content = `Load Test Content by VU ${__VU} at ${new Date().toISOString()}`;

    const payload = JSON.stringify({
      title: title,
      content: content,
    });

    const params = {
      headers: {
        "Content-Type": "application/json",
      },
    };

    const createRes = http.post(`${BASE_URL}/posts`, payload, params);

    check(createRes, {
      "Create status is 201": (r) => r.status === 201,
      "Created post has ID": (r) => r.json().id !== undefined,
    });
    sleep(0.5);
  });

  // 각 반복 사이에 잠시 휴식
  sleep(1);
}
