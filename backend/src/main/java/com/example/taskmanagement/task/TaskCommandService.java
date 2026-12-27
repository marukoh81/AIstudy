package com.example.taskmanagement.task;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** タスクの変更。1つの操作による変更は、すべて保存されるか、まったく保存されないかのどちらかになる。 */
@Service
@Transactional
public class TaskCommandService {

	private final TaskListRepository taskListRepository;

	private final TaskRepository taskRepository;

	public TaskCommandService(TaskListRepository taskListRepository, TaskRepository taskRepository) {
		this.taskListRepository = taskListRepository;
		this.taskRepository = taskRepository;
	}

	/** タスクをリストの末尾に登録する。リストがなければ400を返す。 */
	public TaskResponse create(TaskCreateRequest request) {
		TaskList list = taskListRepository.findById(request.listId())
			.orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST));
		int position = taskRepository.findMaxPosition(list.getId()) + 1;
		Task task = new Task(list, request.title(), request.description(), request.priority(), request.dueDate(),
				position);
		return TaskResponse.from(taskRepository.save(task));
	}

}
