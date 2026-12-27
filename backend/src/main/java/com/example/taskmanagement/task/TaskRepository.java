package com.example.taskmanagement.task;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TaskRepository extends JpaRepository<Task, Long> {

	/**
	 * 条件をすべて満たすタスクを、リストの順、リスト内の順に返す。
	 * keywordは空文字、priorityとlistIdはnullのとき、その条件では絞り込まない。
	 * LIKEではなくlocateを使い、%や_も普通の文字として探す。
	 */
	@Query("""
			select t from Task t join t.list l
			where locate(lower(:keyword), lower(t.title)) > 0
			  and (:priority is null or t.priority = :priority)
			  and (:listId is null or l.id = :listId)
			order by l.position, l.id, t.position, t.id
			""")
	List<Task> search(@Param("keyword") String keyword, @Param("priority") String priority,
			@Param("listId") Long listId);

	List<Task> findByListIdOrderByPositionAscIdAsc(Long listId);

	/** リストの中で最も後ろの順番を返す。タスクがなければ0。 */
	@Query("select coalesce(max(t.position), 0) from Task t where t.list.id = :listId")
	int findMaxPosition(@Param("listId") Long listId);

}
