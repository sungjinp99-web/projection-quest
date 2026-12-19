# 정투상도 제3각법 퀘스트

중학교 기술 수업용 정투상도(제3각법) 그리기 연습. 학생은 3D 물체를 돌려 보며 평면도·정면도·우측면도를 그리고, 기록은 Supabase에 저장되어 선생님 페이지에서 볼 수 있어요.

## 주소

- 학생용: `https://sungjinskill.github.io/projection-quest/`
- 선생님 기록: `https://sungjinskill.github.io/projection-quest/teacher.html`
- 선생님 모드(모든 퀘스트·자유 연습·정답 확인): 학생용 주소 끝에 `#teacher`

## 파일

| 파일 | 내용 |
|---|---|
| `index.html` | 학생용 퀘스트 페이지 |
| `teacher.html` | 선생님 기록 페이지 (Supabase 로그인) |
| `config.js` | Supabase 주소와 anon 키 |
| `supabase-schema.sql` | 기록 표와 보안 규칙 |

## 저장되는 기록

학생이 채점할 때마다 한 줄씩 추가돼요: 학번, 이름, 퀘스트 번호, 도면(정면도/평면도/우측면도), 결과(틀림/정답/정답 보기/퀘스트 통과), 별 개수.

## 보안

- 학생(익명)은 기록을 **추가만** 할 수 있어요. 다른 학생 기록을 읽거나 고칠 수 없어요.
- 기록 읽기는 `schema.sql`에 적힌 **선생님 이메일로 로그인한 계정만** 가능해요.
- `config.js`에는 공개용 **anon 키**만 넣어요. `service_role` 키는 절대 넣지 마세요.
- Supabase 대시보드의 Authentication → Sign In / Providers에서 **새 회원가입(Allow new users to sign up)을 꺼 두면** 더 안전해요.

## 새 학기에 기록 지우기

Supabase 대시보드 → SQL Editor에서:

```sql
delete from public.submissions where created_at < '2027-03-01';
```
