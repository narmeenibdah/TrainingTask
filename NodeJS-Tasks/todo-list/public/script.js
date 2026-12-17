
const $ = selector => document.querySelector(selector);

const board = $(".board");
const dialog = $("dialog");

const lists = ["To Do", "Pending", "Completed"];

const labelMeanings = {
    Purple: "Presentations",
    Blue: "Development",
    Green: "Personal",
    Yellow: "Study",
    Orange: "Review",
    Red: "Urgent"
};

const colors = {
    Purple: "#EDE1FA",
    Blue: "#DCEBFA",
    Green: "#DCEFE2",
    Yellow: "#FAEDBC",
    Orange: "#FBE2CF",
    Red: "#F9D9DD"
};

const colorText = {
    Purple: "#69419B",
    Blue: "#285C98",
    Green: "#276749",
    Yellow: "#856019",
    Orange: "#A14D24",
    Red: "#A52D38"
};

const statusStyles = {
    "To Do": ["#73776F", "#EAECE6"],
    Pending: ["#B77945", "#EAECE6"],
    Completed: ["#526B4E", "#EAECE6"]
};

const key = "todo-list.tasks";

let drag = null;
let current = null;
let tasks = loadTasks();


// ==========================================
// DEFAULT TASKS
// ==========================================

if (tasks && !tasks.length && localStorage.getItem(key) === null) {

    const todayDate = today();
    const tomorrow = relativeDate(1);
    const yesterday = relativeDate(-1);

    tasks = [
        {
            ...newTask("Prepare quarterly presentation", "To Do"),
            description: "Build the final slide deck and review key metrics.",
            due: tomorrow,
            labels: [
                { color: "Purple", name: "Presentations" }
            ],
            checklist: [
                { title: "Add revenue chart", done: true },
                { title: "Review final slides", done: false }
            ]
        },
        {
            ...newTask("Finalize dashboard wireframe", "To Do"),
            description: "Resolve review comments and prepare handoff.",
            due: todayDate,
            labels: [
                { color: "Blue", name: "Development" }
            ],
            checklist: [
                { title: "Mobile layout", done: true },
                { title: "Desktop layout", done: false }
            ]
        },
        {
            ...newTask("Review supplier proposal", "Pending"),
            description: "Compare pricing and delivery terms.",
            due: tomorrow,
            labels: [
                { color: "Orange", name: "Review" }
            ],
            checklist: [
                { title: "Open proposal", done: true },
                { title: "Send comments", done: false }
            ]
        },
        {
            ...newTask("Plan team workshop", "Pending"),
            description: "Set agenda and reserve the meeting room.",
            due: yesterday,
            labels: [
                { color: "Green", name: "Personal" }
            ],
            checklist: [
                { title: "Draft agenda", done: true },
                { title: "Invite attendees", done: true },
                { title: "Book room", done: false }
            ]
        },
        {
            ...newTask("Complete JavaScript exercises", "Completed"),
            description: "Practice DOM events and async functions.",
            due: yesterday,
            labels: [
                { color: "Yellow", name: "Study" }
            ],
            checklist: [
                { title: "Exercises", done: true }
            ]
        },
        {
            ...newTask("Submit weekly report", "Completed"),
            description: "Share accomplishments and next-week priorities.",
            due: todayDate,
            labels: [
                { color: "Red", name: "Urgent" }
            ],
            checklist: [
                { title: "Write summary", done: true },
                { title: "Send report", done: true }
            ]
        }
    ];

    localStorage.setItem(key, JSON.stringify(tasks));
}


// ==========================================
// HELPER FUNCTIONS
// ==========================================

function element(tag, text = "", className = "") {

    const node = document.createElement(tag);

    node.textContent = text;
    node.className = className;

    return node;
}


function icon(id) {

    const svg = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "svg"
    );

    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");

    const use = document.createElementNS(
        svg.namespaceURI,
        "use"
    );

    use.setAttribute("href", "#" + id);

    svg.append(use);

    return svg;
}


function newTask(title, list) {

    return {
        id: crypto.randomUUID(),
        title,
        list,
        completed: list === "Completed",
        previous: "To Do",
        description: "",
        labels: [],
        due: "",
        checklist: []
    };
}


// ==========================================
// LOCAL STORAGE
// ==========================================

function loadTasks() {

    try {

        const saved = JSON.parse(
            localStorage.getItem(key) || "[]"
        );

        return saved.map(task => {

            const list = task.list ||
                (task.completed ? "Completed" : "Pending");

            return {
                ...newTask(task.title, list),
                ...task
            };

        });

    } catch {

        $("#error").textContent =
            "Unable to read saved cards. Storage has been left unchanged.";

        return null;
    }
}


function saveTasks() {

    try {

        localStorage.setItem(
            key,
            JSON.stringify(tasks)
        );

        $("#error").textContent = "";

    } catch {

        $("#error").textContent =
            "Unable to save. Check your browser storage before refreshing.";
    }

    render();
}


// ==========================================
// TASK STATUS
// ==========================================

function setList(task, list) {

    if (list === "Completed" && !task.completed) {
        task.previous = task.list;
    }

    task.list = list;
    task.completed = list === "Completed";
}


// ==========================================
// DATE FUNCTIONS
// ==========================================

function relativeDate(offset = 0) {

    const date = new Date();

    date.setDate(date.getDate() + offset);

    return new Date(
        date - date.getTimezoneOffset() * 60000
    ).toISOString().slice(0, 10);
}


function today() {
    return relativeDate();
}


function dueState(task) {

    if (task.completed) {
        return "finished";
    }

    if (task.due < today()) {
        return "overdue";
    }

    if (task.due === today()) {
        return "today";
    }

    return "upcoming";
}


// ==========================================
// SEARCH AND FILTERS
// ==========================================

function matches(task) {

    const query = $("#search").value
        .trim()
        .toLowerCase();

    const searchableText = [
        task.title,
        task.description,
        ...task.labels.map(label =>
            label.name || labelMeanings[label.color] || ""
        )
    ].join(" ").toLowerCase();

    if (!searchableText.includes(query)) {
        return false;
    }

    if (
        $("#status").value &&
        task.list !== $("#status").value
    ) {
        return false;
    }

    if (
        $("#labelFilter").value &&
        !task.labels.some(label =>
            label.color === $("#labelFilter").value
        )
    ) {
        return false;
    }

    switch ($("#dateFilter").value) {

        case "No due date":
            return !task.due;

        case "Has due date":
            return Boolean(task.due);

        case "Today":
            return task.due === today();

        case "Upcoming":
            return Boolean(task.due) &&
                ["today", "upcoming"].includes(dueState(task));

        case "Overdue":
            return Boolean(task.due) &&
                dueState(task) === "overdue";

        default:
            return true;
    }
}


function visibleTasks(list) {

    return tasks.filter(task =>
        task.list === list && matches(task)
    );
}


function clearFilters() {

    $("#filters").reset();
    $("#search").value = "";

    render();
}


// ==========================================
// ADD TASK
// ==========================================

function addTask(task) {

    tasks.push(task);

    if (!matches(task)) {
        clearFilters();
    }

    saveTasks();

    const column = columns[lists.indexOf(task.list)];
    const list = column.querySelector("ul");

    list.scrollTop = list.scrollHeight;

    column.scrollIntoView({
        inline: "nearest",
        block: "nearest"
    });
}


// ==========================================
// CREATE BOARD COLUMNS
// ==========================================

function setupList(name, index) {

    $("#destination").add(new Option(name));
    $("#status").add(new Option(name));

    const section = $("#column")
        .content
        .firstElementChild
        .cloneNode(true);

    section.dataset.list = name;

    section.style.setProperty(
        "--status-color",
        statusStyles[name][0]
    );

    section.style.setProperty(
        "--status-bg",
        statusStyles[name][1]
    );

    section.querySelector("h2").textContent = name;

    section.querySelector("ul")
        .setAttribute("aria-label", name);

    board.append(section);

    const open = section.querySelector(".open");
    const form = section.querySelector("form");
    const input = form.querySelector("textarea");
    const message = form.querySelector("p");
    const menu = section.querySelector(".menu");
    const button = section.querySelector(".menuButton");

    button.setAttribute(
        "aria-label",
        name + " list actions"
    );

    menu.id = "menu" + index;

    button.popoverTargetElement = menu;

    button.onclick = () => {

        const rect = button.getBoundingClientRect();

        menu.style.top = rect.bottom + "px";

        menu.style.left = Math.max(
            6,
            Math.min(innerWidth - 195, rect.right - 185)
        ) + "px";
    };


    // Sort cards alphabetically

    section.querySelector(".sort").onclick = () => {

        menu.hidePopover();

        const sorted = visibleTasks(name).sort(
            (a, b) => a.title.localeCompare(b.title)
        );

        replaceVisible(sorted);
        saveTasks();
    };


    // Open inline card composer

    open.onclick = section.querySelector(".add").onclick = () => {

        menu.hidePopover();

        open.hidden = true;
        form.hidden = false;

        input.focus();
    };


    function cancel() {

        form.reset();

        message.textContent = "";

        form.hidden = true;
        open.hidden = false;

        open.focus();
    }


    form.querySelector('[type="button"]').onclick = cancel;


    input.oninput = () => {
        message.textContent = "";
    };


    input.onkeydown = event => {

        if (event.key === "Escape") {
            cancel();
        }

        if (
            event.key === "Enter" &&
            !event.shiftKey &&
            !event.isComposing
        ) {

            event.preventDefault();
            form.requestSubmit();
        }
    };


    form.onsubmit = event => {

        event.preventDefault();

        const title = input.value.trim();

        if (!title) {

            message.textContent = "Enter a card title.";

            input.focus();

            return;
        }

        addTask(newTask(title, name));

        input.value = "";
        input.focus();
    };

    return section;
}


// ==========================================
// CREATE TASK CARDS
// ==========================================

function createCard(task) {

    const row = $("#card")
        .content
        .firstElementChild
        .cloneNode(true);

    row.dataset.id = task.id;

    row.classList.toggle("done", task.completed);

    row.querySelector(".name").textContent = task.title;


    // Colored task labels

    for (const label of task.labels) {

        const badge = element(
            "span",
            label.name ||
            labelMeanings[label.color] ||
            label.color,
            "task-label"
        );

        badge.style.setProperty(
            "--color",
            colors[label.color] || "#F1F5F9"
        );

        badge.style.setProperty(
            "--label-text",
            colorText[label.color] || "#334155"
        );

        row.querySelector(".tags").append(badge);
    }


    // Task description

    const meta = row.querySelector(".meta");

    if (task.description) {

        const description = element(
            "p",
            task.description,
            "card-description"
        );

        meta.before(description);
    }


    // Card metadata

    function indicator(symbol, text, hint, style = "") {

        const badge = element("span", text, style);

        badge.title = hint;

        badge.prepend(icon(symbol));

        meta.append(badge);
    }


    // Due date

    if (task.due) {

        const state = dueState(task);

        const date = new Date(task.due + "T12:00:00");

        indicator(
            "calendar",
            date.toLocaleDateString("en-US", {
                month: "short",
                day: "numeric"
            }),
            state + " · " + task.due,
            state
        );
    }


    // Description indicator

    if (task.description) {

        indicator(
            "lines",
            "",
            "Has description"
        );
    }


    // Checklist indicator

    if (task.checklist.length) {

        const done = task.checklist.filter(
            item => item.done
        ).length;

        indicator(
            "checks",
            done + "/" + task.checklist.length,
            "Checklist progress",
            done === task.checklist.length
                ? "checklist-finished"
                : "checklist-progress"
        );
    }


    // Complete task checkbox

    const checkbox = row.querySelector("input");

    checkbox.checked = task.completed;

    checkbox.setAttribute(
        "aria-label",
        "Complete " + task.title
    );

    checkbox.onchange = () => {

        moveCard(
            task,
            checkbox.checked
                ? "Completed"
                : task.previous || "To Do",
            tasks.length,
            true
        );
    };


    // Drag and drop

    row.onpointerdown = event => {

        startPointer(event, row, task);
    };


    // Open card details

    row.onclick = event => {

        if (!event.target.closest("input")) {
            openDetails(task);
        }
    };


    // Keyboard accessibility

    row.onkeydown = event => {

        if (event.target !== row) {
            return;
        }

        if (event.key === "Enter" || event.key === " ") {

            event.preventDefault();

            openDetails(task);

        } else {

            moveByKey(event, task);
        }
    };

    return row;
}


// ==========================================
// RENDER BOARD
// ==========================================

function render() {

    if (!tasks) {
        return;
    }

    refreshSidebar();

    finishDrag();

    const active = Boolean(
        $("#status").value ||
        $("#labelFilter").value ||
        $("#dateFilter").value ||
        $("#search").value
    );

    $("#reset").hidden = !active;

    $("#filterButton").classList.toggle(
        "active",
        active
    );

    for (const column of columns) {

        const visible = visibleTasks(
            column.dataset.list
        );

        column.querySelector("ul").replaceChildren(
            ...visible.map(createCard)
        );

        column.querySelector(".count").textContent =
            visible.length;

        const empty = column.querySelector(".empty");

        empty.hidden = visible.length > 0;

        empty.textContent = active
            ? "No matching cards"
            : "No tasks yet";
    }
}


// ==========================================
// REORDER TASKS
// ==========================================

function replaceVisible(ordered) {

    const slots = new Set(ordered);

    let index = 0;

    tasks = tasks.map(task =>
        slots.has(task)
            ? ordered[index++]
            : task
    );
}


function moveCard(task, list, index, focus = false) {

    const visible = visibleTasks(list);

    if (task.list === list) {

        const oldIndex = visible.indexOf(task);

        if (oldIndex !== -1) {

            visible.splice(oldIndex, 1);
            visible.splice(index, 0, task);

            replaceVisible(visible);
        }

    } else {

        tasks.splice(tasks.indexOf(task), 1);

        setList(task, list);

        const before = visible[index];
        const last = visible.at(-1);

        const end = last
            ? tasks.indexOf(last) + 1
            : tasks.length;

        tasks.splice(
            before ? tasks.indexOf(before) : end,
            0,
            task
        );
    }

    saveTasks();

    if (focus) {

        const row = Array.from(
            board.querySelectorAll("li")
        ).find(card =>
            card.dataset.id === String(task.id)
        );

        (row || $("#filterButton")).focus();
    }
}


// ==========================================
// KEYBOARD TASK MOVEMENT
// ==========================================

function moveByKey(event, task) {

    if (
        !event.altKey ||
        !event.key.startsWith("Arrow")
    ) {
        return;
    }

    event.preventDefault();

    const visible = visibleTasks(task.list);
    const index = visible.indexOf(task);

    const step = [
        "ArrowLeft",
        "ArrowUp"
    ].includes(event.key) ? -1 : 1;

    if (
        event.key === "ArrowUp" ||
        event.key === "ArrowDown"
    ) {

        if (visible[index + step]) {

            moveCard(
                task,
                task.list,
                index + step,
                true
            );
        }

    } else {

        const list = lists[
            lists.indexOf(task.list) + step
        ];

        if (list) {

            moveCard(task, list, index, true);
        }
    }
}


// ==========================================
// DRAG AND DROP
// ==========================================

function startPointer(event, row, task) {

    if (
        drag ||
        !event.isPrimary ||
        event.button !== 0 ||
        event.target.closest("button, input")
    ) {
        return;
    }

    const rect = row.getBoundingClientRect();

    drag = {
        row,
        task,
        rect,
        id: event.pointerId,
        startX: event.clientX,
        startY: event.clientY
    };
}


function liftCard() {

    board.setPointerCapture(drag.id);

    const { row, rect } = drag;

    drag.preview = row.cloneNode(true);

    drag.preview.classList.add("preview");

    drag.preview.inert = true;

    drag.preview.style.width = rect.width + "px";

    document.body.append(drag.preview);

    drag.gap = element("li", "", "gap");

    drag.gap.style.height = rect.height + "px";

    row.before(drag.gap);

    row.hidden = true;

    document.body.classList.add("moving");

    drag.frame = requestAnimationFrame(scrollDuringDrag);
}


function positionGap() {

    const { x, y, gap, row } = drag;

    const target = document
        .elementFromPoint(x, y)
        ?.closest(".board section");

    for (const column of columns) {

        column.classList.toggle(
            "target",
            column === target
        );
    }

    drag.target = target;

    if (!target) {
        return;
    }

    const list = target.querySelector("ul");

    const cards = Array.from(list.children).filter(
        card => card !== gap && card !== row
    );

    const before = cards.find(card => {

        const rect = card.getBoundingClientRect();

        return y < rect.top + rect.height / 2;
    });

    drag.index = before
        ? cards.indexOf(before)
        : cards.length;

    if (
        gap.parentNode === list &&
        gap.nextElementSibling === (before || null)
    ) {
        return;
    }

    const rows = Array.from(
        board.querySelectorAll(
            "li:not(.gap):not([hidden])"
        )
    );

    const tops = rows.map(
        card => card.getBoundingClientRect().top
    );

    list.insertBefore(gap, before || null);

    if (
        matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
        return;
    }

    rows.forEach((card, i) => {

        const shift = tops[i] -
            card.getBoundingClientRect().top;

        if (shift) {

            card.animate(
                [
                    {
                        transform: `translateY(${shift}px)`
                    },
                    {
                        transform: "none"
                    }
                ],
                {
                    duration: 150,
                    easing: "ease-out"
                }
            );
        }
    });
}


function scrollDuringDrag() {

    if (!drag) {
        return;
    }

    const { x, y, target } = drag;

    const boardRect = board.getBoundingClientRect();

    const dx = x < boardRect.left + 42
        ? -9
        : x > boardRect.right - 42
            ? 9
            : 0;

    if (dx) {
        board.scrollLeft += dx;
    }

    let dy = 0;

    if (target) {

        const list = target.querySelector("ul");
        const rect = list.getBoundingClientRect();

        dy = y < rect.top + 25
            ? -7
            : y > rect.bottom - 25
                ? 7
                : 0;

        list.scrollTop += dy;
    }

    if (dx || dy) {
        positionGap();
    }

    drag.frame = requestAnimationFrame(scrollDuringDrag);
}


window.addEventListener("pointermove", event => {

    if (!drag || drag.id !== event.pointerId) {
        return;
    }

    drag.x = event.clientX;
    drag.y = event.clientY;

    const dx = drag.x - drag.startX;
    const dy = drag.y - drag.startY;

    if (!drag.preview) {

        if (Math.hypot(dx, dy) < 6) {
            return;
        }

        liftCard();
    }

    const left = drag.rect.left + dx;
    const top = drag.rect.top + dy;

    drag.preview.style.transform =
        `translate3d(${left}px, ${top}px, 0) rotate(2deg)`;

    positionGap();
});


function finishDrag(drop = false) {

    if (!drag) {
        return;
    }

    const activeDrag = drag;

    drag = null;

    if (!activeDrag.preview) {
        return;
    }

    if (board.hasPointerCapture(activeDrag.id)) {

        board.releasePointerCapture(activeDrag.id);
    }

    cancelAnimationFrame(activeDrag.frame);

    activeDrag.preview.remove();
    activeDrag.gap.remove();

    activeDrag.row.hidden = false;

    document.body.classList.remove("moving");

    for (const column of columns) {
        column.classList.remove("target");
    }

    if (drop && activeDrag.target) {

        moveCard(
            activeDrag.task,
            activeDrag.target.dataset.list,
            activeDrag.index
        );
    }
}


window.addEventListener("pointerup", event => {

    if (event.pointerId === drag?.id) {
        finishDrag(true);
    }
});


window.addEventListener("pointercancel", event => {

    if (event.pointerId === drag?.id) {
        finishDrag();
    }
});


board.onlostpointercapture = event => {

    if (
        event.target === board &&
        event.pointerId === drag?.id
    ) {
        finishDrag();
    }
};


window.addEventListener("blur", () => {

    finishDrag();
});


document.addEventListener("keydown", event => {

    if (event.key === "Escape") {
        finishDrag();
    }
});


// ==========================================
// CHECKLIST
// ==========================================

function updateProgress() {

    const total = $("#items").children.length;

    const done = $("#items")
        .querySelectorAll(":checked").length;

    $("#progress").textContent =
        done + "/" + total + " completed";

    const bar = dialog.querySelector("progress");

    bar.max = total || 1;
    bar.value = done;
}


function addItem(title, done = false) {

    const line = element("div", "", "line");

    const checkbox = element("input");

    checkbox.type = "checkbox";
    checkbox.checked = done;

    checkbox.setAttribute(
        "aria-label",
        "Complete checklist item"
    );

    checkbox.onchange = updateProgress;

    const input = element("input");

    input.value = title;
    input.required = true;
    input.pattern = ".*\\S.*";

    input.setAttribute(
        "aria-label",
        "Checklist item"
    );

    const remove = element("button");

    remove.type = "button";

    remove.setAttribute(
        "aria-label",
        "Delete checklist item"
    );

    remove.append(icon("cross"));

    remove.onclick = () => {

        line.remove();

        updateProgress();
    };

    line.append(
        checkbox,
        input,
        remove
    );

    $("#items").append(line);

    updateProgress();
}


// ==========================================
// TASK LABELS
// ==========================================

function addLabelOption(color) {

    $("#labelFilter").add(
        new Option(
            color + " · " + labelMeanings[color],
            color
        )
    );

    const line = element("div", "", "label-row");
    line.setAttribute("role", "checkbox");
    line.setAttribute("tabindex", "0");

    line.style.setProperty(
        "--color",
        colors[color]
    );

    line.style.setProperty(
        "--label-text",
        colorText[color]
    );

    const toggle = element("input");

    toggle.type = "checkbox";
    toggle.value = color;

    toggle.setAttribute(
        "aria-label",
        color
    );

    const square = element("span", "", "label-square");
    const name = element("span", labelMeanings[color], "label-name");

    const edit = element("button", "Edit", "label-edit");
    edit.type = "button";
    edit.setAttribute("aria-label", "Edit " + labelMeanings[color] + " label name");

    const customName = element("input");

    customName.type = "text";
    customName.placeholder = labelMeanings[color];

    customName.setAttribute(
        "aria-label",
        color + " label name"
    );

    customName.oninput = () => {
        toggle.checked = true;
        name.textContent = customName.value.trim() || labelMeanings[color];
    };

    edit.onclick = event => {
        event.preventDefault();
        line.classList.add("editing");
        customName.value = name.dataset.custom || name.textContent;
        customName.hidden = false;
        name.hidden = true;
        customName.focus();
        customName.select();
    };

    customName.onblur = () => {
        name.dataset.custom = customName.value.trim();
        name.textContent = customName.value.trim() || labelMeanings[color];
        line.classList.remove("editing");
        customName.hidden = true;
        name.hidden = false;
    };

    customName.hidden = true;
    line.append(toggle, square, name, customName, edit);

    line.onclick = event => {
        if (event.target === edit || event.target === customName) return;
        toggle.checked = !toggle.checked;
        line.classList.toggle("selected", toggle.checked);
    };

    toggle.onclick = event => event.stopPropagation();
    toggle.onchange = () => {
        line.classList.toggle("selected", toggle.checked);
        line.setAttribute("aria-checked", String(toggle.checked));
    };
    line.onkeydown = event => {
        if (event.target !== line) return;
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            toggle.checked = !toggle.checked;
            toggle.dispatchEvent(new Event("change"));
        }
    };

    $("#colors").append(line);
}


// ==========================================
// OPEN TASK DETAILS
// ==========================================

function openDetails(task = null) {

    current = task;

    const draft = task || newTask("", "To Do");

    $("#heading").textContent = task
        ? "Task details · " + task.list
        : "Create Task";
    const statusMark = dialog.querySelector(".status-mark");
    if (statusMark) {
        statusMark.style.background =
            statusStyles[draft.list]?.[0] || "#73776F";
    }

    $("#destinationLabel").textContent = task
        ? "Move card to"
        : "Status";

    $("#save").replaceChildren(
        icon(task ? "check" : "plus"),
        document.createTextNode(
            task ? "Save changes" : "Create Task"
        )
    );

    $("#duplicate").hidden = !task;
    $("#delete").hidden = !task;

    $("#title").value = draft.title;

    $("#title").setCustomValidity("");

    $("#description").value = draft.description;

    $("#due").value = draft.due;

    $("#destination").value = draft.list;

    $("#items").replaceChildren();

    $("#newItem").value = "";

    for (const item of draft.checklist) {

        addItem(item.title, item.done);
    }

    updateProgress();

    for (const line of $("#colors").children) {
        const toggle = line.querySelector('input[type="checkbox"]');
        const name = line.querySelector(".label-name");
        const customName = line.querySelector('input[type="text"]');

        const label = draft.labels.find(
            label => label.color === toggle.value
        );

        toggle.checked = Boolean(label);
        line.setAttribute("aria-checked", String(toggle.checked));
        line.classList.toggle("selected", toggle.checked);
        name.dataset.custom = label?.name || "";
        name.textContent = label?.name || labelMeanings[toggle.value];
        customName.value = label?.name || "";
        customName.hidden = true;
        name.hidden = false;
        line.classList.remove("editing");
    }

    dialog.showModal();

    dialog.scrollTop = 0;

    $("#title").focus();
}


// ==========================================
// DIALOG EVENTS
// ==========================================

$("#title").oninput = () => {

    $("#title").setCustomValidity("");
};


$("#removeDate").onclick = () => {

    $("#due").value = "";
};


$("#addItem").onclick = () => {

    const input = $("#newItem");

    if (input.value.trim()) {

        addItem(input.value.trim());
    }

    input.value = "";

    input.focus();
};


$("#details").onkeydown = event => {

    if (
        event.key === "Enter" &&
        event.target.tagName === "INPUT" &&
        !event.isComposing
    ) {

        event.preventDefault();

        if (event.target === $("#newItem")) {

            $("#addItem").click();
        }
    }
};


// ==========================================
// SAVE TASK DETAILS
// ==========================================

function saveDetails(duplicate = false) {

    const title = $("#title").value.trim();

    if (!title) {

        $("#title").setCustomValidity(
            "Enter a card title."
        );
    }

    if (!$("#details").reportValidity()) {
        return;
    }

    const list = $("#destination").value;

    const task = current
        ? { ...current }
        : newTask(title, list);

    if (duplicate) {

        task.id = crypto.randomUUID();
    }

    task.title = title;

    task.description = $("#description")
        .value
        .trim();

    task.due = $("#due").value;

    task.labels = [];

    for (const line of $("#colors").children) {
        const toggle = line.querySelector('input[type="checkbox"]');
        const name = line.querySelector(".label-name");
        const customName = line.querySelector('input[type="text"]');
        const labelName = customName.value.trim() || name.dataset.custom || name.textContent.trim();

        if (toggle.checked) {

            task.labels.push({
                color: toggle.value,
                name: labelName
            });
        }
    }

    task.checklist = [];

    for (const line of $("#items").children) {

        const [toggle, input] = line.children;

        task.checklist.push({
            done: toggle.checked,
            title: input.value.trim()
        });
    }

    const extra = $("#newItem").value.trim();

    if (extra) {

        task.checklist.push({
            done: false,
            title: extra
        });
    }

    setList(task, list);

    dialog.close();

    if (!current || duplicate) {

        addTask(task);

    } else if (current.list !== list) {

        tasks.splice(tasks.indexOf(current), 1);

        tasks.push(task);

        saveTasks();

    } else {

        tasks[tasks.indexOf(current)] = task;

        saveTasks();
    }
}


// ==========================================
// SAVE, DUPLICATE AND DELETE
// ==========================================

$("#details").onsubmit = event => {

    event.preventDefault();

    saveDetails(false);
};


$("#duplicate").onclick = () => {

    saveDetails(true);
};


$("#delete").onclick = () => {

    if (!current) {
        return;
    }

    if (!confirm("Delete this task and its checklist?")) {
        return;
    }

    tasks.splice(tasks.indexOf(current), 1);

    dialog.close();

    saveTasks();
};


$("#close").onclick = () => {

    dialog.close();
};


dialog.onclick = event => {

    if (event.target === dialog) {

        dialog.close();
    }
};


// ==========================================
// SIDEBAR AND BOARD PROGRESS
// ==========================================

function refreshSidebar() {

    const done = tasks.filter(
        task => task.completed
    ).length;

    const percent = tasks.length
        ? Math.round(100 * done / tasks.length)
        : 0;

    $("#overall").value = percent;
    const ring = $("#overallRing");
    if (ring) {
        const circumference = 2 * Math.PI * 29;
        ring.style.strokeDasharray = String(circumference);
        ring.style.strokeDashoffset = String(circumference * (1 - percent / 100));
    }

    $("#percentDone").textContent =
        percent + "%";
    $("#totalCount").textContent = tasks.length;
    $("#todoCount").textContent = tasks.filter(task => task.list === "To Do").length;
    $("#pendingCount").textContent = tasks.filter(task => task.list === "Pending").length;
    $("#completedCount").textContent = done;
    if ($("#labelQuick")) {
        $("#labelQuick").value = $("#labelFilter").value || "";
    }

    const date = today();


    // Navigation counters

    for (const control of document.querySelectorAll("[data-view]")) {

        const view = control.dataset.view;

        let count = tasks.length;

        if (view === "Today") {

            count = tasks.filter(
                task => task.due === date
            ).length;
        }

        if (view === "Upcoming") {

            count = tasks.filter(
                task => !task.completed &&
                    task.due >= date
            ).length;
        }

        if (view === "Overdue") {

            count = tasks.filter(
                task => !task.completed &&
                    task.due &&
                    task.due < date
            ).length;
        }

        const counter = control.querySelector("span");

        if (counter) {

            counter.textContent = count;
        }

        const selected =
            view === $("#dateFilter").value &&
            !$("#labelFilter").value;

        control.setAttribute(
            "aria-current",
            String(selected)
        );

        control.classList.toggle(
            "active",
            selected
        );
    }


    // Label counters

    for (const control of $("#sideLabels").children) {

        const color = control.dataset.color;

        const matching = tasks.filter(task =>
            task.labels.some(
                label => label.color === color
            )
        );

        const names = new Set();

        for (const task of matching) {

            const label = task.labels.find(
                item => item.color === color
            );

            names.add(
                label.name || labelMeanings[color]
            );
        }

        const meaning = names.size
            ? [...names].join(" · ")
            : labelMeanings[color];

        control.querySelector("small").textContent =
            meaning;

        control.title = meaning;

        control.setAttribute(
            "aria-label",
            meaning
        );

        control.querySelector("span").textContent =
            matching.length;

        const option = $("#labelFilter").querySelector(
            'option[value="' + color + '"]'
        );

        option.textContent = color + " · " + meaning;
        const quick = $("#labelQuick").querySelector(
            'option[value="' + color + '"]'
        );
        if (quick) quick.textContent = meaning + " (" + matching.length + ")";

        const selected =
            $("#labelFilter").value === color;

        control.setAttribute(
            "aria-current",
            String(selected)
        );

        control.classList.toggle(
            "active",
            selected
        );
    }
}


// ==========================================
// NAVIGATION EVENTS
// ==========================================

for (const control of document.querySelectorAll("[data-view]")) {

    control.onclick = () => {

        $("#filters").reset();

        $("#search").value = "";

        $("#dateFilter").value =
            control.dataset.view;

        render();
    };
}


// ==========================================
// CREATE SIDEBAR LABELS
// ==========================================

for (const color of Object.keys(colors)) {

    const control = element(
        "button",
        "",
        "shortcut"
    );

    control.type = "button";

    const caption = element(
        "div",
        "",
        "label-caption"
    );

    caption.append(
        element("small", labelMeanings[color])
    );

    control.append(caption);

    control.dataset.color = color;

    control.style.setProperty(
        "--dot",
        colorText[color]
    );

    control.style.setProperty(
        "--label-bg",
        colors[color]
    );

    control.append(element("span"));

    control.onclick = () => {

        $("#labelFilter").value =
            $("#labelFilter").value === color
                ? ""
                : color;

        render();
    };

    $("#sideLabels").append(control);
    $("#labelQuick").add(
        new Option(labelMeanings[color] + " (0)", color)
    );
}

$("#labelQuick").onchange = () => {
    $("#labelFilter").value = $("#labelQuick").value;
    render();
};

// ==========================================
// INITIALIZE APPLICATION
// ==========================================

const columns = lists.map(setupList);

Object.keys(colors).forEach(addLabelOption);


$("#create").onclick = () => {

    openDetails();
};


$("#search").oninput = render;

$("#filters").onchange = render;

$("#reset").onclick = clearFilters;

$("#clear").onclick = clearFilters;


// ==========================================
// COLLAPSIBLE SIDEBAR
// ==========================================

const toggleSide = $("#toggleSide");

if (toggleSide) {

    toggleSide.onclick = () => {

        const compact = document.body.classList.toggle(
            "compact"
        );

        toggleSide.setAttribute(
            "aria-expanded",
            String(!compact)
        );

        toggleSide.querySelector("span").textContent =
            compact
                ? "Expand sidebar"
                : "Collapse sidebar";

        if (tasks) {

            refreshSidebar();
        }
    };
}


// ==========================================
// FIRST RENDER
// ==========================================

if (tasks) {

    render();

} else {

    board.inert = true;

    document.querySelectorAll("nav").forEach(nav => {

        nav.inert = true;
    });
}
