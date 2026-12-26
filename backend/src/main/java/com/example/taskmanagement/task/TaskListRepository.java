package com.example.taskmanagement.task;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface TaskListRepository extends JpaRepository<TaskList, Long> {

	List<TaskList> findAllByOrderByPositionAscIdAsc();

}
