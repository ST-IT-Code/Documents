-- Структура базы данных programmierung_db
-- Проект: база знаний по программированию


-- =========================
-- Таблица sections
-- Разделы: HTML, CSS, JavaScript
-- =========================

CREATE TABLE IF NOT EXISTS public.sections (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR NOT NULL UNIQUE,
    slug VARCHAR,
    description TEXT,
    sort_order INTEGER
);


-- =========================
-- Таблица topics
-- Темы внутри разделов:
-- например <a>, <table>, display, visibility
-- =========================

CREATE TABLE IF NOT EXISTS public.topics (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    section_id BIGINT NOT NULL
        REFERENCES public.sections(id)
        ON DELETE CASCADE,

    title VARCHAR NOT NULL,
    slug VARCHAR,
    topic_type VARCHAR DEFAULT 'other',
    summary TEXT,
    sort_order INTEGER DEFAULT 0
);


-- Индекс для быстрого поиска тем по разделу
CREATE INDEX IF NOT EXISTS idx_topics_section_id
    ON public.topics(section_id);


-- =========================
-- Таблица content_blocks
-- Информационные блоки внутри темы:
-- описание, синтаксис, пример кода, примечание
-- =========================

CREATE TABLE IF NOT EXISTS public.content_blocks (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    topic_id BIGINT NOT NULL
        REFERENCES public.topics(id)
        ON DELETE CASCADE,

    block_type VARCHAR NOT NULL DEFAULT 'text',
    title VARCHAR,
    content TEXT,
    code_language VARCHAR,
    sort_order INTEGER NOT NULL DEFAULT 0
);


-- Индекс для быстрого поиска блоков по теме
CREATE INDEX IF NOT EXISTS idx_content_blocks_topic_id
    ON public.content_blocks(topic_id);


-- =========================
-- Таблица app_users
-- Пользователи для входа через HTML-страницу
-- =========================

CREATE TABLE IF NOT EXISTS public.app_users (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    username VARCHAR NOT NULL UNIQUE,
    password_hash TEXT NOT NULL
);