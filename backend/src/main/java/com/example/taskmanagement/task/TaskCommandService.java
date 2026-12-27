package com.example.taskmanagement.task;

import java.util.ArrayList;
import java.util.List;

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
	public TaskResponse create(TaskSaveRequest request) {
		TaskList list = findList(request.listId());
		Task task = new Task(list, request.title(), request.description(), request.priority(), request.dueDate(),
				nextPosition(list));
		return TaskResponse.from(taskRepository.save(task));
	}

	/**
	 * タスクの全項目を更新する。リストが変わるときは移動先の末尾に入れ、変わらなければ並び順を保つ。
	 * タスクがなければ404、リストがなければ400を返す。
	 */
	public TaskResponse update(Long id, TaskSaveRequest request) {
		Task task = findTask(id);
		TaskList list = findList(request.listId());
		if (!task.getList().getId().equals(list.getId())) {
			task.moveTo(list, nextPosition(list));
		}
		// 取得したタスクの変更は、トランザクションの終わりに自動でDBへ保存される
		task.update(request.title(), request.description(), request.priority(), request.dueDate());
		return TaskResponse.from(task);
	}

	/**
	 * タスクを指定した位置へ移し、移動先のリストの順番を1から振り直す。
	 * タスクがなければ404、リストや、その中のbeforeIdのタスクがなければ400を返す。
	 */
	public TaskResponse move(Long id, TaskMoveRequest request) {
		Task task = findTask(id);
		TaskList list = findList(request.listId());

		List<Task> tasks = findTasks(list);
		tasks.remove(task);
		tasks.add(findIndex(tasks, request.beforeId()), task);
		renumber(list, tasks);
		return TaskResponse.from(task);
	}

	/** タスクをDBの表から行ごと消す（物理削除）。元には戻せない。タスクがなければ404を返す。 */
	public void delete(Long id) {
		taskRepository.delete(findTask(id));
	}

	/** リストのタスクを1回だけ並べ替える。同じ順位のタスクは、今の並び順を保つ。リストがなければ404を返す。 */
	public TaskListResponse sort(Long listId, TaskSortKey key) {
		TaskList list = taskListRepository.findById(listId)
			.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
		List<Task> tasks = findTasks(list);
		tasks.sort(key.comparator());
		renumber(list, tasks);
		return new TaskListResponse(list.getId(), list.getName(), tasks.stream().map(TaskResponse::from).toList());
	}

	/** リストのタスクを、今の並び順で返す。戻り値は並べ替えてよい。 */
	private List<Task> findTasks(TaskList list) {
		return new ArrayList<>(taskRepository.findByListIdOrderByPositionAscIdAsc(list.getId()));
	}

	/** tasksの順に、リスト内の順番を1から振り直す。 */
	private void renumber(TaskList list, List<Task> tasks) {
		for (int i = 0; i < tasks.size(); i++) {
			tasks.get(i).moveTo(list, i + 1);
		}
	}

	/** beforeIdのタスクの位置を返す。nullなら末尾の位置を返す。 */
	private int findIndex(List<Task> tasks, Long beforeId) {
		if (beforeId == null) {
			return tasks.size();
		}
		for (int i = 0; i < tasks.size(); i++) {
			if (tasks.get(i).getId().equals(beforeId)) {
				return i;
			}
		}
		throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
	}

	private Task findTask(Long id) {
		return taskRepository.findById(id)
			.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
	}

	private TaskList findList(Long id) {
		return taskListRepository.findById(id)
			.orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST));
	}

	/** リストの末尾に入れるときの順番。 */
	private int nextPosition(TaskList list) {
		return taskRepository.findMaxPosition(list.getId()) + 1;
	}

}
