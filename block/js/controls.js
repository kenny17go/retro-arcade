class Controls {
  constructor(game) {
    this.game = game;
    this.handleKeyDown = this.handleKeyDown.bind(this);
  }

  bind() {
    window.addEventListener("keydown", this.handleKeyDown);
  }

  handleKeyDown(event) {
    if (
      event.target &&
      ["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(event.target.tagName)
    ) {
      if (event.key.toLowerCase() !== "escape") return;
    }

    const key = event.key.toLowerCase();

    const handledKeys = [
      "arrowleft",
      "arrowright",
      "arrowdown",
      "arrowup",
      " ",
      "x",
      "z",
      "c",
      "shift",
      "p",
      "r"
    ];

    if (handledKeys.includes(key)) {
      event.preventDefault();
    }

    switch (key) {
      case "arrowleft":
        this.game.move(-1);
        break;

      case "arrowright":
        this.game.move(1);
        break;

      case "arrowdown":
        this.game.softDrop(true);
        break;

      case "arrowup":
      case "x":
        this.game.rotate(1);
        break;

      case "z":
        this.game.rotate(-1);
        break;

      case " ":
        this.game.hardDrop();
        break;

      case "c":
      case "shift":
        this.game.hold();
        break;

      case "p":
        this.game.togglePause();
        break;

      case "r":
        this.game.restart();
        break;
    }
  }
}
