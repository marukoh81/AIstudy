package com.example.taskmanagement.task;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.empty;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

/** 実際のDBを使うテスト。@Transactionalにより、テスト中の変更（削除も含む）は終了時にすべて取り消される。 */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class TaskControllerTests {

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private JdbcTemplate jdbc;

	@BeforeEach
	void setUp() {
		jdbc.update("DELETE FROM tasks");
		// 番号の順と並び順が一致しないように登録する
		insert(2, "Write HTML", "", "高", null, 1);
		insert(1, "本を買う", "", "中", null, 2);
		insert(1, "レポートを書く", "3冊読む", "高", LocalDate.of(2026, 12, 20), 1);
		insert(1, "達成率100%にする", "", "低", null, 3);
	}

	private void insert(long listId, String title, String description, String priority, LocalDate dueDate,
			int position) {
		jdbc.update("INSERT INTO tasks (list_id, title, description, priority, due_date, position)"
				+ " VALUES (?, ?, ?, ?, ?, ?)", listId, title, description, priority, dueDate, position);
	}

	/** 名前と値を交互に渡して検索する。 */
	private ResultActions search(String... params) throws Exception {
		var request = get("/api/tasks");
		for (int i = 0; i < params.length; i += 2) {
			request.param(params[i], params[i + 1]);
		}
		return mockMvc.perform(request);
	}

	@Test
	void リストとタスクを並び順どおりに返す() throws Exception {
		mockMvc.perform(get("/api/lists"))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$[*].id", contains(1, 2, 3)))
			.andExpect(jsonPath("$[*].name", contains("未着手", "進行中", "完了")))
			.andExpect(jsonPath("$[0].tasks[*].title", contains("レポートを書く", "本を買う", "達成率100%にする")))
			.andExpect(jsonPath("$[1].tasks[*].title", contains("Write HTML")))
			.andExpect(jsonPath("$[2].tasks", empty()));
	}

	@Test
	void タスクの全項目を返す() throws Exception {
		search("keyword", "レポート").andExpect(status().isOk())
			.andExpect(jsonPath("$", hasSize(1)))
			.andExpect(jsonPath("$[0].id").isNumber())
			.andExpect(jsonPath("$[0].listId").value(1))
			.andExpect(jsonPath("$[0].title").value("レポートを書く"))
			.andExpect(jsonPath("$[0].description").value("3冊読む"))
			.andExpect(jsonPath("$[0].priority").value("高"))
			.andExpect(jsonPath("$[0].dueDate").value("2026-12-20"));
	}

	@Test
	void 条件がなければ全件をリストの順に返す() throws Exception {
		search().andExpect(status().isOk())
			.andExpect(jsonPath("$[*].title", contains("レポートを書く", "本を買う", "達成率100%にする", "Write HTML")));
	}

	@Test
	void 期限がないタスクはnullを返す() throws Exception {
		search("keyword", "本を買う").andExpect(jsonPath("$[0].dueDate").value((Object) null));
	}

	@Test
	void タイトルの検索は大文字と小文字を区別しない() throws Exception {
		search("keyword", "html").andExpect(jsonPath("$[*].title", contains("Write HTML")));
	}

	@Test
	void 記号も普通の文字として検索する() throws Exception {
		search("keyword", "%").andExpect(jsonPath("$[*].title", contains("達成率100%にする")));
		search("keyword", "_").andExpect(jsonPath("$", empty()));
	}

	@Test
	void 優先度とリストで絞り込む() throws Exception {
		search("priority", "高").andExpect(jsonPath("$[*].title", contains("レポートを書く", "Write HTML")));
		search("listId", "2").andExpect(jsonPath("$[*].title", contains("Write HTML")));
		search("priority", "高", "listId", "1", "keyword", "書く")
			.andExpect(jsonPath("$[*].title", contains("レポートを書く")));
	}

	@Test
	void 該当がなければ空の配列を返す() throws Exception {
		search("keyword", "存在しない").andExpect(status().isOk()).andExpect(jsonPath("$", empty()));
		search("listId", "99").andExpect(status().isOk()).andExpect(jsonPath("$", empty()));
	}

	@Test
	void 誤った条件には400を返す() throws Exception {
		search("priority", "最高").andExpect(status().isBadRequest());
		search("listId", "abc").andExpect(status().isBadRequest());
		search("keyword", "あ".repeat(101)).andExpect(status().isBadRequest());
		search("keyword", "あ".repeat(100)).andExpect(status().isOk());
		// 登録と同じく、制御文字は断り、絵文字は1文字と数える
		search("keyword", "a\0b").andExpect(status().isBadRequest());
		search("keyword", "😀".repeat(100)).andExpect(status().isOk());
		search("keyword", "😀".repeat(101)).andExpect(status().isBadRequest());
	}

	private ResultActions create(String json) throws Exception {
		return mockMvc.perform(post("/api/tasks").contentType(MediaType.APPLICATION_JSON).content(json));
	}

	private ResultActions createWithTexts(String title, String description) throws Exception {
		return create("""
				{"listId": 1, "title": "%s", "description": "%s", "priority": "中", "dueDate": null}
				""".formatted(title, description));
	}

	@Test
	void 登録したタスクを返し_リストの末尾に入れる() throws Exception {
		create("""
				{"listId": 1, "title": " 部屋を片付ける　", "description": "1行目\\n2行目", "priority": "低", "dueDate": "2026-12-31"}
				""").andExpect(status().isCreated())
			.andExpect(jsonPath("$.id").isNumber())
			.andExpect(jsonPath("$.listId").value(1))
			.andExpect(jsonPath("$.title").value("部屋を片付ける"))
			.andExpect(jsonPath("$.description").value("1行目\n2行目"))
			.andExpect(jsonPath("$.priority").value("低"))
			.andExpect(jsonPath("$.dueDate").value("2026-12-31"));

		search("listId", "1")
			.andExpect(jsonPath("$[*].title", contains("レポートを書く", "本を買う", "達成率100%にする", "部屋を片付ける")));
		assertThat(jdbc.queryForObject("SELECT position FROM tasks WHERE title = '部屋を片付ける'", Integer.class))
			.isEqualTo(4);
	}

	@Test
	void 空のリストにも登録でき_説明文と期限は省略できる() throws Exception {
		create("""
				{"listId": 3, "title": "終わったこと", "priority": "中"}
				""").andExpect(status().isCreated())
			.andExpect(jsonPath("$.description").value(""))
			.andExpect(jsonPath("$.dueDate").value((Object) null));
		search("listId", "3").andExpect(jsonPath("$[*].title", contains("終わったこと")));
	}

	@Test
	void SQLやHTMLも文字のまま登録する() throws Exception {
		createWithTexts("'; DROP TABLE tasks; --", "<b>太字</b>").andExpect(status().isCreated());
		search("keyword", "DROP TABLE").andExpect(jsonPath("$[0].title").value("'; DROP TABLE tasks; --"))
			.andExpect(jsonPath("$[0].description").value("<b>太字</b>"));
	}

	@Test
	void 文字数は上限まで登録でき_絵文字も1文字と数える() throws Exception {
		createWithTexts("😀".repeat(100), "😀".repeat(2000)).andExpect(status().isCreated());
		createWithTexts("あ".repeat(101), "").andExpect(status().isBadRequest());
		createWithTexts("あ", "あ".repeat(2001)).andExpect(status().isBadRequest());
	}

	@ParameterizedTest
	@ValueSource(strings = { "0001-01-01", "9999-12-31" })
	void 期限は西暦1年から9999年まで登録できる(String dueDate) throws Exception {
		create("""
				{"listId": 3, "title": "期限の確認", "priority": "中", "dueDate": "%s"}
				""".formatted(dueDate)).andExpect(status().isCreated());
		search("listId", "3").andExpect(jsonPath("$[0].dueDate").value(dueDate));
	}

	@ParameterizedTest
	@ValueSource(strings = { "0000-12-31", "-0001-01-01", "+10000-01-01", "+999999999-12-31" })
	void 範囲の外の期限には400を返し_保存しない(String dueDate) throws Exception {
		String json = """
				{"listId": 1, "title": "本を買う", "priority": "中", "dueDate": "%s"}
				""".formatted(dueDate);
		create(json).andExpect(status().isBadRequest());
		update(idOf("本を買う"), json).andExpect(status().isBadRequest());
		search().andExpect(jsonPath("$", hasSize(4)));
		search("keyword", "本を買う").andExpect(jsonPath("$[0].dueDate").value((Object) null));
	}

	@ParameterizedTest
	@ValueSource(strings = {
			"{\"listId\": 1, \"priority\": \"中\"}",
			"{\"listId\": 1, \"title\": \"\", \"priority\": \"中\"}",
			"{\"listId\": 1, \"title\": \" 　\", \"priority\": \"中\"}",
			"{\"listId\": 1, \"title\": \"a\\u0000b\", \"priority\": \"中\"}",
			"{\"listId\": 1, \"title\": \"a\"}",
			"{\"listId\": 1, \"title\": \"a\", \"priority\": \"最高\"}",
			"{\"title\": \"a\", \"priority\": \"中\"}",
			"{\"listId\": 99, \"title\": \"a\", \"priority\": \"中\"}",
			"{\"listId\": 1, \"title\": \"a\", \"priority\": \"中\", \"dueDate\": \"2026-02-30\"}",
			"{" })
	void 誤った入力には400を返し_保存しない(String json) throws Exception {
		create(json).andExpect(status().isBadRequest());
		search().andExpect(jsonPath("$", hasSize(4)));
	}

	private ResultActions update(long id, String json) throws Exception {
		return mockMvc.perform(put("/api/tasks/{id}", id).contentType(MediaType.APPLICATION_JSON).content(json));
	}

	private long idOf(String title) {
		return jdbc.queryForObject("SELECT id FROM tasks WHERE title = ?", Long.class, title);
	}

	@Test
	void 全項目を更新し_リストが同じなら並び順を保つ() throws Exception {
		long id = idOf("レポートを書く");
		update(id, """
				{"listId": 1, "title": " <b>変更後</b> ", "description": "'; DROP TABLE tasks; --", "priority": "低", "dueDate": "2027-01-05"}
				""").andExpect(status().isOk())
			.andExpect(jsonPath("$.id").value(id))
			.andExpect(jsonPath("$.title").value("<b>変更後</b>"));

		search("listId", "1").andExpect(jsonPath("$[*].title", contains("<b>変更後</b>", "本を買う", "達成率100%にする")))
			.andExpect(jsonPath("$[0].id").value(id))
			.andExpect(jsonPath("$[0].description").value("'; DROP TABLE tasks; --"))
			.andExpect(jsonPath("$[0].priority").value("低"))
			.andExpect(jsonPath("$[0].dueDate").value("2027-01-05"));
	}

	@Test
	void 説明文と期限を空に戻せる() throws Exception {
		update(idOf("レポートを書く"), """
				{"listId": 1, "title": "レポートを書く", "description": "", "priority": "高", "dueDate": null}
				""").andExpect(status().isOk());
		search("keyword", "レポート").andExpect(jsonPath("$[0].description").value(""))
			.andExpect(jsonPath("$[0].dueDate").value((Object) null));
	}

	@Test
	void リストを変えると移動先の末尾に入る() throws Exception {
		update(idOf("Write HTML"), """
				{"listId": 1, "title": "Write HTML", "priority": "高"}
				""").andExpect(status().isOk()).andExpect(jsonPath("$.listId").value(1));

		search("listId", "1")
			.andExpect(jsonPath("$[*].title", contains("レポートを書く", "本を買う", "達成率100%にする", "Write HTML")));
		search("listId", "2").andExpect(jsonPath("$", empty()));
		assertThat(jdbc.queryForObject("SELECT position FROM tasks WHERE title = 'Write HTML'", Integer.class))
			.isEqualTo(4);
	}

	@ParameterizedTest
	@ValueSource(strings = {
			"{\"listId\": 1, \"title\": \" 　\", \"priority\": \"中\"}",
			"{\"listId\": 1, \"title\": \"変更後\", \"priority\": \"最高\"}",
			"{\"listId\": 99, \"title\": \"変更後\", \"priority\": \"中\"}",
			"{\"title\": \"変更後\", \"priority\": \"中\"}" })
	void 誤った内容での更新には400を返し_元の内容を残す(String json) throws Exception {
		update(idOf("本を買う"), json).andExpect(status().isBadRequest());
		search("listId", "1").andExpect(jsonPath("$[*].title", contains("レポートを書く", "本を買う", "達成率100%にする")));
	}

	@Test
	void 存在しないタスクの更新には404を返す() throws Exception {
		update(0, """
				{"listId": 1, "title": "変更後", "priority": "中"}
				""").andExpect(status().isNotFound());
	}

	private ResultActions move(long id, long listId, Long beforeId) throws Exception {
		return mockMvc.perform(put("/api/tasks/{id}/position", id).contentType(MediaType.APPLICATION_JSON)
			.content("{\"listId\": %d, \"beforeId\": %s}".formatted(listId, beforeId)));
	}

	@Test
	void 同じリストの中で順番を変える() throws Exception {
		move(idOf("達成率100%にする"), 1, idOf("レポートを書く")).andExpect(status().isOk());
		search("listId", "1").andExpect(jsonPath("$[*].title", contains("達成率100%にする", "レポートを書く", "本を買う")));

		move(idOf("達成率100%にする"), 1, idOf("本を買う")).andExpect(status().isOk());
		search("listId", "1").andExpect(jsonPath("$[*].title", contains("レポートを書く", "達成率100%にする", "本を買う")));

		move(idOf("レポートを書く"), 1, null).andExpect(status().isOk());
		search("listId", "1").andExpect(jsonPath("$[*].title", contains("達成率100%にする", "本を買う", "レポートを書く")));
	}

	@Test
	void 別のリストの狙った位置へ移す() throws Exception {
		move(idOf("Write HTML"), 1, idOf("本を買う")).andExpect(status().isOk())
			.andExpect(jsonPath("$.listId").value(1))
			.andExpect(jsonPath("$.priority").value("高"));
		search("listId", "1")
			.andExpect(jsonPath("$[*].title", contains("レポートを書く", "Write HTML", "本を買う", "達成率100%にする")));
		search("listId", "2").andExpect(jsonPath("$", empty()));

		move(idOf("本を買う"), 3, null).andExpect(status().isOk());
		search("listId", "3").andExpect(jsonPath("$[*].title", contains("本を買う")));
	}

	@Test
	void 誤った移動先はエラーにし_元の並び順を残す() throws Exception {
		long id = idOf("本を買う");
		move(id, 99, null).andExpect(status().isBadRequest());
		// 移動先のリストにないタスクや、自分自身の前には入れられない
		move(id, 1, idOf("Write HTML")).andExpect(status().isBadRequest());
		move(id, 1, id).andExpect(status().isBadRequest());
		move(0, 1, null).andExpect(status().isNotFound());
		search().andExpect(jsonPath("$[*].title", contains("レポートを書く", "本を買う", "達成率100%にする", "Write HTML")));
	}

	private ResultActions sort(long listId, String json) throws Exception {
		return mockMvc
			.perform(post("/api/lists/{id}/sort", listId).contentType(MediaType.APPLICATION_JSON).content(json));
	}

	@Test
	void 優先度順に並べ替え_同じ優先度は元の順を保つ() throws Exception {
		insert(1, "低2", "", "低", null, 4);
		insert(1, "高2", "", "高", null, 5);
		insert(1, "中2", "", "中", null, 6);
		String[] sorted = { "レポートを書く", "高2", "本を買う", "中2", "達成率100%にする", "低2" };

		sort(1, "{\"key\": \"PRIORITY\"}").andExpect(status().isOk())
			.andExpect(jsonPath("$.id").value(1))
			.andExpect(jsonPath("$.name").value("未着手"))
			.andExpect(jsonPath("$.tasks[*].title", contains(sorted)));
		search("listId", "1").andExpect(jsonPath("$[*].title", contains(sorted)));
		search("listId", "2").andExpect(jsonPath("$[*].title", contains("Write HTML")));
	}

	@Test
	void 期限順に並べ替え_期限なしは最後に置く() throws Exception {
		insert(1, "12月20日の2件目", "", "高", LocalDate.of(2026, 12, 20), 4);
		insert(1, "12月1日", "", "低", LocalDate.of(2026, 12, 1), 5);
		sort(1, "{\"key\": \"DUE_DATE\"}").andExpect(status().isOk());
		search("listId", "1").andExpect(jsonPath("$[*].title",
				contains("12月1日", "レポートを書く", "12月20日の2件目", "本を買う", "達成率100%にする")));
	}

	@Test
	void 並べ替えた後も手動で動かせ_空のリストも並べ替えられる() throws Exception {
		sort(1, "{\"key\": \"PRIORITY\"}").andExpect(status().isOk());
		move(idOf("達成率100%にする"), 1, idOf("レポートを書く")).andExpect(status().isOk());
		search("listId", "1").andExpect(jsonPath("$[*].title", contains("達成率100%にする", "レポートを書く", "本を買う")));

		sort(3, "{\"key\": \"DUE_DATE\"}").andExpect(status().isOk()).andExpect(jsonPath("$.tasks", empty()));
	}

	@Test
	void 誤った並べ替えはエラーにする() throws Exception {
		sort(1, "{\"key\": \"TITLE\"}").andExpect(status().isBadRequest());
		sort(1, "{}").andExpect(status().isBadRequest());
		sort(99, "{\"key\": \"PRIORITY\"}").andExpect(status().isNotFound());
	}

	@Test
	void 削除したタスクはDBからも消え_ほかのタスクは残る() throws Exception {
		long id = idOf("本を買う");
		mockMvc.perform(delete("/api/tasks/{id}", id)).andExpect(status().isNoContent());

		// 検索の前に、削除のSQLがDBへ送られる
		search().andExpect(jsonPath("$[*].title", contains("レポートを書く", "達成率100%にする", "Write HTML")));
		assertThat(jdbc.queryForObject("SELECT count(*) FROM tasks WHERE id = ?", Integer.class, id)).isZero();

		mockMvc.perform(delete("/api/tasks/{id}", id)).andExpect(status().isNotFound());
	}

	@Test
	void 削除した後も_末尾への登録と並べ替えができる() throws Exception {
		mockMvc.perform(delete("/api/tasks/{id}", idOf("本を買う"))).andExpect(status().isNoContent());
		createWithTexts("新しいタスク", "").andExpect(status().isCreated());
		move(idOf("新しいタスク"), 1, idOf("達成率100%にする")).andExpect(status().isOk());
		search("listId", "1").andExpect(jsonPath("$[*].title", contains("レポートを書く", "新しいタスク", "達成率100%にする")));
	}

}
