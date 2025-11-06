package com.interactivetodo.service;

import com.interactivetodo.model.Todo;
import com.interactivetodo.repository.TodoRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
@Transactional
public class TodoService {
    private final TodoRepository todoRepository;

    public TodoService(TodoRepository todoRepository) {
        this.todoRepository = todoRepository;
    }

    public Page<Todo> list(Integer page, Integer size, Boolean completed, String status) {
        Pageable pageable = PageRequest.of(page == null ? 0 : page, size == null ? 20 : size);
        if (status != null && !status.isBlank()) {
            return todoRepository.findByStatus(status, pageable);
        }
        if (completed != null) {
            return todoRepository.findByCompleted(completed, pageable);
        }
        return todoRepository.findAll(pageable);
    }

    public Todo create(Todo todo) {
        todo.setId(null);
        return todoRepository.save(todo);
    }

    public Optional<Todo> get(Long id) {
        return todoRepository.findById(id);
    }

    public Optional<Todo> update(Long id, Todo updated) {
        return todoRepository.findById(id).map(existing -> {
            existing.setTitle(updated.getTitle());
            existing.setDescription(updated.getDescription());
            existing.setCompleted(updated.isCompleted());
            if (updated.getStatus() != null && !updated.getStatus().isBlank()) {
                existing.setStatus(updated.getStatus());
            }
            if (updated.getDueDate() != null) {
                existing.setDueDate(updated.getDueDate());
            }
            return todoRepository.save(existing);
        });
    }

    public void delete(Long id) {
        todoRepository.deleteById(id);
    }
}


