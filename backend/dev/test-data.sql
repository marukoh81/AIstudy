-- 開発時の確認に使うテストデータ。tasksが空のときだけ登録する。
-- 期限は、実行した日を基準に決める。
INSERT INTO tasks (list_id, title, description, priority, due_date, position)
SELECT list_id, title, description, priority, CURRENT_DATE + days, position
FROM (VALUES
    (1, 'レポートを提出する', '参考文献を3冊以上入れる', '高', -4,           1),
    (1, '参考書を買う',       '',                         '中', 0,            2),
    (1, '部屋を片付ける',     '',                         '低', NULL::integer, 3),
    (1, 'Javaの復習をする',   'Spring Bootの章を読む',    '中', 7,            4),
    (2, '画面のHTMLを書く',   '',                         '高', 4,            1),
    (2, 'APIのテストを書く',  '一覧と検索を確認する',     '中', 1,            2),
    (3, '要件を整理する',     '',                         '中', -2,           1),
    (3, 'DBの表を作る',       'listsとtasksの2つ',        '高', NULL,         2)
) AS data (list_id, title, description, priority, days, position)
WHERE NOT EXISTS (SELECT 1 FROM tasks)
ORDER BY list_id, position;
