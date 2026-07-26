"use strict";

/*
 * ============================================================
 * СОСТОЯНИЕ ПРИЛОЖЕНИЯ
 * ============================================================
 */

const state = {
  sections: [],

  /*
   * Темы хранятся отдельно для каждого раздела.
   *
   * Пример:
   * {
   *   "1": [{...}, {...}],
   *   "2": [{...}]
   * }
   */
  topicsBySection: {},

  /*
   * ID раскрытых разделов.
   */
  expandedSections: new Set(),

  /*
   * ID разделов, темы которых сейчас загружаются.
   */
  loadingTopicSections: new Set(),

  /*
   * Ошибки загрузки тем по разделам.
   */
  topicErrorsBySection: {},

  contentBlocks: [],

  selectedSection: null,
  selectedTopic: null,

  editingSection: null,
  editingTopic: null,
  editingContentBlock: null,

  projectExpanded: true,
};

/*
 * ============================================================
 * ЭЛЕМЕНТЫ HTML
 * ============================================================
 */

const elements = {
  body: document.body,

  /*
   * Строка состояния.
   */
  databaseStatus: document.querySelector("#database-status"),
  applicationStatus: document.querySelector(
    "#application-status",
  ),

  /*
   * Дерево разделов и тем.
   */
  sidebar: document.querySelector("#sidebar"),
  sectionsTree: document.querySelector("#sections-tree"),
  projectToggle: document.querySelector("#project-toggle"),

  /*
   * Кнопки создания раздела.
   */
  addSectionButton: document.querySelector(
    "#add-section-button",
  ),

  sidebarAddSectionButton: document.querySelector(
    "#sidebar-add-section-button",
  ),

  emptyAddSectionButton: document.querySelector(
    "#empty-add-section-button",
  ),

  /*
   * Кнопки создания темы.
   */
  addTopicButton: document.querySelector(
    "#add-topic-button",
  ),

  sidebarAddTopicButton: document.querySelector(
    "#sidebar-add-topic-button",
  ),

  /*
   * Кнопки изменения и удаления.
   */
  editTopicButton: document.querySelector(
    "#edit-topic-button",
  ),

  editItemButton: document.querySelector(
    "#edit-item-button",
  ),

  editContentButton: document.querySelector(
    "#edit-content-button",
  ),

  deleteItemButton: document.querySelector(
    "#delete-item-button",
  ),

  sidebarDeleteButton: document.querySelector(
    "#sidebar-delete-button",
  ),

  /*
   * Кнопка добавления материала.
   */
  addContentButton: document.querySelector(
    "#add-content-button",
  ),

  /*
   * Поиск и обновление.
   */
  searchInput: document.querySelector("#search-input"),
  searchButton: document.querySelector("#search-button"),
  showAllButton: document.querySelector("#show-all-button"),
  refreshButton: document.querySelector("#refresh-button"),

  /*
   * Информация в верхней панели.
   */
  currentSectionName: document.querySelector(
    "#current-section-name",
  ),

  currentTopicName: document.querySelector(
    "#current-topic-name",
  ),

  /*
   * Навигационная цепочка.
   */
  breadcrumbHome: document.querySelector(
    "#breadcrumb-home",
  ),

  breadcrumbSection: document.querySelector(
    "#breadcrumb-section",
  ),

  breadcrumbTopic: document.querySelector(
    "#breadcrumb-topic",
  ),

  /*
   * Заголовок центральной области.
   */
  currentSectionLabel: document.querySelector(
    "#current-section-label",
  ),

  currentTopicTitle: document.querySelector(
    "#current-topic-title",
  ),

  currentTopicDescription: document.querySelector(
    "#current-topic-description",
  ),

  /*
   * Центральная область.
   */
  emptyState: document.querySelector("#empty-state"),
  contentBlocks: document.querySelector("#content-blocks"),

  /*
   * Настройки интерфейса.
   */
  themeButton: document.querySelector("#theme-button"),
  settingsButton: document.querySelector(
    "#settings-button",
  ),

  /*
   * Диалог раздела.
   */
  sectionDialog: document.querySelector(
    "#section-dialog",
  ),

  sectionForm: document.querySelector("#section-form"),

  sectionDialogTitle: document.querySelector(
    "#section-dialog-title",
  ),

  sectionId: document.querySelector("#section-id"),
  sectionName: document.querySelector("#section-name"),
  sectionSlug: document.querySelector("#section-slug"),

  sectionDescription: document.querySelector(
    "#section-description",
  ),

  sectionSortOrder: document.querySelector(
    "#section-sort-order",
  ),

  /*
   * Диалог темы.
   */
  topicDialog: document.querySelector("#topic-dialog"),
  topicForm: document.querySelector("#topic-form"),

  topicDialogTitle: document.querySelector(
    "#topic-dialog-title",
  ),

  topicId: document.querySelector("#topic-id"),

  topicSectionId: document.querySelector(
    "#topic-section-id",
  ),

  topicName: document.querySelector("#topic-name"),
  topicSlug: document.querySelector("#topic-slug"),

  topicDescription: document.querySelector(
    "#topic-description",
  ),

  topicSortOrder: document.querySelector(
    "#topic-sort-order",
  ),

  /*
   * Диалог материала.
   */
  contentDialog: document.querySelector(
    "#content-dialog",
  ),

  contentForm: document.querySelector("#content-form"),

  contentDialogTitle: document.querySelector(
    "#content-dialog-title",
  ),

  contentId: document.querySelector("#content-id"),
  contentType: document.querySelector("#content-type"),
  contentTitle: document.querySelector("#content-title"),

  /*
   * Поле textarea с содержимым материала.
   */
  contentBodyInput: document.querySelector(
    "#content-body-input",
  ),

  contentSortOrder: document.querySelector(
    "#content-sort-order",
  ),
};

/*
 * ============================================================
 * API
 * ============================================================
 */

async function apiRequest(url, options = {}) {
  const requestOptions = {
    method: options.method || "GET",

    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  };

  if (options.body !== undefined) {
    requestOptions.body = JSON.stringify(options.body);
  }

  const response = await fetch(url, requestOptions);

  const responseContentType =
    response.headers.get("content-type") || "";

  let data = null;

  if (responseContentType.includes("application/json")) {
    data = await response.json();
  }

  if (!response.ok) {
    const message =
      data?.message ||
      data?.error ||
      `Ошибка сервера: ${response.status}`;

    throw new Error(message);
  }

  return data;
}

/*
 * ============================================================
 * СТРОКА СОСТОЯНИЯ
 * ============================================================
 */

function setApplicationStatus(text, status = "normal") {
  if (!elements.applicationStatus) {
    return;
  }

  elements.applicationStatus.textContent = text;

  elements.applicationStatus.classList.remove(
    "status-success",
    "status-error",
  );

  if (status === "success") {
    elements.applicationStatus.classList.add(
      "status-success",
    );
  }

  if (status === "error") {
    elements.applicationStatus.classList.add(
      "status-error",
    );
  }
}

function setDatabaseStatus(status, text) {
  if (!elements.databaseStatus) {
    return;
  }

  elements.databaseStatus.classList.remove(
    "connected",
    "error",
    "status-success",
    "status-error",
  );

  if (status === "connected") {
    elements.databaseStatus.classList.add(
      "status-success",
    );
  }

  if (status === "error") {
    elements.databaseStatus.classList.add(
      "status-error",
    );
  }

  elements.databaseStatus.textContent = text;
}

async function checkDatabaseConnection() {
  setDatabaseStatus(
    "loading",
    "База данных: проверка подключения...",
  );

  try {
    const data = await apiRequest("/api/test");

    setDatabaseStatus(
      "connected",
      `База данных: подключено к ${data.database}`,
    );
  } catch (error) {
    setDatabaseStatus(
      "error",
      `Ошибка подключения: ${error.message}`,
    );

    console.error(
      "Ошибка проверки базы данных:",
      error,
    );
  }
}

/*
 * ============================================================
 * ЗАГРУЗКА РАЗДЕЛОВ
 * ============================================================
 */

async function loadSections() {
  renderSectionsLoading();

  try {
    const sections = await apiRequest("/api/sections");

    state.sections = Array.isArray(sections)
      ? sections
      : [];

    synchronizeSelectedSection();
    fillTopicSectionSelect();
    renderSections();
    updatePageHeader();
    updateActionButtons();

    setApplicationStatus(
      `Загружено разделов: ${state.sections.length}`,
      "success",
    );
  } catch (error) {
    renderTreeError(error.message);

    setApplicationStatus(
      "Не удалось загрузить разделы",
      "error",
    );

    console.error(
      "Ошибка загрузки разделов:",
      error,
    );
  }
}

function synchronizeSelectedSection() {
  if (!state.selectedSection) {
    return;
  }

  const updatedSection = state.sections.find(
    (section) =>
      String(section.id) ===
      String(state.selectedSection.id),
  );

  if (updatedSection) {
    state.selectedSection = updatedSection;
    return;
  }

  clearSelectedSection();
}

function renderSectionsLoading() {
  if (!elements.sectionsTree) {
    return;
  }

  const message = document.createElement("p");

  message.className = "sidebar-placeholder";
  message.textContent = "Загрузка разделов...";

  elements.sectionsTree.replaceChildren(message);
}

/*
 * ============================================================
 * ОТРИСОВКА ДЕРЕВА
 * ============================================================
 */

function renderSections() {
  if (!elements.sectionsTree) {
    return;
  }

  elements.sectionsTree.replaceChildren();

  if (!state.projectExpanded) {
    elements.sectionsTree.hidden = true;
    return;
  }

  elements.sectionsTree.hidden = false;

  const searchValue = elements.searchInput?.value || "";

  const visibleSections = getVisibleSections(searchValue);

  if (visibleSections.length === 0) {
    const message = document.createElement("p");

    message.className = "sidebar-placeholder";

    message.textContent =
      state.sections.length === 0
        ? "В базе данных пока нет разделов."
        : "Разделы и темы не найдены.";

    elements.sectionsTree.append(message);
    return;
  }

  for (const section of visibleSections) {
    const sectionElement =
      createSectionTree(section);

    elements.sectionsTree.append(sectionElement);
  }
}

function getVisibleSections(searchValue) {
  const query = normalizeSearchText(searchValue);

  if (!query) {
    return state.sections;
  }

  return state.sections.filter((section) => {
    if (itemMatchesSearch(section, query)) {
      return true;
    }

    const sectionTopics =
      state.topicsBySection[String(section.id)] || [];

    return sectionTopics.some((topic) =>
      itemMatchesSearch(topic, query),
    );
  });
}

function createSectionTree(section) {
  const sectionId = String(section.id);

  const wrapper = document.createElement("div");
  wrapper.className = "tree-section";
  wrapper.dataset.sectionId = sectionId;

  const isExpanded =
    state.expandedSections.has(sectionId);

  if (!isExpanded) {
    wrapper.classList.add("collapsed");
  }

  const sectionButton =
    document.createElement("button");

  sectionButton.type = "button";
  sectionButton.className = "tree-section-row";

  sectionButton.setAttribute(
    "aria-expanded",
    String(isExpanded),
  );

  sectionButton.setAttribute(
    "aria-label",
    `${isExpanded ? "Свернуть" : "Развернуть"} раздел ${
      section.name
    }`,
  );

  const selectedSectionWithoutTopic =
    String(state.selectedSection?.id) === sectionId &&
    !state.selectedTopic;

  if (selectedSectionWithoutTopic) {
    sectionButton.classList.add("selected");
  }

  const chevron = document.createElement("span");
  chevron.className = "tree-chevron";
  chevron.setAttribute("aria-hidden", "true");
  chevron.textContent = "⌄";

  const folderIcon = document.createElement("span");
  folderIcon.className = "tree-folder-icon";
  folderIcon.setAttribute("aria-hidden", "true");
  folderIcon.textContent = isExpanded ? "▾" : "▸";

  const sectionName = document.createElement("span");
  sectionName.className = "tree-section-name";
  sectionName.textContent = section.name;

  sectionButton.append(
    chevron,
    folderIcon,
    sectionName,
  );

  const topicsContainer =
    document.createElement("div");

  topicsContainer.className = "tree-topics";

  if (!isExpanded) {
    topicsContainer.hidden = true;
  }

  sectionButton.addEventListener(
    "click",
    async () => {
      await toggleSection(section);
    },
  );

  sectionButton.addEventListener(
    "dblclick",
    (event) => {
      event.preventDefault();
      openSectionDialog(section);
    },
  );

  sectionButton.addEventListener(
    "contextmenu",
    (event) => {
      event.preventDefault();
      showSectionActions(section);
    },
  );

  renderSectionTopics(section, topicsContainer);

  wrapper.append(sectionButton, topicsContainer);

  return wrapper;
}

function renderSectionTopics(section, container) {
  const sectionId = String(section.id);

  if (!state.expandedSections.has(sectionId)) {
    return;
  }

  if (state.loadingTopicSections.has(sectionId)) {
    const loading = document.createElement("p");

    loading.className = "tree-topic-empty";
    loading.textContent = "Загрузка тем...";

    container.append(loading);
    return;
  }

  const error = state.topicErrorsBySection[sectionId];

  if (error) {
    const errorElement = document.createElement("p");

    errorElement.className =
      "tree-topic-empty tree-topic-error";

    errorElement.textContent = error;

    container.append(errorElement);
    return;
  }

  const topics = state.topicsBySection[sectionId];

  if (!Array.isArray(topics)) {
    const loading = document.createElement("p");

    loading.className = "tree-topic-empty";
    loading.textContent = "Темы не загружены";

    container.append(loading);
    return;
  }

  const searchValue = elements.searchInput?.value || "";

  const filteredTopics = filterItems(
    topics,
    searchValue,
  );

  if (filteredTopics.length === 0) {
    const empty = document.createElement("p");

    empty.className = "tree-topic-empty";

    empty.textContent =
      topics.length === 0
        ? "Тем пока нет"
        : "Темы не найдены";

    container.append(empty);
    return;
  }

  for (const topic of filteredTopics) {
    const topicButton = createTopicTreeItem(
      topic,
      section,
    );

    container.append(topicButton);
  }
}

function createTopicTreeItem(topic, section) {
  const button = document.createElement("button");

  button.type = "button";
  button.className = "tree-topic-row";

  button.dataset.topicId = String(topic.id);

  if (
    String(state.selectedTopic?.id) ===
    String(topic.id)
  ) {
    button.classList.add("selected");
  }

  const fileIcon = document.createElement("span");

  fileIcon.className = "tree-file-icon";
  fileIcon.setAttribute("aria-hidden", "true");
  fileIcon.textContent = getTopicFileIcon(topic);

  const topicName = document.createElement("span");

  topicName.className = "tree-topic-name";
  topicName.textContent = topic.name;

  button.append(fileIcon, topicName);

  button.addEventListener("click", async () => {
    state.selectedSection = section;

    await selectTopic(topic);
  });

  button.addEventListener(
    "dblclick",
    (event) => {
      event.preventDefault();

      state.selectedSection = section;
      openTopicDialog(topic);
    },
  );

  button.addEventListener(
    "contextmenu",
    (event) => {
      event.preventDefault();

      state.selectedSection = section;
      showTopicActions(topic);
    },
  );

  return button;
}

/*
 * ============================================================
 * РАСКРЫТИЕ РАЗДЕЛА
 * ============================================================
 */

async function toggleSection(section) {
  const sectionId = String(section.id);

  state.selectedSection = section;
  state.selectedTopic = null;
  state.contentBlocks = [];

  if (state.expandedSections.has(sectionId)) {
    state.expandedSections.delete(sectionId);

    renderSections();
    renderEmptyTopicState();
    updatePageHeader();
    updateActionButtons();

    setApplicationStatus(
      `Раздел «${section.name}» свёрнут`,
    );

    return;
  }

  state.expandedSections.add(sectionId);

  renderSections();
  renderEmptyTopicState();
  updatePageHeader();
  updateActionButtons();

  if (!state.topicsBySection[sectionId]) {
    await loadTopicsForTree(section.id);
  } else {
    renderSections();
  }

  setApplicationStatus(
    `Раздел «${section.name}» раскрыт`,
  );
}

async function loadTopicsForTree(
  sectionId,
  forceReload = false,
) {
  const sectionKey = String(sectionId);

  if (
    state.loadingTopicSections.has(sectionKey)
  ) {
    return;
  }

  if (
    !forceReload &&
    Array.isArray(
      state.topicsBySection[sectionKey],
    )
  ) {
    return;
  }

  state.loadingTopicSections.add(sectionKey);
  delete state.topicErrorsBySection[sectionKey];

  renderSections();

  try {
    const topics = await apiRequest(
      `/api/sections/${sectionId}/topics`,
    );

    state.topicsBySection[sectionKey] =
      Array.isArray(topics) ? topics : [];

    synchronizeSelectedTopic(sectionKey);
  } catch (error) {
    state.topicsBySection[sectionKey] = [];

    state.topicErrorsBySection[sectionKey] =
      `Ошибка: ${error.message}`;

    console.error(
      `Ошибка загрузки тем раздела ${sectionId}:`,
      error,
    );

    setApplicationStatus(
      "Не удалось загрузить темы",
      "error",
    );
  } finally {
    state.loadingTopicSections.delete(sectionKey);
    renderSections();
  }
}

function synchronizeSelectedTopic(sectionKey) {
  if (!state.selectedTopic) {
    return;
  }

  const topics =
    state.topicsBySection[sectionKey] || [];

  const updatedTopic = topics.find(
    (topic) =>
      String(topic.id) ===
      String(state.selectedTopic.id),
  );

  if (updatedTopic) {
    state.selectedTopic = updatedTopic;
    return;
  }

  if (
    String(state.selectedSection?.id) ===
    sectionKey
  ) {
    state.selectedTopic = null;
    state.contentBlocks = [];
  }
}

/*
 * ============================================================
 * ВЫБОР ТЕМЫ
 * ============================================================
 */

async function selectTopic(topic) {
  state.selectedTopic = topic;
  state.contentBlocks = [];

  renderSections();
  updatePageHeader();
  updateActionButtons();
  renderContentLoading();

  setApplicationStatus(
    `Открыта тема: ${topic.name}`,
  );

  await loadContentBlocks(topic.id);
}

/*
 * ============================================================
 * МАТЕРИАЛЫ ТЕМЫ
 * ============================================================
 */

async function loadContentBlocks(topicId) {
  try {
    const blocks = await apiRequest(
      `/api/topics/${topicId}/content`,
    );

    state.contentBlocks = Array.isArray(blocks)
      ? blocks
      : [];

    renderContentBlocks();

    setApplicationStatus(
      `Загружено материалов: ${state.contentBlocks.length}`,
      "success",
    );
  } catch (error) {
    renderContentError(error.message);

    setApplicationStatus(
      "Не удалось загрузить материалы",
      "error",
    );

    console.error(
      "Ошибка загрузки материалов:",
      error,
    );
  }
}

function renderContentLoading() {
  if (!elements.emptyState || !elements.contentBlocks) {
    return;
  }

  elements.emptyState.hidden = true;
  elements.contentBlocks.hidden = false;

  const message = document.createElement("div");
  message.className = "empty-state";

  const title = document.createElement("h2");
  title.textContent = "Загрузка материала...";

  message.append(title);

  elements.contentBlocks.replaceChildren(message);
}

function renderContentBlocks() {
  if (!elements.contentBlocks || !elements.emptyState) {
    return;
  }

  elements.contentBlocks.replaceChildren();

  if (!state.selectedTopic) {
    renderEmptyTopicState();
    return;
  }

  elements.emptyState.hidden = true;
  elements.contentBlocks.hidden = false;

  if (state.contentBlocks.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";

    const title = document.createElement("h2");
    title.textContent =
      "В теме пока нет материалов";

    const description =
      document.createElement("p");

    description.textContent =
      "Добавьте текст, код, пример, заметку или предупреждение.";

    const button = document.createElement("button");

    button.className = "primary-button";
    button.type = "button";
    button.textContent =
      "Добавить первый материал";

    button.addEventListener("click", () => {
      openContentDialog();
    });

    empty.append(title, description, button);
    elements.contentBlocks.append(empty);

    return;
  }

  const sortedBlocks = [...state.contentBlocks].sort(
    (first, second) =>
      Number(first.sort_order || 0) -
      Number(second.sort_order || 0),
  );

  for (const block of sortedBlocks) {
    elements.contentBlocks.append(
      createContentCard(block),
    );
  }
}

function createContentCard(block) {
  const article = document.createElement("article");

  const blockType =
    block.type || block.content_type || "text";

  article.className =
    `content-section ${blockType}`;

  const header = document.createElement("header");
  header.className = "content-section-header";

  const headingWrapper =
    document.createElement("div");

  const typeLabel = document.createElement("span");

  typeLabel.textContent =
    getContentTypeLabel(blockType);

  const title = document.createElement("strong");

  title.textContent = block.title
    ? ` — ${block.title}`
    : "";

  headingWrapper.append(typeLabel, title);

  const actions = document.createElement("div");
  actions.className = "content-card-actions";

  const editButton = createActionButton(
    "✎",
    "Редактировать материал",
    () => openContentDialog(block),
  );

  const deleteButton = createActionButton(
    "✕",
    "Удалить материал",
    () => deleteContentBlock(block),
  );

  actions.append(editButton, deleteButton);
  header.append(headingWrapper, actions);

  const body = document.createElement(
    blockType === "code" ? "pre" : "div",
  );

  body.className =
    blockType === "code"
      ? "content-section-body code-block"
      : "content-section-body";

  body.textContent =
    block.body ||
    block.content ||
    block.text ||
    "Содержимое отсутствует.";

  article.append(header, body);

  return article;
}

function createActionButton(
  text,
  label,
  onClick,
) {
  const button = document.createElement("button");

  button.type = "button";
  button.className = "icon-button";
  button.textContent = text;
  button.setAttribute("aria-label", label);
  button.title = label;

  button.addEventListener("click", onClick);

  return button;
}

/*
 * ============================================================
 * ЗАГОЛОВОК И КНОПКИ
 * ============================================================
 */

function updatePageHeader() {
  const section = state.selectedSection;
  const topic = state.selectedTopic;

  if (elements.breadcrumbSection) {
    elements.breadcrumbSection.disabled = !section;

    elements.breadcrumbSection.textContent =
      section?.name || "Раздел не выбран";
  }

  if (elements.breadcrumbTopic) {
    elements.breadcrumbTopic.textContent =
      topic?.name || "Тема не выбрана";
  }

  if (elements.currentSectionLabel) {
    elements.currentSectionLabel.textContent =
      section?.name || "База знаний";
  }

  if (elements.currentTopicTitle) {
    elements.currentTopicTitle.textContent =
      topic?.name || "Выберите тему";
  }

  if (elements.currentTopicDescription) {
    elements.currentTopicDescription.textContent =
      topic
        ? topic.description ||
          "Описание темы отсутствует."
        : section
          ? "Выберите тему раскрытого раздела."
          : "Выберите раздел и тему в левой панели.";
  }

  if (elements.currentSectionName) {
    elements.currentSectionName.textContent =
      section?.name || "не выбран";
  }

  if (elements.currentTopicName) {
    elements.currentTopicName.textContent =
      topic?.name || "не выбрана";
  }
}

function updateActionButtons() {
  const hasSection = Boolean(
    state.selectedSection,
  );

  const hasTopic = Boolean(state.selectedTopic);

  setDisabled(
    elements.addTopicButton,
    !hasSection,
  );

  setDisabled(
    elements.sidebarAddTopicButton,
    !hasSection,
  );

  setDisabled(
    elements.editTopicButton,
    !hasTopic,
  );

  setDisabled(
    elements.editContentButton,
    !hasTopic,
  );

  setDisabled(
    elements.addContentButton,
    !hasTopic,
  );

  setDisabled(
    elements.editItemButton,
    !hasSection && !hasTopic,
  );

  setDisabled(
    elements.deleteItemButton,
    !hasSection && !hasTopic,
  );

  setDisabled(
    elements.sidebarDeleteButton,
    !hasSection && !hasTopic,
  );
}

function setDisabled(element, disabled) {
  if (element) {
    element.disabled = disabled;
  }
}

/*
 * ============================================================
 * СБРОС ВЫБОРА
 * ============================================================
 */

function clearSelectedSection() {
  state.selectedSection = null;
  state.selectedTopic = null;
  state.contentBlocks = [];
}

function resetSelectedSection() {
  clearSelectedSection();

  renderSections();
  renderEmptyTopicState();
  updatePageHeader();
  updateActionButtons();

  setApplicationStatus("Выбор сброшен");
}

function renderEmptyTopicState() {
  if (!elements.emptyState || !elements.contentBlocks) {
    return;
  }

  elements.emptyState.hidden = false;
  elements.contentBlocks.hidden = true;
  elements.contentBlocks.replaceChildren();
}

/*
 * ============================================================
 * ДИАЛОГ РАЗДЕЛА
 * ============================================================
 */

function openSectionDialog(section = null) {
  state.editingSection = section;

  elements.sectionForm.reset();

  if (section) {
    elements.sectionDialogTitle.textContent =
      "Редактирование раздела";

    elements.sectionId.value = section.id;
    elements.sectionName.value =
      section.name || "";

    elements.sectionSlug.value =
      section.slug || "";

    elements.sectionDescription.value =
      section.description || "";

    elements.sectionSortOrder.value =
      section.sort_order ?? "";
  } else {
    elements.sectionDialogTitle.textContent =
      "Новый раздел";

    elements.sectionId.value = "";
    elements.sectionName.value = "";
    elements.sectionSlug.value = "";
    elements.sectionDescription.value = "";
    elements.sectionSortOrder.value = "";
  }

  elements.sectionDialog.showModal();
  elements.sectionName.focus();
}

async function saveSection(event) {
  event.preventDefault();

  const id = elements.sectionId.value.trim();

  const sortOrderValue =
    elements.sectionSortOrder.value.trim();

  const payload = {
    name: elements.sectionName.value.trim(),

    slug:
      elements.sectionSlug.value.trim() || null,

    description:
      elements.sectionDescription.value.trim() ||
      null,

    sortOrder:
      sortOrderValue === ""
        ? null
        : Number(sortOrderValue),
  };

  if (!payload.name) {
    elements.sectionName.focus();
    return;
  }

  try {
    setApplicationStatus(
      "Сохранение раздела...",
    );

    if (id) {
      await apiRequest(`/api/sections/${id}`, {
        method: "PATCH",
        body: payload,
      });
    } else {
      await apiRequest("/api/sections", {
        method: "POST",
        body: payload,
      });
    }

    elements.sectionDialog.close();

    await loadSections();

    setApplicationStatus(
      "Раздел успешно сохранён",
      "success",
    );
  } catch (error) {
    window.alert(
      `Не удалось сохранить раздел:\n${error.message}`,
    );

    setApplicationStatus(
      "Ошибка сохранения раздела",
      "error",
    );

    console.error(
      "Ошибка сохранения раздела:",
      error,
    );
  }
}

async function deleteSection(section) {
  const confirmed = window.confirm(
    `Удалить раздел «${section.name}»?\n\nРаздел можно удалить только после удаления или переноса его тем.`,
  );

  if (!confirmed) {
    return;
  }

  try {
    setApplicationStatus("Удаление раздела...");

    await apiRequest(
      `/api/sections/${section.id}`,
      {
        method: "DELETE",
      },
    );

    const sectionId = String(section.id);

    delete state.topicsBySection[sectionId];
    delete state.topicErrorsBySection[sectionId];

    state.expandedSections.delete(sectionId);

    if (
      String(state.selectedSection?.id) ===
      sectionId
    ) {
      clearSelectedSection();
      renderEmptyTopicState();
    }

    await loadSections();

    updatePageHeader();
    updateActionButtons();

    setApplicationStatus(
      "Раздел удалён",
      "success",
    );
  } catch (error) {
    window.alert(
      `Не удалось удалить раздел:\n${error.message}`,
    );

    setApplicationStatus(
      "Ошибка удаления раздела",
      "error",
    );

    console.error(
      "Ошибка удаления раздела:",
      error,
    );
  }
}

/*
 * ============================================================
 * ДИАЛОГ ТЕМЫ
 * ============================================================
 */

function fillTopicSectionSelect() {
  if (!elements.topicSectionId) {
    return;
  }

  const currentValue =
    elements.topicSectionId.value ||
    String(state.selectedSection?.id || "");

  const placeholder =
    document.createElement("option");

  placeholder.value = "";
  placeholder.textContent = "Выберите раздел";

  elements.topicSectionId.replaceChildren(
    placeholder,
  );

  for (const section of state.sections) {
    const option = document.createElement("option");

    option.value = section.id;
    option.textContent = section.name;

    elements.topicSectionId.append(option);
  }

  elements.topicSectionId.value = currentValue;
}

function openTopicDialog(topic = null) {
  if (!state.selectedSection && !topic) {
    window.alert(
      "Сначала выберите или раскройте раздел.",
    );

    return;
  }

  state.editingTopic = topic;

  elements.topicForm.reset();
  fillTopicSectionSelect();

  if (topic) {
    elements.topicDialogTitle.textContent =
      "Редактирование темы";

    elements.topicId.value = topic.id;

    elements.topicSectionId.value =
      topic.section_id ||
      state.selectedSection?.id ||
      "";

    elements.topicName.value = topic.name || "";
    elements.topicSlug.value = topic.slug || "";

    elements.topicDescription.value =
      topic.description || "";

    elements.topicSortOrder.value =
      topic.sort_order ?? "";
  } else {
    elements.topicDialogTitle.textContent =
      "Новая тема";

    elements.topicId.value = "";

    elements.topicSectionId.value =
      state.selectedSection?.id || "";

    elements.topicName.value = "";
    elements.topicSlug.value = "";
    elements.topicDescription.value = "";
    elements.topicSortOrder.value = "";
  }

  elements.topicDialog.showModal();
  elements.topicName.focus();
}

async function saveTopic(event) {
  event.preventDefault();

  const id = elements.topicId.value.trim();

  const sectionId =
    elements.topicSectionId.value ||
    state.selectedSection?.id;

  const sortOrderValue =
    elements.topicSortOrder.value.trim();

  const payload = {
    section_id: sectionId,

    name: elements.topicName.value.trim(),

    slug:
      elements.topicSlug.value.trim() || null,

    description:
      elements.topicDescription.value.trim() ||
      null,

    sort_order:
      sortOrderValue === ""
        ? null
        : Number(sortOrderValue),
  };

  if (!payload.section_id) {
    window.alert("Выберите раздел.");
    elements.topicSectionId.focus();
    return;
  }

  if (!payload.name) {
    elements.topicName.focus();
    return;
  }

  try {
    setApplicationStatus("Сохранение темы...");

    if (id) {
      await apiRequest(`/api/topics/${id}`, {
        method: "PATCH",
        body: payload,
      });
    } else {
      await apiRequest("/api/topics", {
        method: "POST",
        body: payload,
      });
    }

    elements.topicDialog.close();

    const oldSectionId = String(
      state.selectedSection?.id || "",
    );

    const newSectionId = String(sectionId);

    /*
     * Перезагружаем старый раздел, если тема
     * была перемещена в другой раздел.
     */
    if (
      oldSectionId &&
      oldSectionId !== newSectionId
    ) {
      await loadTopicsForTree(
        oldSectionId,
        true,
      );
    }

    /*
     * Раскрываем раздел, в котором сохранена тема.
     */
    state.expandedSections.add(newSectionId);

    await loadTopicsForTree(newSectionId, true);

    const targetSection = state.sections.find(
      (section) =>
        String(section.id) === newSectionId,
    );

    if (targetSection) {
      state.selectedSection = targetSection;
    }

    state.selectedTopic = null;
    state.contentBlocks = [];

    renderSections();
    renderEmptyTopicState();
    updatePageHeader();
    updateActionButtons();

    setApplicationStatus(
      "Тема успешно сохранена",
      "success",
    );
  } catch (error) {
    window.alert(
      `Не удалось сохранить тему:\n${error.message}`,
    );

    setApplicationStatus(
      "Ошибка сохранения темы",
      "error",
    );

    console.error(
      "Ошибка сохранения темы:",
      error,
    );
  }
}

async function deleteTopic(topic) {
  const confirmed = window.confirm(
    `Удалить тему «${topic.name}»?\n\nМатериалы этой темы также могут быть удалены.`,
  );

  if (!confirmed) {
    return;
  }

  try {
    setApplicationStatus("Удаление темы...");

    await apiRequest(`/api/topics/${topic.id}`, {
      method: "DELETE",
    });

    const sectionId = String(
      topic.section_id ||
      state.selectedSection?.id,
    );

    if (
      String(state.selectedTopic?.id) ===
      String(topic.id)
    ) {
      state.selectedTopic = null;
      state.contentBlocks = [];

      renderEmptyTopicState();
    }

    await loadTopicsForTree(sectionId, true);

    renderSections();
    updatePageHeader();
    updateActionButtons();

    setApplicationStatus(
      "Тема удалена",
      "success",
    );
  } catch (error) {
    window.alert(
      `Не удалось удалить тему:\n${error.message}`,
    );

    setApplicationStatus(
      "Ошибка удаления темы",
      "error",
    );

    console.error(
      "Ошибка удаления темы:",
      error,
    );
  }
}

/*
 * ============================================================
 * ДИАЛОГ МАТЕРИАЛА
 * ============================================================
 */

function openContentDialog(block = null) {
  if (!state.selectedTopic) {
    window.alert("Сначала выберите тему.");
    return;
  }

  state.editingContentBlock = block;

  elements.contentForm.reset();

  if (block) {
    elements.contentDialogTitle.textContent =
      "Редактирование материала";

    elements.contentId.value = block.id;

    elements.contentType.value =
      block.type ||
      block.content_type ||
      "text";

    elements.contentTitle.value =
      block.title || "";

    elements.contentBodyInput.value =
      block.body ||
      block.content ||
      block.text ||
      "";

    elements.contentSortOrder.value =
      block.sort_order ?? "";
  } else {
    elements.contentDialogTitle.textContent =
      "Новый материал";

    elements.contentId.value = "";
    elements.contentType.value = "text";
    elements.contentTitle.value = "";
    elements.contentBodyInput.value = "";
    elements.contentSortOrder.value = "";
  }

  elements.contentDialog.showModal();
  elements.contentTitle.focus();
}

async function saveContentBlock(event) {
  event.preventDefault();

  if (!state.selectedTopic) {
    return;
  }

  const id = elements.contentId.value.trim();

  const sortOrderValue =
    elements.contentSortOrder.value.trim();

  const payload = {
    topic_id: state.selectedTopic.id,

    type: elements.contentType.value,

    title:
      elements.contentTitle.value.trim() ||
      null,

    body: elements.contentBodyInput.value,

    sort_order:
      sortOrderValue === ""
        ? null
        : Number(sortOrderValue),
  };

  if (!payload.body.trim()) {
    elements.contentBodyInput.focus();
    return;
  }

  try {
    setApplicationStatus(
      "Сохранение материала...",
    );

    if (id) {
      await apiRequest(`/api/content/${id}`, {
        method: "PATCH",
        body: payload,
      });
    } else {
      await apiRequest("/api/content", {
        method: "POST",
        body: payload,
      });
    }

    elements.contentDialog.close();

    await loadContentBlocks(
      state.selectedTopic.id,
    );

    setApplicationStatus(
      "Материал успешно сохранён",
      "success",
    );
  } catch (error) {
    window.alert(
      `Не удалось сохранить материал:\n${error.message}`,
    );

    setApplicationStatus(
      "Ошибка сохранения материала",
      "error",
    );

    console.error(
      "Ошибка сохранения материала:",
      error,
    );
  }
}

async function deleteContentBlock(block) {
  const name = block.title || "Без заголовка";

  const confirmed = window.confirm(
    `Удалить материал «${name}»?`,
  );

  if (!confirmed) {
    return;
  }

  try {
    setApplicationStatus(
      "Удаление материала...",
    );

    await apiRequest(`/api/content/${block.id}`, {
      method: "DELETE",
    });

    await loadContentBlocks(
      state.selectedTopic.id,
    );

    setApplicationStatus(
      "Материал удалён",
      "success",
    );
  } catch (error) {
    window.alert(
      `Не удалось удалить материал:\n${error.message}`,
    );

    setApplicationStatus(
      "Ошибка удаления материала",
      "error",
    );

    console.error(
      "Ошибка удаления материала:",
      error,
    );
  }
}

/*
 * ============================================================
 * ДЕЙСТВИЯ С ЭЛЕМЕНТАМИ ДЕРЕВА
 * ============================================================
 */

function showSectionActions(section) {
  const action = window.prompt(
    `${section.name}\n\nВведите:\n1 — редактировать\n2 — удалить\n3 — создать тему`,
  );

  if (action === "1") {
    openSectionDialog(section);
  }

  if (action === "2") {
    deleteSection(section);
  }

  if (action === "3") {
    state.selectedSection = section;

    state.expandedSections.add(
      String(section.id),
    );

    renderSections();
    updatePageHeader();
    updateActionButtons();

    openTopicDialog();
  }
}

function showTopicActions(topic) {
  const action = window.prompt(
    `${topic.name}\n\nВведите:\n1 — открыть\n2 — редактировать\n3 — удалить`,
  );

  if (action === "1") {
    selectTopic(topic);
  }

  if (action === "2") {
    openTopicDialog(topic);
  }

  if (action === "3") {
    deleteTopic(topic);
  }
}

function editSelectedItem() {
  if (state.selectedTopic) {
    openTopicDialog(state.selectedTopic);
    return;
  }

  if (state.selectedSection) {
    openSectionDialog(state.selectedSection);
    return;
  }

  window.alert(
    "Сначала выберите раздел или тему.",
  );
}

function deleteSelectedItem() {
  if (state.selectedTopic) {
    deleteTopic(state.selectedTopic);
    return;
  }

  if (state.selectedSection) {
    deleteSection(state.selectedSection);
    return;
  }

  window.alert(
    "Сначала выберите раздел или тему.",
  );
}

/*
 * ============================================================
 * ПОИСК
 * ============================================================
 */

function normalizeSearchText(value) {
  return String(value || "")
    .trim()
    .toLocaleLowerCase("ru");
}

function itemMatchesSearch(item, query) {
  const name = normalizeSearchText(item.name);

  const description = normalizeSearchText(
    item.description,
  );

  return (
    name.includes(query) ||
    description.includes(query)
  );
}

function filterItems(items, searchValue) {
  const query = normalizeSearchText(searchValue);

  if (!query) {
    return items;
  }

  return items.filter((item) =>
    itemMatchesSearch(item, query),
  );
}

async function handleSearch() {
  const query = normalizeSearchText(
    elements.searchInput?.value,
  );

  if (!query) {
    renderSections();
    setApplicationStatus("Готово");
    return;
  }

  /*
   * Для поиска по темам загружаем темы всех разделов,
   * которые ещё не были загружены.
   */
  const loadingTasks = [];

  for (const section of state.sections) {
    const sectionId = String(section.id);

    state.expandedSections.add(sectionId);

    if (!state.topicsBySection[sectionId]) {
      loadingTasks.push(
        loadTopicsForTree(section.id),
      );
    }
  }

  renderSections();

  if (loadingTasks.length > 0) {
    setApplicationStatus(
      "Загрузка тем для поиска...",
    );

    await Promise.all(loadingTasks);
  }

  renderSections();

  setApplicationStatus(`Поиск: ${query}`);
}

function clearSearch() {
  if (elements.searchInput) {
    elements.searchInput.value = "";
  }

  renderSections();

  setApplicationStatus(
    "Показаны все разделы и темы",
  );
}

/*
 * ============================================================
 * ОБНОВЛЕНИЕ ДАННЫХ
 * ============================================================
 */

async function refreshData() {
  setApplicationStatus("Обновление данных...");

  await checkDatabaseConnection();
  await loadSections();

  const expandedSectionIds = [
    ...state.expandedSections,
  ];

  for (const sectionId of expandedSectionIds) {
    await loadTopicsForTree(sectionId, true);
  }

  if (state.selectedTopic) {
    await loadContentBlocks(
      state.selectedTopic.id,
    );
  }

  renderSections();
  updatePageHeader();
  updateActionButtons();

  setApplicationStatus(
    "Данные обновлены",
    "success",
  );
}

/*
 * ============================================================
 * ПРОЕКТНЫЙ УЗЕЛ
 * ============================================================
 */

function toggleProjectTree() {
  state.projectExpanded = !state.projectExpanded;

  if (elements.projectToggle) {
    elements.projectToggle.setAttribute(
      "aria-expanded",
      String(state.projectExpanded),
    );

    const chevron =
      elements.projectToggle.querySelector(
        ".tree-chevron",
      );

    if (chevron) {
      chevron.textContent =
        state.projectExpanded ? "⌄" : "›";
    }
  }

  renderSections();
}

/*
 * ============================================================
 * ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
 * ============================================================
 */

function getTopicFileIcon(topic) {
  const name = normalizeSearchText(topic.name);

  if (
    name.includes("html") ||
    name.includes("тег")
  ) {
    return "<>";
  }

  if (
    name.includes("css") ||
    name.includes("style") ||
    name.includes("свойство")
  ) {
    return "#";
  }

  if (
    name.includes("javascript") ||
    name.includes("java script") ||
    name.includes("js")
  ) {
    return "JS";
  }

  if (
    name.includes("sql") ||
    name.includes("postgres")
  ) {
    return "DB";
  }

  return "•";
}

function getContentTypeLabel(type) {
  const labels = {
    text: "Текст",
    code: "Код",
    example: "Пример",
    note: "Заметка",
    warning: "Предупреждение",
  };

  return labels[type] || "Материал";
}

function renderTreeError(messageText) {
  if (!elements.sectionsTree) {
    return;
  }

  const message = document.createElement("p");

  message.className = "sidebar-placeholder";
  message.textContent = messageText;

  elements.sectionsTree.replaceChildren(message);
}

function renderContentError(messageText) {
  if (!elements.emptyState || !elements.contentBlocks) {
    return;
  }

  elements.emptyState.hidden = true;
  elements.contentBlocks.hidden = false;

  const errorContainer =
    document.createElement("div");

  errorContainer.className = "empty-state";

  const title = document.createElement("h2");

  title.textContent =
    "Не удалось загрузить материал";

  const description =
    document.createElement("p");

  description.textContent = messageText;

  errorContainer.append(title, description);

  elements.contentBlocks.replaceChildren(
    errorContainer,
  );
}

function closeDialogById(dialogId) {
  const dialog = document.getElementById(dialogId);

  if (
    dialog &&
    typeof dialog.close === "function"
  ) {
    dialog.close();
  }
}

function addClickListener(element, callback) {
  if (element) {
    element.addEventListener("click", callback);
  }
}

function isFormElement(element) {
  return (
    element instanceof HTMLInputElement ||
    element instanceof HTMLTextAreaElement ||
    element instanceof HTMLSelectElement
  );
}

/*
 * ============================================================
 * ОБРАБОТЧИКИ СОБЫТИЙ
 * ============================================================
 */

function bindEventListeners() {
  addClickListener(
    elements.addSectionButton,
    () => openSectionDialog(),
  );

  addClickListener(
    elements.sidebarAddSectionButton,
    () => openSectionDialog(),
  );

  addClickListener(
    elements.emptyAddSectionButton,
    () => openSectionDialog(),
  );

  addClickListener(
    elements.addTopicButton,
    () => openTopicDialog(),
  );

  addClickListener(
    elements.sidebarAddTopicButton,
    () => openTopicDialog(),
  );

  addClickListener(
    elements.editTopicButton,
    () => {
      if (state.selectedTopic) {
        openTopicDialog(state.selectedTopic);
      }
    },
  );

  addClickListener(
    elements.editItemButton,
    editSelectedItem,
  );

  addClickListener(
    elements.editContentButton,
    () => {
      if (state.selectedTopic) {
        openTopicDialog(state.selectedTopic);
      }
    },
  );

  addClickListener(
    elements.deleteItemButton,
    deleteSelectedItem,
  );

  addClickListener(
    elements.sidebarDeleteButton,
    deleteSelectedItem,
  );

  addClickListener(
    elements.addContentButton,
    () => openContentDialog(),
  );

  addClickListener(
    elements.searchButton,
    handleSearch,
  );

  addClickListener(
    elements.showAllButton,
    clearSearch,
  );

  addClickListener(
    elements.refreshButton,
    refreshData,
  );

  addClickListener(
    elements.projectToggle,
    toggleProjectTree,
  );

  if (elements.sectionForm) {
    elements.sectionForm.addEventListener(
      "submit",
      saveSection,
    );
  }

  if (elements.topicForm) {
    elements.topicForm.addEventListener(
      "submit",
      saveTopic,
    );
  }

  if (elements.contentForm) {
    elements.contentForm.addEventListener(
      "submit",
      saveContentBlock,
    );
  }

  if (elements.searchInput) {
    elements.searchInput.addEventListener(
      "input",
      () => {
        /*
         * Во время ввода сразу фильтруем уже загруженные данные.
         */
        renderSections();
      },
    );

    elements.searchInput.addEventListener(
      "keydown",
      async (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          await handleSearch();
        }
      },
    );
  }

  addClickListener(
    elements.breadcrumbHome,
    resetSelectedSection,
  );

  addClickListener(
    elements.breadcrumbSection,
    () => {
      state.selectedTopic = null;
      state.contentBlocks = [];

      renderSections();
      renderEmptyTopicState();
      updatePageHeader();
      updateActionButtons();

      setApplicationStatus(
        `Открыт раздел: ${
          state.selectedSection?.name || ""
        }`,
      );
    },
  );

  addClickListener(elements.themeButton, () => {
    window.alert(
      "Переключение цветовой темы добавим отдельным этапом.",
    );
  });

  addClickListener(
    elements.settingsButton,
    () => {
      window.alert(
        "Окно настроек добавим после подключения основных функций.",
      );
    },
  );

  /*
   * Кнопки закрытия dialog.
   */
  document.addEventListener(
    "click",
    (event) => {
      const closeButton = event.target.closest(
        "[data-close-dialog]",
      );

      if (!closeButton) {
        return;
      }

      closeDialogById(
        closeButton.dataset.closeDialog,
      );
    },
  );

  /*
   * Горячие клавиши.
   */
  document.addEventListener(
    "keydown",
    async (event) => {
      const isSearchShortcut =
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k";

      if (isSearchShortcut) {
        event.preventDefault();

        elements.searchInput?.focus();
        elements.searchInput?.select();

        return;
      }

      if (
        event.key === "Delete" &&
        !isFormElement(event.target)
      ) {
        deleteSelectedItem();
      }

      if (
        event.key === "F5" &&
        !event.ctrlKey
      ) {
        event.preventDefault();
        await refreshData();
      }
    },
  );
}

/*
 * ============================================================
 * ПРОВЕРКА HTML
 * ============================================================
 */

function validateRequiredElements() {
  const requiredElements = {
    sectionsTree: elements.sectionsTree,
    emptyState: elements.emptyState,
    contentBlocks: elements.contentBlocks,

    sectionDialog: elements.sectionDialog,
    sectionForm: elements.sectionForm,

    topicDialog: elements.topicDialog,
    topicForm: elements.topicForm,

    contentDialog: elements.contentDialog,
    contentForm: elements.contentForm,

    contentBodyInput:
      elements.contentBodyInput,
  };

  const missingElements = Object.entries(
    requiredElements,
  )
    .filter(([, element]) => !element)
    .map(([name]) => name);

  if (missingElements.length === 0) {
    return true;
  }

  console.error(
    "В index.html отсутствуют обязательные элементы:",
    missingElements,
  );

  window.alert(
    `В index.html отсутствуют элементы:\n${missingElements.join(
      "\n",
    )}`,
  );

  return false;
}

/*
 * ============================================================
 * ЗАПУСК
 * ============================================================
 */

async function initializePage() {
  if (!validateRequiredElements()) {
    return;
  }

  bindEventListeners();
  updatePageHeader();
  updateActionButtons();
  renderEmptyTopicState();

  await Promise.all([
    checkDatabaseConnection(),
    loadSections(),
  ]);
}

initializePage();
