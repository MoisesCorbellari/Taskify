const TASKS_ENDPOINT = "/tasks";
let tarefas = [];
let filtroAtual = "all";
let tarefaEmEdicao = null;

document.addEventListener("DOMContentLoaded", async () => {
  document
    .querySelector("#taskForm")
    .addEventListener("submit", adicionaTarefa);
  document.querySelectorAll("[data-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      filtroAtual = button.dataset.filter;
      tarefaEmEdicao = null;
      montaTabela();
    });
  });

  try {
    await carregaTarefas();
  } catch (error) {
    mostraMensagem(error.message, true);
  }
});

async function requisitaApi(path, options = {}) {
  const response = await fetch(`${TASKS_ENDPOINT}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  if (!response.ok) {
    let detail = `Falha na comunicação com a API (${response.status}).`;
    try {
      const body = await response.json();
      detail = typeof body.detail === "string" ? body.detail : detail;
    } catch {
      // A resposta pode não conter JSON.
    }
    throw new Error(detail);
  }

  return response.status === 204 ? null : response.json();
}

async function carregaTarefas() {
  tarefas = await requisitaApi("");
  montaTabela();
}

async function adicionaTarefa(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const title = document.querySelector("#taskTitle").value.trim();
  const description = document.querySelector("#taskDescription").value.trim();
  const submitButton = form.querySelector("button[type='submit']");

  if (!title) {
    document
      .querySelector("#taskTitle")
      .setCustomValidity("Campo título é obrigatório");
    document.querySelector("#taskTitle").reportValidity();
    return;
  }

  submitButton.disabled = true;
  try {
    await requisitaApi("/", {
      method: "POST",
      body: JSON.stringify({
        title,
        description: description || null,
        completed: false,
      }),
    });
    form.reset();
    filtroAtual = "all";
    await carregaTarefas();
    mostraMensagem("Tarefa salva.");
  } catch (error) {
    mostraMensagem(error.message, true);
  } finally {
    submitButton.disabled = false;
  }
}

function montaTabela() {
  const tabela = document.querySelector("#tabela");
  const filtradas = tarefas.filter((tarefa) => {
    if (filtroAtual === "pending") return !tarefa.completed;
    if (filtroAtual === "completed") return tarefa.completed;
    return true;
  });

  document.querySelectorAll("[data-filter]").forEach((button) => {
    button.setAttribute(
      "aria-pressed",
      String(button.dataset.filter === filtroAtual),
    );
  });

  tabela.replaceChildren();
  const table = document.createElement("table");
  const header = table.createTHead().insertRow();
  ["Título", "Descrição", "Status", "Criada em", "Ações"].forEach((label) => {
    const cell = document.createElement("th");
    cell.scope = "col";
    cell.textContent = label;
    header.append(cell);
  });

  const body = table.createTBody();
  if (filtradas.length === 0) {
    const row = body.insertRow();
    const cell = row.insertCell();
    cell.colSpan = 5;
    cell.textContent = "Nenhuma tarefa encontrada.";
  }

  filtradas.forEach((tarefa) => {
    const row = body.insertRow();
    const editing = tarefaEmEdicao === tarefa.id;
    const titleCell = row.insertCell();
    const descriptionCell = row.insertCell();
    descriptionCell.className = "task-description-cell";

    if (editing) {
      const titleInput = document.createElement("textarea");
      titleInput.className = "task-edit-input task-edit-title";
      titleInput.rows = 1;
      titleInput.maxLength = 50;
      titleInput.value = tarefa.title;
      titleInput.setAttribute("aria-label", "Título da tarefa");
      titleCell.append(titleInput);

      const descriptionInput = document.createElement("textarea");
      descriptionInput.className = "task-edit-input task-edit-description";
      descriptionInput.maxLength = 255;
      descriptionInput.value = tarefa.description || "";
      descriptionInput.setAttribute("aria-label", "Descrição da tarefa");
      descriptionCell.append(descriptionInput);
    } else {
      titleCell.textContent = tarefa.title;
      descriptionCell.textContent = tarefa.description || "-";
    }

    row.insertCell().textContent = tarefa.completed ? "Finalizada" : "Pendente";
    row.insertCell().textContent = formataData(tarefa.created);

    const actions = row.insertCell();
    actions.className = "task-actions";
    if (editing) {
      const titleInput = titleCell.querySelector(".task-edit-title");
      const descriptionInput = descriptionCell.querySelector("textarea");
      actions.append(
        criaBotao(
          "Salvar",
          async () => {
            const title = titleInput.value.trim();
            const description = descriptionInput.value.trim();
            if (!title) throw new Error("O título da tarefa é obrigatório.");

            const tarefaAtualizada = await requisitaApi(`/${tarefa.id}`, {
              method: "PUT",
              body: JSON.stringify({
                title,
                description: description || null,
                completed: tarefa.completed,
              }),
            });

            tarefas = tarefas.map((item) =>
              item.id === tarefaAtualizada.id ? tarefaAtualizada : item,
            );
            tarefaEmEdicao = null;
            montaTabela();
          },
          "Tarefa atualizada.",
        ),
      );
      actions.append(
        criaBotao("Cancelar", async () => {
          tarefaEmEdicao = null;
          montaTabela();
        }),
      );
    } else if (!tarefa.completed) {
      actions.append(
        criaBotao("Editar", async () => {
          tarefaEmEdicao = tarefa.id;
          montaTabela();
        }),
      );
      actions.append(
        criaBotao(
          "Finalizar",
          async () => {
            await requisitaApi(`/finish/${tarefa.id}`, { method: "PATCH" });
            await carregaTarefas();
          },
          "Tarefa finalizada.",
        ),
      );
    }
    actions.append(
      criaBotao(
        "Excluir",
        async () => {
          await requisitaApi(`/${tarefa.id}`, { method: "DELETE" });
          await carregaTarefas();
        },
        "Tarefa excluída.",
      ),
    );
  });

  tabela.append(table);
}

function formataData(data) {
  const [ano, mes, dia] = data.split("-");
  return `${dia}/${mes}/${ano}`;
}

function criaBotao(label, action, successMessage = "") {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.addEventListener("click", async () => {
    button.disabled = true;
    try {
      await action();
      if (successMessage) mostraMensagem(successMessage);
    } catch (error) {
      mostraMensagem(error.message, true);
      button.disabled = false;
    }
  });
  return button;
}

function mostraMensagem(message, isError = false) {
  const status = document.querySelector("#statusMessage");
  status.textContent = message;
  status.dataset.error = String(isError);
}
