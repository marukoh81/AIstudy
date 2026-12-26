package com.example.taskmanagement.task;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.empty;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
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
	}

}
