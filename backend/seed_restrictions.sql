INSERT INTO restriction_types (code, name)
VALUES
    ('jumps', 'Прыжки'),
    ('hangs', 'Висы'),
    ('spinal_loading', 'Осевая нагрузка на позвоночник'),
    ('deep_squats', 'Глубокие приседания'),
    ('floor_exercises', 'Упражнения на полу')
ON CONFLICT (code) DO UPDATE
SET name = EXCLUDED.name;