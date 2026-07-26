-- Начальные данные для базы programmierung_db
-- Эти записи добавляют основные разделы базы знаний

INSERT INTO public.sections (
    name,
    slug,
    description,
    sort_order
)
VALUES
    (
        'HTML',
        'html',
        'HTML-теги, атрибуты и структура веб-страницы',
        10
    ),
    (
        'CSS',
        'css',
        'CSS-свойства, селекторы и оформление элементов',
        20
    ),
    (
        'JavaScript',
        'javascript',
        'JavaScript, функции, методы и работа с веб-страницей',
        30
    )
ON CONFLICT (name) DO NOTHING;