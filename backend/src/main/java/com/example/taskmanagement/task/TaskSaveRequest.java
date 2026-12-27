package com.example.taskmanagement.task;

import java.time.LocalDate;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

/**
 * タスクの登録と更新でAPIが受け取る内容。
 * 文字数は、DBのVARCHARと同じ数え方（絵文字も1文字）にするため、@Sizeではなく@Patternで確かめる。
 * DBに保存できない制御文字（\x00）も、ここで断る。
 */
public record TaskSaveRequest(
		@NotNull Long listId,
		@NotEmpty @Pattern(regexp = "[^\\x00]{0,100}") String title,
		@Pattern(regexp = "[^\\x00]{0,2000}") String description,
		@NotNull @Pattern(regexp = "高|中|低") String priority,
		LocalDate dueDate) {

	/** 入力を確かめる前に、タイトルの前後の空白を除き、説明文がなければ長さ0の文字列にする。 */
	public TaskSaveRequest {
		title = title == null ? null : title.strip();
		description = description == null ? "" : description;
	}

	/** 期限は「2026-12-31」の形で表せる、西暦1年から9999年までにする。 */
	@AssertTrue
	public boolean isDueDateInRange() {
		return dueDate == null || (dueDate.getYear() >= 1 && dueDate.getYear() <= 9999);
	}

}
