package com.example.taskmanagement.task;

import java.util.Comparator;
import java.util.List;

/** タスクの並べ替えの基準。 */
public enum TaskSortKey {

	/** 高・中・低の順。 */
	PRIORITY(Comparator.comparingInt(task -> List.of("高", "中", "低").indexOf(task.getPriority()))),

	/** 期限の早い順。期限のないタスクは最後に置く。 */
	DUE_DATE(Comparator.comparing(Task::getDueDate, Comparator.nullsLast(Comparator.naturalOrder())));

	private final Comparator<Task> comparator;

	TaskSortKey(Comparator<Task> comparator) {
		this.comparator = comparator;
	}

	Comparator<Task> comparator() {
		return comparator;
	}

}
