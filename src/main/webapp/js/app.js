const game = new Chess();
var openings = [];
var openingsLoaded = false;

// ── History tracking ──────────────────────────────────────────────────────────
// We keep a flat list of FEN snapshots and SAN moves so we can scrub freely.
var fenHistory  = [ game.fen() ];   // fenHistory[0] = starting position
var moveHistory = [];               // moveHistory[i] = SAN that led to fenHistory[i+1]
var currentIndex = 0;               // which position we're viewing right now

// LOAD ECO ────────────────────────────────────────────────────────────────────
fetch("eco.json")
  .then(function(res) { return res.json(); })
  .then(function(data) {
    openings = data;
    openingsLoaded = true;
    document.getElementById("opening").innerText = "Start position";
  })
  .catch(function() {
    document.getElementById("opening").innerText = "No ECO loaded";
  });

// BOARD ───────────────────────────────────────────────────────────────────────
const board = Chessboard('board', {
  draggable: true,
  position: 'start',
  pieceTheme: 'https://chessboardjs.com/img/chesspieces/wikipedia/{piece}.png',
  moveSpeed: 'fast',        // smooth animation speed (matches Lichess feel)
  snapbackSpeed: 200,
  snapSpeed: 80,
  onDrop: onDrop,
  onSnapEnd: function() {
    board.position(game.fen(), false); // sync without re-animating
  }
});

// MOVE (human drag) ───────────────────────────────────────────────────────────
function onDrop(source, target) {
  // If we're not at the tip, don't allow branching (simple linear history)
  if (currentIndex < fenHistory.length - 1) {
    // Truncate future
    fenHistory  = fenHistory.slice(0, currentIndex + 1);
    moveHistory = moveHistory.slice(0, currentIndex);
    // Rebuild game state from current FEN
    game.load(fenHistory[currentIndex]);
  }

  var move = game.move({
    from: source,
    to: target,
    promotion: 'q'
  });

  if (move === null) return 'snapback';

  // Record
  fenHistory.push(game.fen());
  moveHistory.push(move.san);
  currentIndex = fenHistory.length - 1;

  updateNavButtons();
  renderMoveList();
  updateExplorer();
}

// NAVIGATE ────────────────────────────────────────────────────────────────────
function goBack() {
  if (currentIndex <= 0) return;
  currentIndex--;
  jumpTo(currentIndex);
}

function goForward() {
  if (currentIndex >= fenHistory.length - 1) return;
  currentIndex++;
  jumpTo(currentIndex);
}

function jumpTo(index) {
  var targetFen = fenHistory[index];
  var prevFen   = board.fen();      // current visual state

  // Use chessboard.js animated position so pieces glide smoothly
  board.position(targetFen, true);  // true = animate

  // Keep game object in sync
  game.load(targetFen);

  updateNavButtons();
  renderMoveList();
  updateOpeningDisplay();
  updateEngineDisplay();
}

// NAV BUTTON STATE ────────────────────────────────────────────────────────────
function updateNavButtons() {
  var btnBack    = document.getElementById("btnBack");
  var btnForward = document.getElementById("btnForward");

  if (btnBack) {
    btnBack.disabled = (currentIndex <= 0);
    btnBack.classList.toggle("disabled", currentIndex <= 0);
  }
  if (btnForward) {
    btnForward.disabled = (currentIndex >= fenHistory.length - 1);
    btnForward.classList.toggle("disabled", currentIndex >= fenHistory.length - 1);
  }
}

// MOVE LIST ───────────────────────────────────────────────────────────────────
function renderMoveList() {
  var movesDiv = document.getElementById("moves");
  movesDiv.innerHTML = "";

  for (var i = 0; i < moveHistory.length; i += 2) {
    var moveNum = Math.floor(i / 2) + 1;
    var white   = moveHistory[i]     || "";
    var black   = moveHistory[i + 1] || "";

    var row = document.createElement("div");
    row.className = "move-row";

    var numSpan = document.createElement("span");
    numSpan.className = "move-num";
    numSpan.innerText = moveNum + ".";

    var wSpan = document.createElement("span");
    wSpan.className = "move-san" + (currentIndex === i + 1 ? " active" : "");
    wSpan.innerText = white;
    wSpan.dataset.index = i + 1;
    wSpan.onclick = function() { currentIndex = parseInt(this.dataset.index); jumpTo(currentIndex); };

    row.appendChild(numSpan);
    row.appendChild(wSpan);

    if (black) {
      var bSpan = document.createElement("span");
      bSpan.className = "move-san" + (currentIndex === i + 2 ? " active" : "");
      bSpan.innerText = black;
      bSpan.dataset.index = i + 2;
      bSpan.onclick = function() { currentIndex = parseInt(this.dataset.index); jumpTo(currentIndex); };
      row.appendChild(bSpan);
    }

    movesDiv.appendChild(row);
  }

  // Scroll active move into view
  var active = movesDiv.querySelector(".move-san.active");
  if (active) active.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

// ENGINE ──────────────────────────────────────────────────────────────────────
function updateExplorer() {
  var fen = encodeURIComponent(game.fen());

  fetch("http://localhost:8080/chess-api/eval?fen=" + fen)
    .then(function(res) { return res.json(); })
    .then(function(data) {
      if (data.bestMove) {
        var move = game.move({
          from: data.bestMove.substring(0, 2),
          to:   data.bestMove.substring(2, 4),
          promotion: 'q'
        });
        document.getElementById("bestMove").innerText =
          move ? move.san : data.bestMove;
        game.undo();
      }

      if (data.eval) {
        if (data.eval.indexOf("M") === 0) {
          document.getElementById("eval").innerText = data.eval;
        } else {
          var cp = parseInt(data.eval);
          var sign = cp > 0 ? "+" : "";
          document.getElementById("eval").innerText =
            sign + (cp / 100).toFixed(2);
        }
      }
      updateOpeningDisplay();
    })
    .catch(function() {
      document.getElementById("bestMove").innerText = "Error";
      document.getElementById("eval").innerText    = "Error";
    });
}

function updateEngineDisplay() {
  // Just re-run eval silently for the current position (no move list append)
  updateExplorer();
}

// OPENING ─────────────────────────────────────────────────────────────────────
function updateOpeningDisplay() {
  if (!openingsLoaded) return;

  // Rebuild move history up to currentIndex
  var moves = moveHistory.slice(0, currentIndex).join(" ");
  var found = null;

  for (var i = 0; i < openings.length; i++) {
    if (moves.indexOf(openings[i].moves) === 0) {
      found = openings[i];
    }
  }

  document.getElementById("opening").innerText =
    found ? found.name : (currentIndex === 0 ? "Start position" : "Unknown Opening");
}

// RESET ───────────────────────────────────────────────────────────────────────
function resetGame() {
  game.reset();
  board.start(true);   // animated back to start

  fenHistory  = [ game.fen() ];
  moveHistory = [];
  currentIndex = 0;

  document.getElementById("opening").innerText  = "Start position";
  document.getElementById("bestMove").innerText = "-";
  document.getElementById("eval").innerText     = "-";
  document.getElementById("moves").innerHTML    = "";

  updateNavButtons();
}

// KEYBOARD ARROW KEYS ─────────────────────────────────────────────────────────
document.addEventListener("keydown", function(e) {
  if (e.key === "ArrowLeft")  { e.preventDefault(); goBack(); }
  if (e.key === "ArrowRight") { e.preventDefault(); goForward(); }
});

// INIT ────────────────────────────────────────────────────────────────────────
updateNavButtons();
updateExplorer();