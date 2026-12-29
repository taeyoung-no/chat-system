# Chat System

트래픽 급증을 버티는 학습용 채팅 시스템 프로젝트입니다.

## 목차
1. [개발 노트](#개발-노트)
2. [기술 스택](#기술-스택)
3. [로컬 실행](#로컬-실행)

## 개발 노트
[채팅 시스템 트래픽 제어하기](https://taeyoung-no.github.io/2026/12/11/chat-traffic.html)
- 시청자 15,000명인 방에 초당 30개의 채팅이 올라오면 5초 안에 받는 메시지가 약 15%에 그치는 문제를 100ms 배칭으로 해결, 수신률 100%, p95 약 450ms
- 서버가 버틸 수 없는 수준의 트래픽은 샘플링으로 해결 (일부 메시지가 누락돼도 체감하기 어려운 채팅 특성을 고려하여 초당 100개가 올라와도 초당 약 30개만 전달)
- 멀티 인스턴스 환경에서 다른 서버에 붙은 시청자가 메시지를 못 받는 문제를 Redis adapter(pub/sub)로 해결
- 인스턴스마다 버퍼가 따로 있어 Batching과 Sampling이 의도대로 동작하지 않는 문제를 Redis 공유 버퍼와 원자적 연산으로 해결

## 기술 스택
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-5FA04E?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?logo=express&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-010101?logo=socketdotio&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?logo=mongodb&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-FF4438?logo=redis&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub%20Actions-2088FF?logo=githubactions&logoColor=white)
![Amazon ECS](https://img.shields.io/badge/Amazon%20ECS-FF9900)
![Amazon ElastiCache](https://img.shields.io/badge/Amazon%20ElastiCache-C925D1)

## 로컬 실행
### 요구사항
- Node.js 22
- Docker, Docker Compose

### 인프라
```bash
docker compose up -d
```

### 개발 서버
```bash
npm run dev
```
