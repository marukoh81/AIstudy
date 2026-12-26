package com.example.taskmanagement.task;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** リスト（未着手・進行中・完了）。java.util.Listと区別するため、TaskListという名前にしている。 */
@Entity
@Table(name = "lists")
public class TaskList {

	@Id
	private Long id;

	private String name;

	private int position;

	protected TaskList() {
	}

	public Long getId() {
		return id;
	}

	public String getName() {
		return name;
	}

	public int getPosition() {
		return position;
	}

}
