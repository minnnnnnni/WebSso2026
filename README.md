# WebSso

웹소설을 회차별로 집필하는 개인 작업 공간입니다. 현재는 React, TypeScript, Vite 기반의 초기 프로젝트입니다. 편집기와 브라우저 자동 저장은 첫 버전에서 구현할 기능입니다.

## 로컬 실행

```sh
npm ci
npm run dev
```

`npm run build`는 타입을 검사하고 `dist/`에 정적 파일을 생성합니다. `npm run preview`로 빌드 결과를 로컬에서 확인할 수 있습니다.

## Cloudflare Pages 설정

GitHub 저장소를 연결하고 빌드 명령을 `npm run build`, 빌드 출력 디렉터리를 `dist`로 설정합니다.
