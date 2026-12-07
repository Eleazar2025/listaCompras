(() => {
  "use strict";

  const STORAGE_KEY = "lista-de-compras:v1";

  /** Categorias disponíveis no dropdown. Para adicionar uma, basta incluir aqui. */
  const CATEGORIES = [
    "Hortifruti",
    "Açougue",
    "Laticínios",
    "Padaria",
    "Mercearia",
    "Bebidas",
    "Congelados",
    "Limpeza",
    "Higiene",
    "Outros",
  ];

  const form = document.getElementById("form");
  const input = document.getElementById("item-input");
  const list = document.getElementById("list");
  const empty = document.getElementById("empty");
  const progress = document.getElementById("progress");
  const actions = document.getElementById("actions");
  const clearChecked = document.getElementById("clear-checked");
  const clearAll = document.getElementById("clear-all");
  const categorySelect = document.getElementById("category-select");
  const stockInput = document.getElementById("stock-input");
  const buyInput = document.getElementById("buy-input");
  const finish = document.getElementById("finish");
  const loadButton = document.getElementById("load");
  const loadFile = document.getElementById("load-file");

  // Preenche o dropdown: primeira opção é "sem categoria"
  categorySelect.appendChild(new Option("Categoria", ""));
  for (const category of CATEGORIES) {
    categorySelect.appendChild(new Option(category, category));
  }

  /** @type {{id: string, name: string, category?: string, stock?: string, toBuy?: string, inCart: boolean}[]} */
  let items = load();

  /** id do item em edição, ou null */
  let editingId = null;

  /** Estado do arrasto em andamento, ou null */
  let drag = null;

  function load() {
    try {
      const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* armazenamento indisponível: a lista continua funcionando na sessão */
    }
  }

  function createId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function createName(item) {
    const name = document.createElement("span");
    name.className = "item-name";
    name.textContent = item.name;
    name.title = "Clique duplo para editar";
    return name;
  }

  /** Rótulos acessíveis que dependem do nome do item. */
  function setLabels(li, item) {
    li.querySelector(".drag-handle").setAttribute("aria-label", `Reordenar ${item.name}. Use as setas para cima e para baixo`);
    li.querySelector('input[type="checkbox"]').setAttribute("aria-label", `${item.name} no carrinho`);
    li.querySelector(".edit").setAttribute("aria-label", `Editar ${item.name}`);
    li.querySelector(".remove").setAttribute("aria-label", `Remover ${item.name}`);
  }

  function render() {
    list.innerHTML = "";

    for (const item of items) {
      const li = document.createElement("li");
      li.className = "item" + (item.inCart ? " done" : "");
      li.dataset.id = item.id;

      const handle = document.createElement("button");
      handle.type = "button";
      handle.className = "drag-handle";
      handle.textContent = "⋮⋮";
      handle.title = "Arraste para reordenar (ou use ↑ ↓ no teclado)";

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = item.inCart;
      checkbox.title = "Marcar como no carrinho";

      let name;
      if (item.id === editingId) {
        name = document.createElement("input");
        name.type = "text";
        name.className = "item-edit";
        name.value = item.name;
        name.maxLength = 80;
        name.setAttribute("aria-label", `Editar ${item.name}`);
      } else {
        name = createName(item);
      }

      // Etiquetas: só aparecem os campos preenchidos
      const meta = document.createElement("div");
      meta.className = "meta";
      const labels = [
        item.category,
        item.stock && `Estoque: ${item.stock}`,
        item.toBuy && `Comprar: ${item.toBuy}`,
      ];
      for (const label of labels.filter(Boolean)) {
        const tag = document.createElement("span");
        tag.className = "tag";
        tag.textContent = label;
        meta.appendChild(tag);
      }

      const edit = document.createElement("button");
      edit.type = "button";
      edit.className = "edit";
      edit.textContent = "✎";
      edit.title = "Editar item";

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "remove";
      remove.textContent = "×";
      remove.title = "Remover item";

      li.append(handle, checkbox, name, meta, edit, remove);
      setLabels(li, item);
      list.appendChild(li);
    }

    const total = items.length;
    const done = items.filter((i) => i.inCart).length;
    progress.textContent = `${done} de ${total} no carrinho`;
    empty.hidden = total > 0;
    actions.hidden = total === 0;
    clearChecked.disabled = done === 0;
    finish.disabled = total === 0;

    const editing = list.querySelector(".item-edit");
    if (editing) {
      editing.focus();
      editing.select();
    }
  }

  function update(mutator) {
    mutator();
    save();
    render();
  }

  /** Move o item com `id` para a posição `toIndex` do array. */
  function moveItem(id, toIndex) {
    const from = items.findIndex((i) => i.id === id);
    if (from < 0 || toIndex < 0 || toIndex >= items.length || from === toIndex) return;
    const [moved] = items.splice(from, 1);
    items.splice(toIndex, 0, moved);
  }

  /** Devolve o foco a um controle do item depois que a lista é recriada. */
  function focusInItem(id, selector) {
    list.querySelector(`.item[data-id="${id}"] ${selector}`)?.focus();
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = input.value.trim();
    if (!name) return;
    const category = categorySelect.value;
    const stock = stockInput.value.trim();
    const toBuy = buyInput.value.trim();
    update(() => items.push({ id: createId(), name, category, stock, toBuy, inCart: false }));
    input.value = "";
    stockInput.value = "";
    buyInput.value = "";
    input.focus();
  });

  list.addEventListener("change", (e) => {
    if (!(e.target instanceof HTMLInputElement) || e.target.type !== "checkbox") return;
    const id = e.target.closest(".item").dataset.id;
    update(() => {
      const item = items.find((i) => i.id === id);
      if (item) item.inCart = e.target.checked;
    });
    focusInItem(id, 'input[type="checkbox"]');
  });

  function startEdit(id) {
    editingId = id;
    render();
  }

  /**
   * Encerra a edição trocando só o campo pelo nome. A lista não é recriada,
   * então o clique que tirou o foco do campo ainda chega ao botão clicado.
   */
  function finishEdit(field, keepChanges) {
    if (editingId === null) return; // já encerrado (Enter/Esc/blur)
    const item = items.find((i) => i.id === editingId);
    editingId = null;
    if (!item) return;
    const name = field.value.trim();
    if (keepChanges && name) {
      item.name = name;
      save();
    }
    const li = field.closest(".item");
    field.replaceWith(createName(item));
    setLabels(li, item);
  }

  list.addEventListener("click", (e) => {
    const editBtn = e.target.closest(".edit");
    if (editBtn) {
      startEdit(editBtn.closest(".item").dataset.id);
      return;
    }

    const btn = e.target.closest(".remove");
    if (!btn) return;
    const id = btn.closest(".item").dataset.id;
    const index = items.findIndex((i) => i.id === id);
    update(() => {
      items = items.filter((i) => i.id !== id);
    });
    const neighbor = items[index] ?? items[index - 1];
    if (neighbor) focusInItem(neighbor.id, ".remove");
  });

  list.addEventListener("dblclick", (e) => {
    const nameEl = e.target.closest(".item-name");
    if (!nameEl) return;
    startEdit(nameEl.closest(".item").dataset.id);
  });

  // ---------- Arrastar para reordenar (mouse, toque e caneta) ----------

  list.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || !(e.target instanceof Element)) return;
    const handle = e.target.closest(".drag-handle");
    if (!handle) return;
    e.preventDefault(); // evita seleção de texto ao arrastar

    // Encerra a edição em andamento (o blur confirma o nome)
    if (editingId !== null) document.activeElement?.blur();

    const li = handle.closest(".item");
    const rect = li.getBoundingClientRect();
    const gap = parseFloat(getComputedStyle(list).rowGap) || 0;

    // Posições de todos os outros itens, em coordenadas do documento (sobrevivem ao auto-scroll)
    const others = [...list.children]
      .filter((el) => el !== li)
      .map((el) => {
        const r = el.getBoundingClientRect();
        return { el, mid: r.top + scrollY + r.height / 2 };
      });

    const from = items.findIndex((i) => i.id === li.dataset.id);
    drag = {
      id: li.dataset.id,
      li,
      handle,
      pointerId: e.pointerId,
      from,
      newIndex: from,
      startDocY: e.clientY + scrollY,
      originTop: rect.top + scrollY,
      height: rect.height,
      step: rect.height + gap, // deslocamento ocupado pelo item arrastado
      others,
      lastClientY: e.clientY,
      raf: 0,
    };

    handle.setPointerCapture(e.pointerId);
    li.classList.add("dragging");
    list.classList.add("reordering");
    drag.raf = requestAnimationFrame(autoScroll);
  });

  list.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.pointerId) return;
    drag.lastClientY = e.clientY;
    updateDrag();
  });

  list.addEventListener("pointerup", (e) => {
    if (drag && e.pointerId === drag.pointerId) endDrag(true);
  });

  list.addEventListener("pointercancel", (e) => {
    if (drag && e.pointerId === drag.pointerId) endDrag(false);
  });

  /** Reposiciona o item arrastado e desloca os vizinhos para abrir espaço. */
  function updateDrag() {
    const d = drag;
    const dy = d.lastClientY + scrollY - d.startDocY;
    d.li.style.transform = `translateY(${dy}px)`;

    const center = d.originTop + dy + d.height / 2;
    const newIndex = d.others.filter((o) => o.mid < center).length;
    d.newIndex = newIndex;

    d.others.forEach((o, j) => {
      let shift = 0;
      if (j >= newIndex && j < d.from) shift = d.step; // sobe o item: vizinhos descem
      else if (j >= d.from && j < newIndex) shift = -d.step; // desce o item: vizinhos sobem
      o.el.style.transform = shift ? `translateY(${shift}px)` : "";
    });
  }

  /** Rola a página quando o ponteiro está perto da borda da tela durante o arrasto. */
  function autoScroll() {
    if (!drag) return;
    const EDGE = 80;
    const y = drag.lastClientY;
    let speed = 0;
    if (y < EDGE) speed = -Math.ceil((EDGE - y) / 6);
    else if (y > innerHeight - EDGE) speed = Math.ceil((y - (innerHeight - EDGE)) / 6);

    if (speed) {
      const before = scrollY;
      scrollBy(0, speed);
      if (scrollY !== before) updateDrag();
    }
    drag.raf = requestAnimationFrame(autoScroll);
  }

  function endDrag(commit) {
    const d = drag;
    drag = null;
    cancelAnimationFrame(d.raf);
    if (d.handle.hasPointerCapture(d.pointerId)) d.handle.releasePointerCapture(d.pointerId);

    list.classList.remove("reordering");
    d.li.classList.remove("dragging");
    d.li.style.transform = "";
    d.others.forEach((o) => (o.el.style.transform = ""));

    if (commit && d.newIndex !== d.from) {
      list.classList.add("no-anim"); // evita o fade-in de todos os itens ao reordenar
      update(() => moveItem(d.id, d.newIndex));
      requestAnimationFrame(() => list.classList.remove("no-anim"));
      focusInItem(d.id, ".drag-handle");
    }
  }

  list.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && drag) {
      endDrag(false);
      return;
    }

    // Alça de arrasto focada: ↑ / ↓ movem o item
    if (e.target instanceof HTMLButtonElement && e.target.classList.contains("drag-handle")) {
      if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault();
        const id = e.target.closest(".item").dataset.id;
        const from = items.findIndex((i) => i.id === id);
        const to = from + (e.key === "ArrowUp" ? -1 : 1);
        if (to < 0 || to >= items.length) return;
        update(() => moveItem(id, to));
        focusInItem(id, ".drag-handle");
      }
      return;
    }

    if (!(e.target instanceof HTMLInputElement) || !e.target.classList.contains("item-edit")) return;
    if (e.key === "Enter" || e.key === "Escape") {
      e.preventDefault();
      const id = e.target.closest(".item").dataset.id;
      finishEdit(e.target, e.key === "Enter");
      focusInItem(id, ".edit");
    }
  });

  list.addEventListener("focusout", (e) => {
    if (e.target instanceof HTMLInputElement && e.target.classList.contains("item-edit")) {
      finishEdit(e.target, true);
    }
  });

  clearChecked.addEventListener("click", () => {
    update(() => {
      items = items.filter((i) => !i.inCart);
    });
  });

  clearAll.addEventListener("click", () => {
    if (!confirm("Remover todos os itens da lista?")) return;
    update(() => {
      items = [];
    });
  });

  // ---------- Relatório em CSV ----------

  /** Protege o valor de uma célula: aspas, separador e texto que o Excel leria como fórmula. */
  function csvCell(value) {
    let text = String(value ?? "");
    if (/^[=+\-@]/.test(text)) text = `'${text}`;
    return /[";\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  }

  function buildReport() {
    const rows = [["Produto", "Categoria", "Estoque", "Comprar", "No carrinho"]];
    for (const item of items) {
      rows.push([item.name, item.category, item.stock, item.toBuy, item.inCart ? "Sim" : "Não"]);
    }
    // O BOM no início faz o Excel reconhecer os acentos
    return "\uFEFF" + rows.map((row) => row.map(csvCell).join(";")).join("\r\n");
  }

  /** Nome do arquivo com a data local, ex.: relatorio07-12-2026.csv */
  function reportName() {
    return `relatorio${new Date().toLocaleDateString("pt-BR").replaceAll("/", "-")}.csv`;
  }

  /** Usado quando o navegador não oferece a janela "Salvar como". */
  function download(blob, name) {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  async function exportReport() {
    const blob = new Blob([buildReport()], { type: "text/csv;charset=utf-8" });
    const name = reportName();
    if (!window.showSaveFilePicker) {
      download(blob, name);
      return;
    }
    try {
      const file = await window.showSaveFilePicker({
        id: "relatorio", // o navegador lembra a última pasta usada
        suggestedName: name,
        types: [{ description: "CSV", accept: { "text/csv": [".csv"] } }],
      });
      const writer = await file.createWritable();
      await writer.write(blob);
      await writer.close();
    } catch (error) {
      if (error.name !== "AbortError") download(blob, name); // AbortError: o usuário cancelou
    }
  }

  finish.addEventListener("click", exportReport);

  // ---------- Carregar lista de um CSV ----------

  /** Divide o texto CSV em linhas e células, respeitando valores entre aspas. */
  function parseCsv(text) {
    // O Excel pode salvar com ponto e vírgula, tabulação ou vírgula
    const firstLine = text.split("\n", 1)[0];
    const separator = [";", "\t"].find((s) => firstLine.includes(s)) ?? ",";
    const rows = [[""]];
    let quoted = false;
    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      const row = rows[rows.length - 1];
      if (char === '"') {
        if (quoted && text[i + 1] === '"') row[row.length - 1] += text[++i];
        else quoted = !quoted;
      } else if (!quoted && char === separator) {
        row.push("");
      } else if (!quoted && char === "\n") {
        rows.push([""]);
      } else if (quoted || char !== "\r") {
        row[row.length - 1] += char;
      }
    }
    return rows;
  }

  /** Converte o CSV (mesmo formato do relatório) em itens ainda fora do carrinho. */
  function itemsFromCsv(text) {
    const [header, ...rows] = parseCsv(text);
    const columns = header.map((title) => title.trim().toLowerCase());
    if (!columns.includes("produto")) return [];

    const read = (row, column) =>
      (row[columns.indexOf(column)] ?? "").trim().replace(/^'(?=[=+\-@])/, "");

    return rows
      .map((row) => ({
        id: createId(),
        name: read(row, "produto").slice(0, 80),
        category: read(row, "categoria"),
        stock: read(row, "estoque"),
        toBuy: read(row, "comprar"),
        inCart: false,
      }))
      .filter((item) => item.name);
  }

  /** Lê o arquivo em UTF-8 ou, se não for, no padrão do Excel no Windows. */
  async function readText(file) {
    const bytes = await file.arrayBuffer();
    try {
      return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch {
      return new TextDecoder("windows-1252").decode(bytes);
    }
  }

  loadButton.addEventListener("click", () => loadFile.click());

  loadFile.addEventListener("change", async () => {
    const file = loadFile.files[0];
    if (!file) return;
    const loaded = itemsFromCsv(await readText(file));
    loadFile.value = ""; // permite escolher o mesmo arquivo de novo

    if (!loaded.length) {
      alert("Nenhum produto encontrado. A primeira linha do arquivo precisa ter a coluna Produto.");
      return;
    }
    if (items.length && !confirm("Substituir a lista atual pela do arquivo?")) return;
    update(() => {
      items = loaded;
    });
  });

  render();
})();
