package com.example.taskmanagement.task;

import java.util.List;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class TaskController {

	private final TaskQueryService taskQueryService;

	public TaskController(TaskQueryService taskQueryService) {
		this.taskQueryService = taskQueryService;
	}

	/** 3つのリストとタスクの一覧。 */
	@GetMapping("/lists")
	public List<TaskListResponse> lists() {
		return taskQueryService.findLists();
	}

	/** タスクの検索。条件はすべて省略でき、誤った値には400を返す。 */
	@GetMapping("/tasks")
	public List<TaskResponse> tasks(@RequestParam(defaultValue = "") @Size(max = 100) String keyword,
			@RequestParam(required = false) @Pattern(regexp = "高|中|低") String priority,
			@RequestParam(required = false) Long listId) {
		return taskQueryService.search(keyword, priority, listId);
	}

}
