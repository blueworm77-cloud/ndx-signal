# 📱 NDX Signal App — 설치 가이드

## 파일 구성
```
ndx-signal/
├── index.html      ← 메인 앱
├── manifest.json   ← PWA 설정
├── sw.js           ← 서비스 워커 (오프라인 지원)
├── icon-192.png    ← 앱 아이콘
└── icon-512.png    ← 앱 아이콘 (큰 것)
```

---

## STEP 1 — GitHub 무료 계정 만들기
1. https://github.com 접속 → **Sign up**
2. 이메일, 비밀번호 입력 후 가입

---

## STEP 2 — 저장소 만들기
1. 로그인 후 우측 상단 **+** → **New repository**
2. Repository name: `ndx-signal` 입력
3. **Public** 선택 ✓
4. **Create repository** 클릭

---

## STEP 3 — 파일 업로드
1. 저장소 페이지에서 **uploading an existing file** 클릭
2. 이 폴더의 파일 4개를 드래그 앤 드롭
   - index.html
   - manifest.json
   - sw.js
   - icon-192.png (선택)
3. **Commit changes** 클릭

---

## STEP 4 — GitHub Pages 활성화
1. 저장소 상단 **Settings** 클릭
2. 왼쪽 메뉴 **Pages** 클릭
3. Branch: **main** 선택 → **Save**
4. 1~2분 후 주소 생성됨:
   `https://[내GitHub아이디].github.io/ndx-signal/`

---

## STEP 5 — 아이폰 홈 화면에 추가
1. Safari로 위 주소 접속
2. 하단 **공유 버튼** (네모+화살표) 탭
3. **"홈 화면에 추가"** 탭
4. **추가** 탭
5. 홈 화면에 앱 아이콘이 생성됨 ✓

---

## STEP 6 — API 키 발급 (무료)
1. https://www.alphavantage.co/support/#api-key 접속
2. 이메일 입력 → **GET FREE API KEY**
3. 발급된 키를 앱 첫 화면에 입력 → 저장

---

## 특징
- ✅ 무료 (서버비 0원)
- ✅ 아이폰 앱처럼 작동
- ✅ 오프라인에서도 마지막 데이터 표시
- ✅ 6시간 캐시로 API 호출 절약
- ✅ 공유 버튼으로 카톡 전송 가능
- ⚠️ 무료 API: 분당 5회, 일 25회 제한
