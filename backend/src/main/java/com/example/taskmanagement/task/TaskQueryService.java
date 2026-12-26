package com.example.taskmanagement.task;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** リストとタスクの読み取り。 */
@Service
@Transactional(readOnly = true)
public class TaskQueryService {

	private final TaskListRepository taskListRepository;

	private final TaskRepository taskRepository;

	public TaskQueryService(TaskListRepository taskListRepository, TaskRepository taskRepository) {
		this.taskListRepository = taskListRepository;
		this.taskRepository = taskRepository;
	}

	/** すべてのリストを、それぞれのタスクと一緒に返す。 */
	public List<TaskListResponse> findLists() {
		// リストごとにSQLを発行しないよう、全タスクを1回で取得して分ける
		Map<Long, List<TaskResponse>> tasksByListId = search("", null, null).stream()
			.collect(Collectors.groupingBy(TaskResponse::listId));

		return taskListRepository.findAllByOrderByPositionAscIdAsc()
			.stream()
			.map(list -> new TaskListResponse(list.getId(), list.getName(),
					tasksByListId.getOrDefault(list.getId(), List.of())))
			.toList();
	}

	/** 条件をすべて満たすタスクを返す。 */
	public List<TaskResponse> search(String keyword, String priority, Long listId) {
		return taskRepository.search(keyword, priority, listId).stream().map(TaskResponse::from).toList();
	}

}
