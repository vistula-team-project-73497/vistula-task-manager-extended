const form = document.querySelector("#task-form");
const categorySelect = document.querySelector("#task-category");
const submitButton = form.querySelector('button[type="submit"]');
const cancelEditButton = document.querySelector("#cancel-edit");
const taskStatus = document.querySelector("#task-status");
const taskList = document.querySelector("#tasks");
const filterCategory = document.querySelector("#filter-category");
const filterStatus = document.querySelector("#filter-status");

let editingTaskId = null;
let latestTaskRequest = 0;
let savingTask = false;

function resetTaskForm() {
    editingTaskId = null;
    form.reset();
    submitButton.textContent = "Add task";
    cancelEditButton.hidden = true;
}

cancelEditButton.addEventListener("click", resetTaskForm);

async function request(config, path, options = {}) {
    const response = await fetch(`${config.supabaseUrl}/rest/v1/${path}`, {
        ...options,
        headers: {
            apikey: config.supabasePublishableKey,
            "Content-Type": "application/json",
            ...options.headers
        }
    });

    if (!response.ok) {
        const error = await response.json().catch(() => null);
        throw new Error(error?.message ?? `Supabase returned HTTP ${response.status}`);
    }

    if (response.status !== 204 && response.headers.get("content-type")?.includes("application/json")) {
        return response.json();
    }
}


async function loadTasks(config) {
    const requestNumber = ++latestTaskRequest;
    const params = new URLSearchParams({
        select: "*,categories(name)",
        order: "id.desc"
    });

    if (filterCategory.value !== "") {
        params.set("category_id", `eq.${filterCategory.value}`);
    }

    if (filterStatus.value !== "") {
        params.set("completed", `eq.${filterStatus.value}`);
    }

    const tasks = await request(config, `tasks?${params}`);

    // A slower response can arrive after the user changes a filter.
    if (requestNumber !== latestTaskRequest) {
        return;
    }

    taskList.replaceChildren();

    for (const task of tasks) {
        const item = document.createElement("li");
        const label = document.createElement("span");
        const category = task.categories?.name ?? "Unknown category";
        const state = task.completed ? "Completed" : "Incomplete";
        const description = task.description ? ` — ${task.description}` : "";
        label.textContent = `${task.title} (${category}) · ${state}${description}`;

        const edit = document.createElement("button");
        edit.textContent = "Edit";
        edit.addEventListener("click", () => {
            if (savingTask) {
                return;
            }

            editingTaskId = task.id;
            form.elements.title.value = task.title;
            form.elements.description.value = task.description ?? "";
            categorySelect.value = String(task.category_id);
            submitButton.textContent = "Save changes";
            cancelEditButton.hidden = false;
            form.elements.title.focus();
        });

        const toggle = document.createElement("button");
        toggle.textContent = task.completed ? "Mark incomplete" : "Mark complete";
        toggle.addEventListener("click", () => {
            changeTask(config, task.id, toggle, {
                method: "PATCH",
                body: JSON.stringify({ completed: !task.completed })
            });
        });

        const remove = document.createElement("button");
        remove.textContent = "Delete";
        remove.addEventListener("click", () => {
            if (window.confirm(`Delete "${task.title}"?`)) {
                changeTask(config, task.id, remove, { method: "DELETE" });
            }
        });

        item.append(label, " ", edit, " ", toggle, " ", remove);
        taskList.append(item);
    }
}

async function refreshTasks(config, message) {
    taskStatus.textContent = message;

    try {
        await loadTasks(config);
    } catch (error) {
        taskStatus.textContent = `${message} Could not refresh tasks. ${error.message}`;
    }
}

async function changeTask(config, id, button, options) {
    button.disabled = true;

    try {
        await request(config, `tasks?id=eq.${id}`, options);

        const deleted = options.method === "DELETE";
        if (deleted && editingTaskId === id) {
            resetTaskForm();
        }

        await refreshTasks(config, deleted ? "Task deleted." : "Task updated.");
    } catch (error) {
        taskStatus.textContent = error.message;
    } finally {
        button.disabled = false;
    }
}

async function saveTask(config, event) {
    event.preventDefault();

    if (savingTask) {
        return;
    }

    const title = form.elements.title.value.trim();
    if (!title || !categorySelect.value) {
        taskStatus.textContent = "Enter a task title and choose a category.";
        return;
    }

    const isEditing = editingTaskId !== null;
    const path = isEditing ? `tasks?id=eq.${editingTaskId}` : "tasks";

    savingTask = true;
    submitButton.disabled = true;
    cancelEditButton.disabled = true;
    taskStatus.textContent = "Saving…";

    try {
        await request(config, path, {
            method: isEditing ? "PATCH" : "POST",
            body: JSON.stringify({
                title,
                description: form.elements.description.value.trim() || null,
                category_id: Number(categorySelect.value)
            })
        });

        resetTaskForm();
        await refreshTasks(config, isEditing ? "Task updated." : "Task added.");
    } catch (error) {
        taskStatus.textContent = error.message;
    } finally {
        savingTask = false;
        submitButton.disabled = false;
        cancelEditButton.disabled = false;
    }
}

async function start() {
    const status = document.querySelector("#status");

    try {
        const response = await fetch("./config.json");
        if (!response.ok) {
            throw new Error(`Could not load config.json (HTTP ${response.status})`);
        }

        const config = await response.json();
        const categories = await request(config, "categories?select=*&order=id.asc");
        const categoryList = document.querySelector("#categories");

        for (const category of categories) {
            const item = document.createElement("li");
            item.textContent = category.name;
            categoryList.append(item);
            categorySelect.add(new Option(category.name, category.id));
            filterCategory.add(new Option(category.name, category.id));
        }

        status.textContent = categories.length ? "" : "No categories yet.";
        submitButton.disabled = categories.length === 0;
        filterCategory.disabled = false;
        filterStatus.disabled = false;
        const categoryForm = document.querySelector("#category-form");
        const categoryButton = categoryForm.querySelector('button[type="submit"]');
        const categoryStatus = document.querySelector("#category-status");

        categoryButton.disabled = false;

        categoryForm.addEventListener("submit", async (event) => {
            event.preventDefault();

            const name = categoryForm.elements.categoryName.value.trim();
            if (!name) {
                categoryStatus.textContent = "Enter a category name.";
                return;
            }

            categoryButton.disabled = true;
            categoryStatus.textContent = "Saving…";

            try {
                const [category] = await request(config, "categories?select=id,name", {
                    method: "POST",
                    headers: { Prefer: "return=representation" },
                    body: JSON.stringify({ name })
                });

                const item = document.createElement("li");
                item.textContent = category.name;
                categoryList.append(item);
                categorySelect.add(new Option(category.name, category.id));
                filterCategory.add(new Option(category.name, category.id));

                status.textContent = "";
                submitButton.disabled = savingTask;
                categoryForm.reset();
                categoryStatus.textContent = "Category added.";
            } catch (error) {
                categoryStatus.textContent = error.message;
            } finally {
                categoryButton.disabled = false;
            }
        });

        form.addEventListener("submit", (event) => saveTask(config, event));

        function applyFilters() {
            return refreshTasks(config, "");
        }

        filterCategory.addEventListener("change", applyFilters);
        filterStatus.addEventListener("change", applyFilters);
        await applyFilters();
    } catch (error) {
        status.textContent = error.message;
    }
}

start();