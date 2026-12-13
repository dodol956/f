# 생존 아레나 — iOS / Android 프로젝트

Expo + React Native 앱과 별도 실시간 서버의 초기 프로젝트입니다.

## 앱 실행
1. Node.js LTS 설치
2. 프로젝트 폴더에서 `npm install`
3. `npx expo start`
4. iOS/Android 기기에 Expo Go를 설치하고 QR 코드 스캔

## 실시간 서버 실행
1. `cd server`
2. `npm install`
3. `npm start`
4. 서버 상태 확인: `http://localhost:3000/health`

휴대폰에서 테스트할 때 `localhost`는 휴대폰 자신을 가리킵니다. 같은 Wi-Fi에서 테스트하려면 `src/network.ts`의 서버 주소를 개발 컴퓨터의 LAN IP로 바꾸세요. 배포 후에는 `EXPO_PUBLIC_GAME_SERVER`에 HTTPS/WSS 서버 주소를 지정하세요.

## 현재 상태와 다음 구현 작업
- 모바일 앱: 오프라인 봇 전투 프로토타입
- 서버: 방 생성/참가, 최대 12명 룸, 플레이어 위치 브로드캐스트의 기본 Socket.IO 서버
- 네트워크 클라이언트 연결 모듈 포함

**중요:** 현재 앱 화면에 온라인 방 UI와 서버 이벤트가 완전히 통합된 상태는 아닙니다. 이 패키지는 멀티플레이 개발을 위한 실행 가능한 기반 코드이며, 완성된 온라인 배틀로얄 게임이나 스토어 배포 완료본은 아닙니다. 서버 배포, 클라이언트 통합, 서버 권한 기반 이동/전투 판정, 매치메이킹, 인증, 치트 방지, 부하·보안 테스트가 더 필요합니다.

## 실제 기기 설치 및 스토어 배포
EAS Build로 Android/iOS 바이너리를 만들 수 있습니다.
- `npm install -g eas-cli`
- `eas login`
- `eas build:configure`
- `eas build --platform all`

iOS 배포에는 Apple Developer Program 계정 및 서명, Android 스토어 배포에는 Google Play Console 계정이 필요합니다. 앱 식별자(`com.example.survivalarena`)도 고유한 값으로 바꿔야 합니다.
