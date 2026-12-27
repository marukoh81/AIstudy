package com.example.taskmanagement.task;

import java.time.LocalDate;

import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/** タスク。 */
@Entity
@Table(name = "tasks")
public class Task {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "list_id")
	private TaskList list;

	private String title;

	private String description;

	private String priority;

	/** 期限。設定しないときはnull。 */
	private LocalDate dueDate;

	private int position;

	protected Task() {
	}

	public Task(TaskList list, String title, String description, String priority, LocalDate dueDate, int position) {
		this.list = list;
		this.title = title;
		this.description = description;
		this.priority = priority;
		this.dueDate = dueDate;
		this.position = position;
	}

	/** 利用者が入力する項目を、すべて置き換える。リストを変えるときは{@link #moveTo}を使う。 */
	public void update(String title, String description, String priority, LocalDate dueDate) {
		this.title = title;
		this.description = description;
		this.priority = priority;
		this.dueDate = dueDate;
	}

	public void moveTo(TaskList list, int position) {
		this.list = list;
		this.position = position;
	}

	public Long getId() {
		return id;
	}

	public TaskList getList() {
		return list;
	}

	public String getTitle() {
		return title;
	}

	public String getDescription() {
		return description;
	}

	public String getPriority() {
		return priority;
	}

	public LocalDate getDueDate() {
		return dueDate;
	}

	public int getPosition() {
		return position;
	}

}
