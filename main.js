document.addEventListener("DOMContentLoaded", () => {

  const STORAGE_KEY = "trello-final";

  class Store {
    static save(data) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }
    static get() {
      return JSON.parse(localStorage.getItem(STORAGE_KEY));
    }
  }

  class Card {
    constructor(title, description = "", dueDate = "", id = crypto.randomUUID()) {
      this.id = id;
      this.title = title;
      this.description = description;
      this.dueDate = dueDate;
    }
  }

  class List {
    constructor(name, id = crypto.randomUUID()) {
      this.id = id;
      this.name = name;
      this.cards = [];
    }
  }

  class Board {
    constructor(name, id = crypto.randomUUID()) {
      this.id = id;
      this.name = name;
      this.lists = [];
    }
  }

  class App {
    constructor() {
      const saved = Store.get();

      if (saved) {
        this.boards = saved.boards;
        this.selectedBoard = saved.selectedBoard;
      } else {
        this.boards = [new Board("Default Board")];
        this.selectedBoard = 0;
        this.save();
      }

      this.init();
    }

    save() {
      Store.save({
        boards: this.boards,
        selectedBoard: this.selectedBoard
      });
    }

    init() {
      this.renderBoards();
      this.renderBoard();
      this.setupEvents();
    }

    renderBoards() {
      const container = document.getElementById("boards-container");
      container.innerHTML = "";

      this.boards.forEach((board, index) => {

        const li = document.createElement("li");
        li.className = "board";
        if (index === this.selectedBoard) li.classList.add("active");

        const name = document.createElement("span");
        name.textContent = board.name;
        name.onclick = () => {
          this.selectedBoard = index;
          this.save();
          this.renderBoards();
          this.renderBoard();
        };

        const delBtn = document.createElement("button");
        delBtn.textContent = "✖";
        delBtn.onclick = (e) => {
          e.stopPropagation();
          if (!confirm("Delete board?")) return;

          this.boards.splice(index, 1);
          this.selectedBoard = 0;

          if (!this.boards.length) {
            this.boards.push(new Board("Default Board"));
          }

          this.save();
          this.renderBoards();
          this.renderBoard();
        };

        li.append(name, delBtn);
        container.appendChild(li);
      });
    }

    renderBoard() {
      const container = document.querySelector(".list-container");
      container.innerHTML = "";

      const board = this.boards[this.selectedBoard];

      board.lists.forEach(list => {

        const listEl = document.createElement("div");
        listEl.className = "list";

        const header = document.createElement("div");
        header.className = "list-header";

        const title = document.createElement("h3");
        title.textContent = list.name;

        const delListBtn = document.createElement("button");
        delListBtn.textContent = "✖";
        delListBtn.onclick = () => {
          if (!confirm("Delete list?")) return;
          board.lists = board.lists.filter(l => l.id !== list.id);
          this.save();
          this.renderBoard();
        };

        header.append(title, delListBtn);
        listEl.appendChild(header);

        list.cards.forEach(card => {

          const cardEl = document.createElement("div");
          cardEl.className = "card";
          cardEl.draggable = true;

          const title = document.createElement("div");
          title.className = "card-title";
          title.textContent = card.title;

          cardEl.appendChild(title);

          if (card.description) {
            const desc = document.createElement("div");
            desc.className = "card-description";
            desc.textContent = card.description;
            cardEl.appendChild(desc);
          }

          if (card.dueDate) {
            const due = document.createElement("div");
            due.className = "card-due";
            due.textContent = "Due: " + card.dueDate;

            const today = new Date();
            const dueDate = new Date(card.dueDate);
            if (dueDate < today) {
              due.classList.add("expired");
            }

            cardEl.appendChild(due);
          }

          const footer = document.createElement("div");
          footer.className = "card-footer";

          const delCardBtn = document.createElement("button");
          delCardBtn.textContent = "✖";
          delCardBtn.onclick = () => {
            if (!confirm("Delete card?")) return;
            list.cards = list.cards.filter(c => c.id !== card.id);
            this.save();
            this.renderBoard();
          };

          footer.appendChild(delCardBtn);
          cardEl.appendChild(footer);

          cardEl.addEventListener("dragstart", e => {
            cardEl.classList.add("dragging");
            e.dataTransfer.setData("cardId", card.id);
            e.dataTransfer.setData("listId", list.id);
          });

          cardEl.addEventListener("dragend", () => {
            cardEl.classList.remove("dragging");
          });

          listEl.appendChild(cardEl);
        });

        const addCardBtn = document.createElement("button");
        addCardBtn.className = "add-card-btn";
        addCardBtn.textContent = "+ Add Card";
        addCardBtn.onclick = () => this.openCardDialog(list.id);

        listEl.appendChild(addCardBtn);

        listEl.addEventListener("dragover", e => e.preventDefault());

        listEl.addEventListener("drop", e => {
          e.preventDefault();

          const cardId = e.dataTransfer.getData("cardId");
          const sourceListId = e.dataTransfer.getData("listId");

          if (sourceListId === list.id) return;

          const sourceList = board.lists.find(l => l.id === sourceListId);
          const targetList = board.lists.find(l => l.id === list.id);

          const cardIndex = sourceList.cards.findIndex(c => c.id === cardId);
          const [movedCard] = sourceList.cards.splice(cardIndex, 1);

          targetList.cards.push(movedCard);

          this.save();
          this.renderBoard();
        });

        container.appendChild(listEl);
      });

      const addListWrapper = document.createElement("div");
      addListWrapper.className = "add-list-wrapper";

      const addListBtn = document.createElement("button");
      addListBtn.textContent = "+ Add List";
      addListBtn.onclick = () => {
        const name = prompt("List name?");
        if (!name) return;
        board.lists.push(new List(name));
        this.save();
        this.renderBoard();
      };

      addListWrapper.appendChild(addListBtn);
      container.appendChild(addListWrapper);
    }

    openCardDialog(listId) {
      const dialog = document.getElementById("card-dialog");
      const form = document.getElementById("card-form");
      dialog.classList.remove("hidden");
      form.dataset.listId = listId;
    }

    setupEvents() {
      document.getElementById("btn-new-board").onclick = () => {
        const name = prompt("Board name?");
        if (!name) return;
        this.boards.push(new Board(name));
        this.selectedBoard = this.boards.length - 1;
        this.save();
        this.renderBoards();
        this.renderBoard();
      };

      const dialog = document.getElementById("card-dialog");
      const form = document.getElementById("card-form");

      form.addEventListener("submit", e => {
        e.preventDefault();

        const data = new FormData(form);
        const title = data.get("title");
        const description = data.get("description");
        const dueDate = data.get("dueDate");
        const listId = form.dataset.listId;

        const board = this.boards[this.selectedBoard];
        const list = board.lists.find(l => l.id === listId);

        list.cards.push(new Card(title, description, dueDate));

        this.save();
        this.renderBoard();

        form.reset();
        dialog.classList.add("hidden");
      });

      form.addEventListener("reset", () => {
        dialog.classList.add("hidden");
      });
    }
  }

  new App();
});
