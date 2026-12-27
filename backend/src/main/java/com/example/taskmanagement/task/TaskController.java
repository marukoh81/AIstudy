package com.example.taskmanagement.task;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class TaskController {

	private final TaskQueryService taskQueryService;

	private final TaskCommandService taskCommandService;

	public TaskController(TaskQueryService taskQueryService, TaskCommandService taskCommandService) {
		this.taskQueryService = taskQueryService;
		this.taskCommandService = taskCommandService;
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

	/** タスクの登録。リストの末尾に入れ、登録した内容を返す。誤った入力には400を返し、保存しない。 */
	@PostMapping("/tasks")
	@ResponseStatus(HttpStatus.CREATED)
	public TaskResponse create(@Valid @RequestBody TaskCreateRequest request) {
		return taskCommandService.create(request);
	}

}
