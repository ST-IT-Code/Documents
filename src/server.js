"use strict";

require("dotenv").config();

const express = require("express");
const path = require("path");
const pool = require("./db");

const app = express();
const PORT = process.env.PORT || 3000;

/*
 * Разрешает серверу принимать JSON от HTML-страницы.
 */
app.use(express.json());

/*
 * Раздаёт браузеру файлы из папки public:
 * index.html, styles.css, app.js.
 */
app.use(express.static(path.join(__dirname, "../public")));

/*
 * Создаёт slug из названия.
 *
 * Например:
 * "Java Script" -> "java-script"
 * "Тег Table"   -> "тег-table"
 */
function createSlug(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[^a-zа-я0-9]+/gi, "-")
    .replace(/^-+|-+$/g, "");
}

/*
 * Проверяет и преобразует ID.
 */
function parseId(value) {
  const id = Number(value);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return null;
  }

  return id;
}

/*
 * Ошибка нарушения уникальности PostgreSQL.
 */
function isUniqueViolation(error) {
  return error.code === "23505";
}

/*
 * Ошибка внешнего ключа PostgreSQL.
 */
function isForeignKeyViolation(error) {
  return error.code === "23503";
}

/*
 * ============================================================
 * ПРОВЕРКА ПОДКЛЮЧЕНИЯ
 * ============================================================
 */

app.get("/api/test", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        NOW() AS server_time,
        current_database() AS database_name
    `);

    res.json({
      success: true,
      message: "Подключение к PostgreSQL работает",
      database: result.rows[0].database_name,
      serverTime: result.rows[0].server_time,
    });
  } catch (error) {
    console.error("Ошибка проверки базы данных:", error);

    res.status(500).json({
      success: false,
      message: "Не удалось подключиться к PostgreSQL",
    });
  }
});

/*
 * ============================================================
 * РАЗДЕЛЫ
 * ============================================================
 */

/*
 * Получение всех разделов.
 */
app.get("/api/sections", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        id,
        name,
        slug,
        description,
        sort_order
      FROM sections
      ORDER BY
        sort_order ASC NULLS LAST,
        name ASC
    `);

    res.json(result.rows);
  } catch (error) {
    console.error("Ошибка получения разделов:", error);

    res.status(500).json({
      message: "Не удалось получить разделы",
    });
  }
});

/*
 * Получение одного раздела.
 */
app.get("/api/sections/:id", async (req, res) => {
  const sectionId = parseId(req.params.id);

  if (!sectionId) {
    return res.status(400).json({
      message: "Некорректный ID раздела",
    });
  }

  try {
    const result = await pool.query(
      `
        SELECT
          id,
          name,
          slug,
          description,
          sort_order
        FROM sections
        WHERE id = $1
      `,
      [sectionId],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Раздел не найден",
      });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error("Ошибка получения раздела:", error);

    res.status(500).json({
      message: "Не удалось получить раздел",
    });
  }
});

/*
 * Создание раздела.
 */
app.post("/api/sections", async (req, res) => {
  try {
    const {
      name,
      slug,
      description,
      sortOrder,
      sort_order: sortOrderSnakeCase,
    } = req.body;

    const cleanName = String(name || "").trim();

    if (!cleanName) {
      return res.status(400).json({
        message: "Название раздела обязательно",
      });
    }

    const cleanSlug =
      String(slug || "").trim() || createSlug(cleanName);

    const cleanDescription =
      String(description || "").trim() || null;

    const finalSortOrder =
      sortOrder ?? sortOrderSnakeCase ?? null;

    const result = await pool.query(
      `
        INSERT INTO sections (
          name,
          slug,
          description,
          sort_order
        )
        VALUES ($1, $2, $3, $4)
        RETURNING
          id,
          name,
          slug,
          description,
          sort_order
      `,
      [
        cleanName,
        cleanSlug || null,
        cleanDescription,
        finalSortOrder,
      ],
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error("Ошибка добавления раздела:", error);

    if (isUniqueViolation(error)) {
      return res.status(409).json({
        message:
          "Раздел с таким названием или адресом уже существует",
      });
    }

    res.status(500).json({
      message: "Не удалось добавить раздел",
    });
  }
});

/*
 * Редактирование раздела.
 */
app.put("/api/sections/:id", async (req, res) => {
  const sectionId = parseId(req.params.id);

  if (!sectionId) {
    return res.status(400).json({
      message: "Некорректный ID раздела",
    });
  }

  try {
    const {
      name,
      slug,
      description,
      sortOrder,
      sort_order: sortOrderSnakeCase,
    } = req.body;

    const cleanName = String(name || "").trim();

    if (!cleanName) {
      return res.status(400).json({
        message: "Название раздела обязательно",
      });
    }

    const cleanSlug =
      String(slug || "").trim() || createSlug(cleanName);

    const cleanDescription =
      String(description || "").trim() || null;

    const finalSortOrder =
      sortOrder ?? sortOrderSnakeCase ?? null;

    const result = await pool.query(
      `
        UPDATE sections
        SET
          name = $1,
          slug = $2,
          description = $3,
          sort_order = $4
        WHERE id = $5
        RETURNING
          id,
          name,
          slug,
          description,
          sort_order
      `,
      [
        cleanName,
        cleanSlug || null,
        cleanDescription,
        finalSortOrder,
        sectionId,
      ],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Раздел не найден",
      });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error("Ошибка редактирования раздела:", error);

    if (isUniqueViolation(error)) {
      return res.status(409).json({
        message:
          "Раздел с таким названием или адресом уже существует",
      });
    }

    res.status(500).json({
      message: "Не удалось отредактировать раздел",
    });
  }
});

/*
 * Удаление раздела.
 */
app.delete("/api/sections/:id", async (req, res) => {
  const sectionId = parseId(req.params.id);

  if (!sectionId) {
    return res.status(400).json({
      message: "Некорректный ID раздела",
    });
  }

  try {
    const result = await pool.query(
      `
        DELETE FROM sections
        WHERE id = $1
        RETURNING
          id,
          name
      `,
      [sectionId],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Раздел не найден",
      });
    }

    res.json({
      success: true,
      message: "Раздел удалён",
      section: result.rows[0],
    });
  } catch (error) {
    console.error("Ошибка удаления раздела:", error);

    if (isForeignKeyViolation(error)) {
      return res.status(409).json({
        message:
          "Нельзя удалить раздел, пока в нём находятся темы",
      });
    }

    res.status(500).json({
      message: "Не удалось удалить раздел",
    });
  }
});

/*
 * ============================================================
 * ТЕМЫ
 * ============================================================
 */

/*
 * Получение тем выбранного раздела.
 */
app.get(
  "/api/sections/:sectionId/topics",
  async (req, res) => {
    const sectionId = parseId(req.params.sectionId);

    if (!sectionId) {
      return res.status(400).json({
        message: "Некорректный ID раздела",
      });
    }

    try {
      const sectionResult = await pool.query(
        `
          SELECT id
          FROM sections
          WHERE id = $1
        `,
        [sectionId],
      );

      if (sectionResult.rows.length === 0) {
        return res.status(404).json({
          message: "Раздел не найден",
        });
      }

      const result = await pool.query(
        `
          SELECT
            id,
            section_id,
            title AS name,
            slug,
            topic_type,
            summary AS description,
            sort_order
          FROM topics
          WHERE section_id = $1
          ORDER BY
            sort_order ASC NULLS LAST,
            title ASC
        `,
        [sectionId],
      );

      res.json(result.rows);
    } catch (error) {
      console.error("Ошибка получения тем:", error);

      res.status(500).json({
        message: "Не удалось получить темы",
        error: error.message,
      });
    }
  },
);

/*
 * Получение одной темы.
 */
app.get("/api/topics/:id", async (req, res) => {
  const topicId = parseId(req.params.id);

  if (!topicId) {
    return res.status(400).json({
      message: "Некорректный ID темы",
    });
  }

  try {
    const result = await pool.query(
      `
        SELECT
          id,
          section_id,
          title AS name,
          slug,
          topic_type,
          summary AS description,
          sort_order
        FROM topics
        WHERE id = $1
      `,
      [topicId],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Тема не найдена",
      });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error("Ошибка получения темы:", error);

    res.status(500).json({
      message: "Не удалось получить тему",
      error: error.message,
    });
  }
});

/*
 * Создание темы.
 */
app.post("/api/topics", async (req, res) => {
  try {
    const {
      section_id: sectionIdSnakeCase,
      sectionId,
      name,
      title,
      slug,
      topic_type: topicTypeSnakeCase,
      topicType,
      description,
      summary,
      sortOrder,
      sort_order: sortOrderSnakeCase,
    } = req.body;

    const finalSectionId = parseId(
      sectionIdSnakeCase ?? sectionId,
    );

    if (!finalSectionId) {
      return res.status(400).json({
        message: "Необходимо выбрать раздел",
      });
    }

    const cleanTitle = String(
      title ?? name ?? "",
    ).trim();

    if (!cleanTitle) {
      return res.status(400).json({
        message: "Название темы обязательно",
      });
    }

    const sectionResult = await pool.query(
      `
        SELECT id
        FROM sections
        WHERE id = $1
      `,
      [finalSectionId],
    );

    if (sectionResult.rows.length === 0) {
      return res.status(404).json({
        message: "Выбранный раздел не найден",
      });
    }

    const cleanSlug =
      String(slug || "").trim() || createSlug(cleanTitle);

    const cleanTopicType =
      String(
        topicTypeSnakeCase ?? topicType ?? "other",
      ).trim() || "other";

    const cleanSummary =
      String(summary ?? description ?? "").trim() || null;

    const finalSortOrder =
      sortOrder ?? sortOrderSnakeCase ?? 0;

    const result = await pool.query(
      `
        INSERT INTO topics (
          section_id,
          title,
          slug,
          topic_type,
          summary,
          sort_order
        )
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING
          id,
          section_id,
          title AS name,
          slug,
          topic_type,
          summary AS description,
          sort_order
      `,
      [
        finalSectionId,
        cleanTitle,
        cleanSlug || null,
        cleanTopicType,
        cleanSummary,
        finalSortOrder,
      ],
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error("Ошибка добавления темы:", error);

    if (isUniqueViolation(error)) {
      return res.status(409).json({
        message:
          "Тема с таким названием или адресом уже существует",
      });
    }

    if (isForeignKeyViolation(error)) {
      return res.status(400).json({
        message: "Указанный раздел не существует",
      });
    }

    res.status(500).json({
      message: "Не удалось добавить тему",
      error: error.message,
    });
  }
});

/*
 * Редактирование темы.
 */
app.put("/api/topics/:id", async (req, res) => {
  const topicId = parseId(req.params.id);

  if (!topicId) {
    return res.status(400).json({
      message: "Некорректный ID темы",
    });
  }

  try {
    const {
      section_id: sectionIdSnakeCase,
      sectionId,
      name,
      title,
      slug,
      topic_type: topicTypeSnakeCase,
      topicType,
      description,
      summary,
      sortOrder,
      sort_order: sortOrderSnakeCase,
    } = req.body;

    const finalSectionId = parseId(
      sectionIdSnakeCase ?? sectionId,
    );

    if (!finalSectionId) {
      return res.status(400).json({
        message: "Необходимо выбрать раздел",
      });
    }

    const cleanTitle = String(
      title ?? name ?? "",
    ).trim();

    if (!cleanTitle) {
      return res.status(400).json({
        message: "Название темы обязательно",
      });
    }

    const cleanSlug =
      String(slug || "").trim() || createSlug(cleanTitle);

    const cleanTopicType =
      String(
        topicTypeSnakeCase ?? topicType ?? "other",
      ).trim() || "other";

    const cleanSummary =
      String(summary ?? description ?? "").trim() || null;

    const finalSortOrder =
      sortOrder ?? sortOrderSnakeCase ?? 0;

    const result = await pool.query(
      `
        UPDATE topics
        SET
          section_id = $1,
          title = $2,
          slug = $3,
          topic_type = $4,
          summary = $5,
          sort_order = $6
        WHERE id = $7
        RETURNING
          id,
          section_id,
          title AS name,
          slug,
          topic_type,
          summary AS description,
          sort_order
      `,
      [
        finalSectionId,
        cleanTitle,
        cleanSlug || null,
        cleanTopicType,
        cleanSummary,
        finalSortOrder,
        topicId,
      ],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Тема не найдена",
      });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error("Ошибка редактирования темы:", error);

    if (isUniqueViolation(error)) {
      return res.status(409).json({
        message:
          "Тема с таким названием или адресом уже существует",
      });
    }

    if (isForeignKeyViolation(error)) {
      return res.status(400).json({
        message: "Выбранный раздел не существует",
      });
    }

    res.status(500).json({
      message: "Не удалось отредактировать тему",
      error: error.message,
    });
  }
});

/*
 * Удаление темы.
 */
app.delete("/api/topics/:id", async (req, res) => {
  const topicId = parseId(req.params.id);

  if (!topicId) {
    return res.status(400).json({
      message: "Некорректный ID темы",
    });
  }

  try {
    const result = await pool.query(
      `
        DELETE FROM topics
        WHERE id = $1
        RETURNING
          id,
          section_id,
          title AS name
      `,
      [topicId],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Тема не найдена",
      });
    }

    res.json({
      success: true,
      message: "Тема удалена",
      topic: result.rows[0],
    });
  } catch (error) {
    console.error("Ошибка удаления темы:", error);

    if (isForeignKeyViolation(error)) {
      return res.status(409).json({
        message:
          "Нельзя удалить тему, пока в ней находятся материалы",
      });
    }

    res.status(500).json({
      message: "Не удалось удалить тему",
      error: error.message,
    });
  }
});

/*
 * ============================================================
 * БЛОКИ СОДЕРЖИМОГО
 * ============================================================
 */

/*
 * Получение всех блоков выбранной темы.
 */
app.get(
  "/api/topics/:topicId/content",
  async (req, res) => {
    const topicId = parseId(req.params.topicId);

    if (!topicId) {
      return res.status(400).json({
        message: "Некорректный ID темы",
      });
    }

    try {
      const topicResult = await pool.query(
        `
          SELECT id
          FROM topics
          WHERE id = $1
        `,
        [topicId],
      );

      if (topicResult.rows.length === 0) {
        return res.status(404).json({
          message: "Тема не найдена",
        });
      }

      const result = await pool.query(
        `
          SELECT
            id,
            topic_id,
            block_type AS type,
            title,
            content AS body,
            code_language,
            sort_order
          FROM content_blocks
          WHERE topic_id = $1
          ORDER BY
            sort_order ASC,
            id ASC
        `,
        [topicId],
      );

      res.json(result.rows);
    } catch (error) {
      console.error(
        "Ошибка получения блоков содержимого:",
        error,
      );

      res.status(500).json({
        message: "Не удалось получить материалы",
        error: error.message,
      });
    }
  },
);

/*
 * Создание блока содержимого.
 */
app.post("/api/content", async (req, res) => {
  try {
    const {
      topic_id: topicIdSnakeCase,
      topicId,
      type,
      block_type: blockTypeSnakeCase,
      title,
      body,
      content,
      code_language: codeLanguageSnakeCase,
      codeLanguage,
      sort_order: sortOrderSnakeCase,
      sortOrder,
    } = req.body;

    const finalTopicId = parseId(
      topicIdSnakeCase ?? topicId,
    );

    if (!finalTopicId) {
      return res.status(400).json({
        message: "Необходимо выбрать тему",
      });
    }

    const cleanBlockType = String(
      blockTypeSnakeCase ?? type ?? "text",
    ).trim();

    const allowedTypes = [
      "text",
      "code",
      "example",
      "note",
      "warning",
    ];

    if (!allowedTypes.includes(cleanBlockType)) {
      return res.status(400).json({
        message: "Недопустимый тип блока",
      });
    }

    const cleanTitle =
      String(title || "").trim() || null;

    const cleanContent = String(
      content ?? body ?? "",
    );

    if (!cleanContent.trim()) {
      return res.status(400).json({
        message: "Содержимое блока обязательно",
      });
    }

    const cleanCodeLanguage =
      String(
        codeLanguageSnakeCase ?? codeLanguage ?? "",
      ).trim() || null;

    const finalSortOrder =
      sortOrder ?? sortOrderSnakeCase ?? 0;

    const topicResult = await pool.query(
      `
        SELECT id
        FROM topics
        WHERE id = $1
      `,
      [finalTopicId],
    );

    if (topicResult.rows.length === 0) {
      return res.status(404).json({
        message: "Выбранная тема не найдена",
      });
    }

    const result = await pool.query(
      `
        INSERT INTO content_blocks (
          topic_id,
          block_type,
          title,
          content,
          code_language,
          sort_order
        )
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING
          id,
          topic_id,
          block_type AS type,
          title,
          content AS body,
          code_language,
          sort_order
      `,
      [
        finalTopicId,
        cleanBlockType,
        cleanTitle,
        cleanContent,
        cleanCodeLanguage,
        finalSortOrder,
      ],
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error(
      "Ошибка создания блока содержимого:",
      error,
    );

    if (isForeignKeyViolation(error)) {
      return res.status(400).json({
        message: "Указанная тема не существует",
      });
    }

    res.status(500).json({
      message: "Не удалось сохранить материал",
      error: error.message,
    });
  }
});

/*
 * Редактирование блока содержимого.
 */
app.put("/api/content/:id", async (req, res) => {
  const contentId = parseId(req.params.id);

  if (!contentId) {
    return res.status(400).json({
      message: "Некорректный ID материала",
    });
  }

  try {
    const {
      topic_id: topicIdSnakeCase,
      topicId,
      type,
      block_type: blockTypeSnakeCase,
      title,
      body,
      content,
      code_language: codeLanguageSnakeCase,
      codeLanguage,
      sort_order: sortOrderSnakeCase,
      sortOrder,
    } = req.body;

    const finalTopicId = parseId(
      topicIdSnakeCase ?? topicId,
    );

    if (!finalTopicId) {
      return res.status(400).json({
        message: "Необходимо выбрать тему",
      });
    }

    const cleanBlockType = String(
      blockTypeSnakeCase ?? type ?? "text",
    ).trim();

    const allowedTypes = [
      "text",
      "code",
      "example",
      "note",
      "warning",
    ];

    if (!allowedTypes.includes(cleanBlockType)) {
      return res.status(400).json({
        message: "Недопустимый тип блока",
      });
    }

    const cleanTitle =
      String(title || "").trim() || null;

    const cleanContent = String(
      content ?? body ?? "",
    );

    if (!cleanContent.trim()) {
      return res.status(400).json({
        message: "Содержимое блока обязательно",
      });
    }

    const cleanCodeLanguage =
      String(
        codeLanguageSnakeCase ?? codeLanguage ?? "",
      ).trim() || null;

    const finalSortOrder =
      sortOrder ?? sortOrderSnakeCase ?? 0;

    const result = await pool.query(
      `
        UPDATE content_blocks
        SET
          topic_id = $1,
          block_type = $2,
          title = $3,
          content = $4,
          code_language = $5,
          sort_order = $6
        WHERE id = $7
        RETURNING
          id,
          topic_id,
          block_type AS type,
          title,
          content AS body,
          code_language,
          sort_order
      `,
      [
        finalTopicId,
        cleanBlockType,
        cleanTitle,
        cleanContent,
        cleanCodeLanguage,
        finalSortOrder,
        contentId,
      ],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Материал не найден",
      });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error(
      "Ошибка редактирования блока содержимого:",
      error,
    );

    if (isForeignKeyViolation(error)) {
      return res.status(400).json({
        message: "Указанная тема не существует",
      });
    }

    res.status(500).json({
      message: "Не удалось сохранить материал",
      error: error.message,
    });
  }
});

/*
 * Удаление блока содержимого.
 */
app.delete("/api/content/:id", async (req, res) => {
  const contentId = parseId(req.params.id);

  if (!contentId) {
    return res.status(400).json({
      message: "Некорректный ID материала",
    });
  }

  try {
    const result = await pool.query(
      `
        DELETE FROM content_blocks
        WHERE id = $1
        RETURNING
          id,
          topic_id,
          title
      `,
      [contentId],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Материал не найден",
      });
    }

    res.json({
      success: true,
      message: "Материал удалён",
      contentBlock: result.rows[0],
    });
  } catch (error) {
    console.error(
      "Ошибка удаления блока содержимого:",
      error,
    );

    res.status(500).json({
      message: "Не удалось удалить материал",
      error: error.message,
    });
  }
});

/*
 * ============================================================
 * НЕИЗВЕСТНЫЕ API-АДРЕСА
 * ============================================================
 */

app.use("/api", (req, res) => {
  res.status(404).json({
    message: "API-адрес не найден",
  });
});

/*
 * ============================================================
 * ЗАПУСК СЕРВЕРА
 * ============================================================
 */

app.listen(PORT, () => {
  console.log(`Сайт запущен: http://localhost:${PORT}`);
});