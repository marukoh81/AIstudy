package com.example.taskmanagement.task;

import java.time.LocalDate;

/** APIで返すタスク。 */
public record TaskResponse(Long id, Long listId, String title, String description, String priority,
		LocalDate dueDate) {

	static TaskResponse from(Task task) {
		return new TaskResponse(task.getId(), task.getList().getId(), task.getTitle(), task.getDescription(),
				task.getPriority(), task.getDueDate());
	}

}
