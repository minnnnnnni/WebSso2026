-- Local demo seed. A date is set by the daily assignment, not by this file.
INSERT INTO prompts (id, kind, text, question, approved) VALUES
  ('demo-sunset', '첫 문장', '그날 노을빛은 유달리 번쩍였다.', '어떤 풍경을 볼 때 문득 떠오르는 사람이 있나요?', 1),
  ('demo-letter', '첫 문장', '모든 편지가 반송되던 계절이었다.', '요즘 누구에게 어떤 안부를 전하고 싶나요?', 1),
  ('demo-last-train', '키워드', '막차, 유리 구슬, 오래된 약속', '오래 간직한 물건에 어떤 이야기가 있나요?', 1),
  ('demo-promise', '대사 한 줄', '“다시 만나자는 말을 그렇게 쉽게 하는 사람은 너밖에 없을 거야.”', '마음에 남은 작별 인사가 있나요?', 1),
  ('demo-together', '관계성', '서로를 싫어하는 두 사람이 딱 하루만 협력해야 한다면?', '누군가와 뜻밖에 손발이 잘 맞았던 날을 떠올려 보세요.', 1),
  ('demo-sibling', '반전·상황', '사회에서 친해진 친구가 알고 보니 숨겨진 친동생이라면?', '친구에게서 내 가족과 닮은 습관을 발견한 적이 있나요?', 1)
ON CONFLICT(id) DO NOTHING;

UPDATE prompts
SET question = '어떤 풍경을 볼 때 문득 떠오르는 사람이 있나요?'
WHERE id = 'demo-sunset' AND question = '어떤 풍경을 보면 문득 떠오르는 사람이 있나요?';

CREATE TABLE IF NOT EXISTS demo_post_templates (
  id TEXT PRIMARY KEY NOT NULL,
  prompt_id TEXT NOT NULL REFERENCES prompts(id),
  author TEXT NOT NULL,
  tag TEXT CHECK (tag IN ('fiction', 'daily')),
  posted_at TEXT NOT NULL,
  body TEXT NOT NULL,
  likes INTEGER NOT NULL,
  relay_enabled INTEGER NOT NULL CHECK (relay_enabled IN (0, 1)),
  parent_id TEXT REFERENCES demo_post_templates(id)
) STRICT;

INSERT INTO demo_post_templates (id, prompt_id, author, tag, posted_at, body, likes, relay_enabled, parent_id) VALUES
    -- First line · sunset. Preserve all four texts from the original homepage.
    ('demo-post-sunset-1', 'demo-sunset', '모연', 'fiction', '00:10:00',
     '그날 노을빛은 유달리 번쩍였다. 지하철 창에 걸린 주황색이 휙 지나가자, 맞은편에 앉은 아이가 유리창을 두드렸다.'
     || char(10, 10) || '“저기요. 아까 지나간 역, 이름이 뭐였어요?”'
     || char(10, 10) || '나는 대답하려다 멈췄다. 창밖으로 같은 역이 한 번 더 나타났다.', 18, 1, NULL),
    ('demo-post-sunset-2', 'demo-sunset', '해온', 'daily', '00:20:00',
     '퇴근길에 신호등이 오래 빨간색이었다. 휴대폰을 보려다가 건물 사이로 들어오는 빛을 한참 봤다.'
     || char(10, 10) || '어릴 때는 그런 빛이 들면 밥 먹으라는 소리가 뒤따랐다. 집에 거의 도착했을 때 오랜만에 엄마한테 전화를 걸었다.', 12, 0, NULL),
    ('demo-post-sunset-3', 'demo-sunset', '소금', 'daily', '00:30:00',
     '하루 동안 딱 하나만 남길 수 있는 카메라가 있다면, 오늘은 노을 대신 그 아래에서 잠들어 있던 고양이를 찍었을 것이다.', 12, 0, NULL),
    ('demo-post-sunset-4', 'demo-sunset', '은재', 'fiction', '00:40:00',
     '아이의 물음에 대답한 것은 내가 아니었다. 아무도 켜지 않은 안내 방송에서 우리 동네의 옛 이름이 흘러나왔다.', 7, 0, 'demo-post-sunset-1'),

    -- Relationship · partners for a day.
    ('demo-post-together-1', 'demo-together', '모연', 'fiction', '00:01:00',
     '나와 도윤은 같은 열쇠를 두고 세 번이나 싸웠다. 네 번째에는 열쇠가 우리 둘을 택했다. 한 사람의 손으로는 도저히 돌아가지 않았기 때문이다.'
     || char(10, 10) || '“해 뜨기 전까지만이야.” 내가 말했다. 도윤은 문 너머로 소리를 낮췄다. “해가 어디서 뜨는지부터 확인하고 말해.”', 0, 1, NULL),
    ('demo-post-together-2', 'demo-together', '해온', 'daily', '00:02:00',
     '발표 전날, 유난히 말이 안 통하던 팀원과 둘만 남았다. 나는 자꾸 문장을 늘였고 그 친구는 아무 말 없이 줄였다. 마지막 슬라이드에 둘 다 같은 사진을 골라 놓은 걸 보고 웃었다.'
     || char(10, 10) || '다음 날 우리는 평소처럼 서먹하게 인사했다. 발표 자료는 하나도 안 고쳤다.', 0, 0, NULL),
    ('demo-post-together-3', 'demo-together', '소금', 'daily', '00:03:00',
     '정전이 되자 옆집 사람과 처음으로 같은 편이 됐다. 그 집엔 가스레인지가 있었고 우리 집엔 라면이 있었다. 세탁기 소음 얘기는 국물까지 다 마신 뒤에 하기로 했다.', 0, 0, NULL),
    ('demo-post-together-4', 'demo-together', '은재', 'fiction', '00:04:00',
     '문이 열리자 우리가 사는 마을이 발밑에 매달려 있었다. 햇빛은 지붕이 아니라 우물에서 솟았다.'
     || char(10, 10) || '도윤이 먼저 손을 내밀었다. “내가 뛰면 줄을 잡아. 네가 내 매듭 싫어하는 건 알아서, 이번엔 네가 묶었어.”', 0, 0, 'demo-post-together-1'),

    -- First line · returned letters.
    ('demo-post-letter-1', 'demo-letter', '은재', 'fiction', '00:01:00',
     '모든 편지가 반송되던 계절이었다. 수취인 불명이라는 도장이 돌아온 봉투마다 같은 자리에 찍혀 있었다. 한 장만 빼고. 그 봉투에는 내 주소가 아니라 내가 잊은 집의 주소가 적혀 있었다.', 0, 1, NULL),
    ('demo-post-letter-2', 'demo-letter', '한여름', 'daily', '00:02:00',
     '이사하던 날 우편함에 내 이름을 뗀 줄 알았다. 새로 입주한 사람이 전화해 삼 년 전 내가 나에게 보낸 엽서를 건네줬다.'
     || char(10, 10) || '뒷면엔 “여기서 잘 지내고 있니?”라고 적혀 있었다. 그땐 오래 살 줄 알았나 보다.', 0, 0, NULL),
    ('demo-post-letter-3', 'demo-letter', '해온', 'daily', '00:03:00',
     '할머니는 잘못 배달된 편지를 돌려보낼 때 봉투를 한 번 꼭 눌러 주었다. 멀리 다녀왔으니 봉투도 조금 쉬어야 한다면서. 나는 다 읽고 지운 문자를 보낼 때 가끔 그 손을 떠올린다.', 0, 0, NULL),
    ('demo-post-letter-4', 'demo-letter', '모연', 'fiction', '00:04:00',
     '주소를 알아본 건 나보다 택배 기사였다. 그는 지워진 동네 이름을 보더니 배송표에서 자기 이름 옆의 빈칸을 가리켰다. “여기도 늘 반송이래요. 같이 가 봅시다.”', 0, 0, 'demo-post-letter-1'),

    -- Keywords · last train, glass marble, old promise.
    ('demo-post-train-1', 'demo-last-train', '소금', 'fiction', '00:01:00',
     '막차가 오기까지 세 정거장. 나는 주머니에서 유리 구슬을 굴렸다. 한쪽 눈에 구슬을 대고 보면 너를 기다리던 오래전 승강장이 여전히 보였다.', 0, 1, NULL),
    ('demo-post-train-2', 'demo-last-train', '해온', 'daily', '00:02:00',
     '아빠 차 뒷좌석 아래에서 초등학교 때 주운 유리 구슬이 나왔다. 막차를 놓치면 아직도 데리러 오겠다는 사람에게 그걸 보여줬다. 아빠는 딱 한 번 내가 막차를 놓쳤던 날의 편의점 이름까지 기억했다.', 0, 0, NULL),
    ('demo-post-train-3', 'demo-last-train', '한여름', 'daily', '00:03:00',
     '막차를 기다리다 자판기 밑에서 유리 구슬을 주웠다. 어린 동생과 하나씩 나눠 갖기로 해 놓고 욕심내 다섯 개를 숨기던 때가 떠올랐다. 집에 가면 택배 상자를 하나 접어야겠다.', 0, 0, NULL),
    ('demo-post-train-4', 'demo-last-train', '은재', 'fiction', '00:04:00',
     '구슬 속의 너는 내가 보고 있다는 걸 알았다. 승강장 줄을 천천히 지우고 돌아서서 말했다. “오늘은 굳이 안 기다려도 돼.”'
     || char(10, 10) || '그제야 반대편 전광판에 내가 타야 할 막차가 떴다.', 0, 0, 'demo-post-train-1'),

    -- Dialogue · saying goodbye.
    ('demo-post-promise-1', 'demo-promise', '한여름', 'daily', '00:01:00',
     '헤어질 때는 내년에 꼭 보자고 했는데, 어느새 계절을 두 번이나 더 보냈다. 서랍에서 옛 영화표를 발견한 날, 먼저 메시지를 보냈다. 이번에는 내년 얘기 없이 다음 주 수요일을 골랐다.', 0, 0, NULL),
    ('demo-post-promise-2', 'demo-promise', '모연', 'fiction', '00:02:00',
     '“다시 만나자는 말을 그렇게 쉽게 하는 사람은 너밖에 없을 거야.”'
     || char(10, 10) || '네가 내게 준 기차표에는 도착지가 없었다. 대신 뒷면에 네가 꼭 기억하는, 내가 역에 가장 일찍 도착하는 시간이 적혀 있었다.', 0, 1, NULL),
    ('demo-post-promise-3', 'demo-promise', '소금', 'daily', '00:03:00',
     '가게가 문을 닫는 날 사장님은 늘 하던 대로 내일 보자고 했다. 나는 문밖에서 알겠다고 두 번 말하고 왔다. 열쇠를 꽂다가 내일은 어디서 커피를 살지 처음 생각했다.', 0, 0, NULL),
    ('demo-post-promise-4', 'demo-promise', '해온', 'fiction', '00:04:00',
     '표 뒤에 적힌 시간은 여섯 시 십칠 분. 내가 플랫폼에 도착한 건 여섯 시 십팔 분이었다. 열차가 이미 떠난 자리에 네가 서 있었다. “표는 필요 없었어. 이번엔 나도 기다려 보고 싶었거든.”', 0, 0, 'demo-post-promise-2'),

    -- Twist · finding family in a friend.
    ('demo-post-sibling-1', 'demo-sibling', '은재', 'fiction', '00:01:00',
     '우리는 밥을 먹고 나면 꼭 숟가락을 뒤집어 놓았다. 식당 주인이 우리 둘을 보고 오래 본 자매 같다고 했을 때까진 웃었다.'
     || char(10, 10) || '친구가 꺼낸 옛 사진 속 식탁에는 나와 같은 숟가락이 두 개 놓여 있었다.', 0, 1, NULL),
    ('demo-post-sibling-2', 'demo-sibling', '모연', 'daily', '00:02:00',
     '가족 모임에 처음 데려간 친구가 반찬 그릇을 엎지르고는 웃었다. 엄마는 내가 어릴 때 실수하면 꼭 그렇게 먼저 웃었다고 했다. 함께 살아본 적도 없는 사람한테서 내 어릴 적을 전해 들을 줄은 몰랐다.', 0, 0, NULL),
    ('demo-post-sibling-3', 'demo-sibling', '소금', 'daily', '00:03:00',
     '새로 친해진 애와 내가 같은 할머니를 닮았다는 말을 들었다. 같은 할머니가 있느냐고 물었더니 우리는 각자 다른 주소를 댔다. 치매 환자를 돌보던 두 사람이 똑같은 말로 우리를 재웠을 수도 있겠다고 생각했다.', 0, 0, NULL),
    ('demo-post-sibling-4', 'demo-sibling', '한여름', 'fiction', '00:04:00',
     '그 사진 얘기를 꺼내면 우정이 끝날까 봐 나는 한 주 동안 못 본 척했다. 금요일에 그 애가 커피 두 잔을 내려놓으며 물었다. “언니라고 부르는 건, 네가 괜찮을 때 할까?”', 0, 0, 'demo-post-sibling-1')
ON CONFLICT(id) DO UPDATE SET tag = excluded.tag;

-- Sample weekly likes. The original sunset scores are kept above.
UPDATE demo_post_templates
SET likes = CASE id
  WHEN 'demo-post-together-1' THEN 86 WHEN 'demo-post-together-2' THEN 54
  WHEN 'demo-post-together-3' THEN 22 WHEN 'demo-post-together-4' THEN 39
  WHEN 'demo-post-letter-1' THEN 75 WHEN 'demo-post-letter-2' THEN 34
  WHEN 'demo-post-letter-3' THEN 16 WHEN 'demo-post-letter-4' THEN 25
  WHEN 'demo-post-train-1' THEN 68 WHEN 'demo-post-train-2' THEN 44
  WHEN 'demo-post-train-3' THEN 10 WHEN 'demo-post-train-4' THEN 29
  WHEN 'demo-post-promise-1' THEN 48 WHEN 'demo-post-promise-2' THEN 64
  WHEN 'demo-post-promise-3' THEN 31 WHEN 'demo-post-promise-4' THEN 14
  WHEN 'demo-post-sibling-1' THEN 92 WHEN 'demo-post-sibling-2' THEN 58
  WHEN 'demo-post-sibling-3' THEN 8 WHEN 'demo-post-sibling-4' THEN 42
  ELSE likes
END;

-- Keep future placements tied to the actual KST day chosen by the Worker.
CREATE TRIGGER IF NOT EXISTS seed_demo_posts_on_assignment
AFTER INSERT ON prompt_assignments
BEGIN
  INSERT INTO posts (id, date, author, tag, published_at, body, likes, relay_enabled, parent_id)
  SELECT id, NEW.date, author, tag, NEW.date || 'T' || posted_at || 'Z', body, likes, relay_enabled, parent_id
  FROM demo_post_templates
  WHERE prompt_id = NEW.prompt_id
  ON CONFLICT(id) DO NOTHING;
END;

-- Unassigned demo posts can be liked before they are materialized.
CREATE TABLE IF NOT EXISTS demo_post_likes (
  post_id TEXT NOT NULL REFERENCES demo_post_templates(id) ON DELETE CASCADE,
  account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  liked_at INTEGER NOT NULL,
  PRIMARY KEY (post_id, account_id)
) STRICT;

CREATE TRIGGER IF NOT EXISTS transfer_demo_likes_on_publication
AFTER INSERT ON posts
BEGIN
  INSERT OR IGNORE INTO post_likes (post_id, account_id, liked_at)
  SELECT post_id, account_id, liked_at FROM demo_post_likes WHERE post_id = NEW.id;
  DELETE FROM demo_post_likes WHERE post_id = NEW.id;
END;

-- Add examples to dates that were assigned before this seed was installed.
INSERT INTO posts (id, date, author, tag, published_at, body, likes, relay_enabled, parent_id)
SELECT examples.id, assigned.date, examples.author, examples.tag, assigned.date || 'T' || examples.posted_at || 'Z',
       examples.body, examples.likes, examples.relay_enabled, examples.parent_id
FROM demo_post_templates AS examples
JOIN prompt_assignments AS assigned ON assigned.prompt_id = examples.prompt_id
WHERE 1
ON CONFLICT(id) DO NOTHING;

UPDATE posts
SET (likes, tag) = (SELECT template.likes, template.tag FROM demo_post_templates AS template WHERE template.id = posts.id)
WHERE author_id IS NULL AND EXISTS (SELECT 1 FROM demo_post_templates AS template WHERE template.id = posts.id);
