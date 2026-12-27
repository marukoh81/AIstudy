package com.example.taskmanagement.task;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Pattern;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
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

	/** タスクの検索。条件はすべて省略でき、誤った値には400を返す。文字の確かめ方は{@link TaskSaveRequest}と同じ。 */
	@GetMapping("/tasks")
	public List<TaskResponse> tasks(
			@RequestParam(defaultValue = "") @Pattern(regexp = "[^\\x00]{0,100}") String keyword,
			@RequestParam(required = false) @Pattern(regexp = "高|中|低") String priority,
			@RequestParam(required = false) Long listId) {
		return taskQueryService.search(keyword, priority, listId);
	}

	/** タスクの登録。リストの末尾に入れ、登録した内容を返す。誤った入力には400を返し、保存しない。 */
	@PostMapping("/tasks")
	@ResponseStatus(HttpStatus.CREATED)
	public TaskResponse create(@Valid @RequestBody TaskSaveRequest request) {
		return taskCommandService.create(request);
	}

	/** タスクの更新。全項目を置き換え、更新した内容を返す。誤った入力には400、タスクがなければ404を返す。 */
	@PutMapping("/tasks/{id}")
	public TaskResponse update(@PathVariable Long id, @Valid @RequestBody TaskSaveRequest request) {
		return taskCommandService.update(id, request);
	}

	/** タスクの移動と並べ替え。誤った移動先には400、タスクがなければ404を返す。 */
	@PutMapping("/tasks/{id}/position")
	public TaskResponse move(@PathVariable Long id, @Valid @RequestBody TaskMoveRequest request) {
		return taskCommandService.move(id, request);
	}

	/** タスクの削除。DBからも消える。タスクがなければ404を返す。 */
	@DeleteMapping("/tasks/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void delete(@PathVariable Long id) {
		taskCommandService.delete(id);
	}

	/** リストの並べ替え。並べ替えたリストを返す。誤った基準には400、リストがなければ404を返す。 */
	@PostMapping("/lists/{id}/sort")
	public TaskListResponse sort(@PathVariable Long id, @Valid @RequestBody TaskSortRequest request) {
		return taskCommandService.sort(id, request.key());
	}

}
