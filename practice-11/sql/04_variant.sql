-- Хамидов Дамир Маъруфович, ЭФБО-17-25, вариант 8.
-- LEFT JOIN сохраняет категории без задач; NULLIF исключает деление на ноль.
SELECT c.id, c.name,
       COALESCE(ROUND(100.0 * COUNT(t.id) FILTER (WHERE t.completed)
                      / NULLIF(COUNT(t.id), 0), 1), 0.0) AS completed_percent
FROM public.categories AS c
LEFT JOIN public.tasks AS t ON t.category_id = c.id
GROUP BY c.id, c.name
ORDER BY c.id;
