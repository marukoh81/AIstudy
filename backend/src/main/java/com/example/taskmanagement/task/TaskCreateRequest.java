package com.example.taskmanagement.task;

import java.time.LocalDate;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

/**
 * タスクの登録でAPIが受け取る内容。
 * 文字数は、DBのVARCHARと同じ数え方（絵文字も1文字）にするため、@Sizeではなく@Patternで確かめる。
 * DBに保存できない制御文字（\x00）も、ここで断る。
 */
public record TaskCreateRequest(
		@NotNull Long listId,
		@NotEmpty @Pattern(regexp = "[^\\x00]{0,100}") String title,
		@Pattern(regexp = "[^\\x00]{0,2000}") String description,
		@NotNull @Pattern(regexp = "高|中|低") String priority,
		LocalDate dueDate) {

	/** 入力を確かめる前に、タイトルの前後の空白を除き、説明文がなければ長さ0の文字列にする。 */
	public TaskCreateRequest {
		title = title == null ? null : title.strip();
		description = description == null ? "" : description;
	}

}
