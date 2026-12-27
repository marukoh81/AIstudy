package com.example.taskmanagement.task;

import jakarta.validation.constraints.NotNull;

/** タスクの移動でAPIが受け取る内容。beforeIdのタスクの前に入れ、nullならリストの末尾に入れる。 */
public record TaskMoveRequest(@NotNull Long listId, Long beforeId) {
}
