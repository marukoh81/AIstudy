package com.example.taskmanagement.task;

import jakarta.validation.constraints.NotNull;

/** リストの並べ替えでAPIが受け取る内容。 */
public record TaskSortRequest(@NotNull TaskSortKey key) {
}
