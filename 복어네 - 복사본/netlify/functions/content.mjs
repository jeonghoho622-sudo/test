const state = {
  greetings: [],
  events: [],
  news: []
};

const sectionMap = {
  greetings: {
    listId: "greetingsList",
    formId: "greetingsForm",
    emptyText: "아직 등록된 인사말이 없습니다."
  },
  events: {
    listId: "eventsList",
    formId: "eventsForm",
    emptyText: "아직 등록된 가족 행사가 없습니다."
  },
  news: {
    listId: "newsList",
    formId: "newsForm",
    emptyText: "아직 등록된 가족 소식이 없습니다."
  }
};

document.addEventListener("DOMContentLoaded", async () => {
  setupForms();
  await Promise.all([
    loadSection("greetings"),
    loadSection("events"),
    loadSection("news")
  ]);
});

function setupForms() {
  Object.keys(sectionMap).forEach((section) => {
    const form = document.getElementById(sectionMap[section].formId);
    const cancelBtn = form.querySelector(".cancel-btn");

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      await saveItem(section, form);
    });

    cancelBtn.addEventListener("click", () => {
      resetForm(form);
    });
  });
}

async function loadSection(section) {
  try {
    const res = await fetch(`/.netlify/functions/content?section=${section}`);
    if (!res.ok) throw new Error("불러오기 실패");

    const items = await res.json();
    state[section] = Array.isArray(items) ? items : [];
    renderSection(section);
  } catch (error) {
    console.error(section, error);
    renderError(section, "데이터를 불러오지 못했습니다.");
  }
}

async function saveItem(section, form) {
  try {
    const formData = new FormData(form);
    const payload = Object.fromEntries(formData.entries());
    payload.section = section;

    const res = await fetch("/.netlify/functions/content", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message || "저장 실패");
    }

    resetForm(form);
    state[section] = data;
    renderSection(section);
  } catch (error) {
    console.error(error);
    alert(error.message || "저장 중 문제가 생겼습니다.");
  }
}

async function deleteItem(section, id) {
  const ok = confirm("정말 삭제할까요?");
  if (!ok) return;

  try {
    const res = await fetch("/.netlify/functions/content", {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ section, id })
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message || "삭제 실패");
    }

    state[section] = data;
    renderSection(section);

    const form = document.getElementById(sectionMap[section].formId);
    const currentId = form.querySelector('[name="id"]').value;
    if (currentId === id) {
      resetForm(form);
    }
  } catch (error) {
    console.error(error);
    alert(error.message || "삭제 중 문제가 생겼습니다.");
  }
}

function editItem(section, id) {
  const item = state[section].find((x) => x.id === id);
  if (!item) return;

  const form = document.getElementById(sectionMap[section].formId);
  form.querySelector('[name="id"]').value = item.id;

  if (section === "greetings") {
    form.querySelector('[name="content"]').value = item.content || "";
  }

  if (section === "events") {
    form.querySelector('[name="title"]').value = item.title || "";
    form.querySelector('[name="date"]').value = item.date || "";
    form.querySelector('[name="content"]').value = item.content || "";
  }

  if (section === "news") {
    form.querySelector('[name="title"]').value = item.title || "";
    form.querySelector('[name="content"]').value = item.content || "";
  }

  form.querySelector(".cancel-btn").classList.remove("hidden");

  window.scrollTo({
    top: form.getBoundingClientRect().top + window.scrollY - 20,
    behavior: "smooth"
  });
}

function resetForm(form) {
  form.reset();
  form.querySelector('[name="id"]').value = "";
  form.querySelector(".cancel-btn").classList.add("hidden");
}

function renderSection(section) {
  const list = document.getElementById(sectionMap[section].listId);
  const items = state[section];

  if (!items.length) {
    list.innerHTML = `<div class="empty">${sectionMap[section].emptyText}</div>`;
    return;
  }

  if (section === "greetings") {
    list.innerHTML = items
      .map(
        (item) => `
        <div class="item-card">
          <div class="item-top">
            <div class="item-meta">작성: ${formatDate(item.createdAt)}${item.updatedAt ? ` / 수정: ${formatDate(item.updatedAt)}` : ""}</div>
          </div>
          <div class="item-content">${escapeHtml(item.content)}</div>
          <div class="item-actions">
            <button class="secondary" onclick="editItem('${section}', '${item.id}')">수정</button>
            <button class="danger" onclick="deleteItem('${section}', '${item.id}')">삭제</button>
          </div>
        </div>
      `
      )
      .join("");
    return;
  }

  if (section === "events") {
    list.innerHTML = items
      .map(
        (item) => `
        <div class="item-card">
          <div class="item-top">
            <h3 class="item-title">${escapeHtml(item.title)}</h3>
            <div class="item-date">${escapeHtml(item.date || "")}</div>
          </div>
          <div class="item-content">${escapeHtml(item.content)}</div>
          <div class="item-actions">
            <button class="secondary" onclick="editItem('${section}', '${item.id}')">수정</button>
            <button class="danger" onclick="deleteItem('${section}', '${item.id}')">삭제</button>
          </div>
        </div>
      `
      )
      .join("");
    return;
  }

  if (section === "news") {
    list.innerHTML = items
      .map(
        (item) => `
        <div class="item-card">
          <div class="item-top">
            <h3 class="item-title">${escapeHtml(item.title)}</h3>
            <div class="item-meta">작성: ${formatDate(item.createdAt)}${item.updatedAt ? ` / 수정: ${formatDate(item.updatedAt)}` : ""}</div>
          </div>
          <div class="item-content">${escapeHtml(item.content)}</div>
          <div class="item-actions">
            <button class="secondary" onclick="editItem('${section}', '${item.id}')">수정</button>
            <button class="danger" onclick="deleteItem('${section}', '${item.id}')">삭제</button>
          </div>
        </div>
      `
      )
      .join("");
  }
}

function renderError(section, message) {
  const list = document.getElementById(sectionMap[section].listId);
  list.innerHTML = `<div class="empty">${message}</div>`;
}

function formatDate(iso) {
  if (!iso) return "-";
  return new Date(iso).toLocaleString("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}