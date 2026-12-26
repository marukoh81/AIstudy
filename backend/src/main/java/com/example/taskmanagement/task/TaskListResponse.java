package com.example.taskmanagement.task;

import java.util.List;

/** APIで返すリスト。タスクは並び順どおりに入る。 */
public record TaskListResponse(Long id, String name, List<TaskResponse> tasks) {
}
