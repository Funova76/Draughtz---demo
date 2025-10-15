const board = document.getElementById("board");
const turnEl = document.getElementById("turn");
const player1ScoreEl = document.getElementById("redScore");
const player2ScoreEl = document.getElementById("blackScore");
const restartBtn = document.getElementById("restartBtn");
const aiToggleBtn = document.getElementById("aiToggleBtn");
const rulesBtn = document.getElementById("rulesBtn");
const rulesModal = document.getElementById("rulesModal");
const closeRulesBtn = document.getElementById("closeRules");
const endgameOverlay = document.getElementById("endgame-overlay");

let boardState = [];
let currentPlayer = "player1";
let selectedPiece = null;
let player1Score = 0;
let player2Score = 0;
let aiEnabled = true;
let isProcessing = false;

let demoMoveCount = 0;
const demoMoveLimit = 6; // Demo ends after 6 moves

let playerColors = {
  player1: "#ff4d4d",
  player2: "#000000"
};

// ==========================
// INIT GAME
// ==========================
function initGame() {
  board.innerHTML = "";
  boardState = [];
  selectedPiece = null;
  currentPlayer = "player1";
  player1Score = 0;
  player2Score = 0;
  demoMoveCount = 0;
  updateUI();

  for (let r = 0; r < 8; r++) {
    boardState[r] = [];
    for (let c = 0; c < 8; c++) {
      const square = document.createElement("div");
      square.classList.add("square", (r + c) % 2 === 0 ? "light" : "dark");
      square.dataset.row = r;
      square.dataset.col = c;
      square.addEventListener("click", handleSquareClick);
      board.appendChild(square);

      if ((r + c) % 2 !== 0) {
        if (r < 3) addPiece(r, c, "player2");
        else if (r > 4) addPiece(r, c, "player1");
        else boardState[r][c] = null;
      } else boardState[r][c] = null;
    }
  }
}

// ==========================
// ADD PIECE
// ==========================
function addPiece(r, c, player) {
  const piece = document.createElement("div");
  piece.classList.add("piece");
  piece.dataset.player = player;
  piece.dataset.row = r;
  piece.dataset.col = c;
  piece.style.backgroundColor = playerColors[player];
  piece.addEventListener("click", handlePieceClick);
  boardState[r][c] = piece;
  getSquare(r, c).appendChild(piece);
}

// ==========================
// CLICK HANDLERS
// ==========================
function handlePieceClick(e) {
  e.stopPropagation();
  if (isProcessing) return;

  const piece = e.target;
  if (piece.dataset.player !== currentPlayer) return;

  if (selectedPiece) selectedPiece.classList.remove("selected");
  selectedPiece = piece;
  selectedPiece.classList.add("selected");
  showValidMoves(piece);
}

function handleSquareClick(e) {
  if (!selectedPiece || isProcessing) return;

  const target = e.currentTarget;
  const fromRow = parseInt(selectedPiece.dataset.row);
  const fromCol = parseInt(selectedPiece.dataset.col);
  const toRow = parseInt(target.dataset.row);
  const toCol = parseInt(target.dataset.col);

  if (isValidMove(fromRow, fromCol, toRow, toCol)) {
    movePiece(fromRow, fromCol, toRow, toCol);
    if (!selectedPiece) switchTurn(); // switch turn only if no multiple jump
  }
}

// ==========================
// VALID MOVES
// ==========================
function showValidMoves(piece) {
  clearValidMoves();
  const row = parseInt(piece.dataset.row);
  const col = parseInt(piece.dataset.col);
  const player = piece.dataset.player;
  const directions = piece.classList.contains("king")
    ? [[1,1],[1,-1],[-1,1],[-1,-1]]
    : player === "player1"
      ? [[-1,1],[-1,-1]]
      : [[1,1],[1,-1]];

  directions.forEach(dir => {
    const nr = row + dir[0];
    const nc = col + dir[1];
    if (nr >=0 && nr<8 && nc>=0 && nc<8 && !boardState[nr][nc]) {
      getSquare(nr,nc).classList.add("valid-move");
    }
    const nr2 = row + dir[0]*2;
    const nc2 = col + dir[1]*2;
    if(nr2>=0 && nr2<8 && nc2>=0 && nc2<8){
      const mid = boardState[row+dir[0]][col+dir[1]];
      if(mid && mid.dataset.player !== player && !boardState[nr2][nc2]) {
        getSquare(nr2,nc2).classList.add("valid-move");
      }
    }
  });
}

function clearValidMoves() {
  document.querySelectorAll(".square.valid-move").forEach(sq => sq.classList.remove("valid-move"));
}

// ==========================
// MOVE PIECE
// ==========================
function isValidMove(fr, fc, tr, tc) {
  const piece = boardState[fr][fc];
  if (!piece) return false;
  const player = piece.dataset.player;
  const dr = tr - fr;
  const dc = tc - fc;

  if (!boardState[tr][tc]) {
    if (Math.abs(dr)===1 && Math.abs(dc)===1) {
      if (piece.classList.contains("king")) return true;
      return (player==="player1" && dr===-1) || (player==="player2" && dr===1);
    }
    if (Math.abs(dr)===2 && Math.abs(dc)===2) {
      const mid = boardState[fr + dr/2][fc + dc/2];
      if(mid && mid.dataset.player !== player) return true;
    }
  }
  return false;
}

function movePiece(fr, fc, tr, tc) {
  const piece = boardState[fr][fc];
  boardState[fr][fc] = null;
  let captured = false;

  if (Math.abs(tr-fr)===2) {
    const midRow = (fr+tr)/2;
    const midCol = (fc+tc)/2;
    const midPiece = boardState[midRow][midCol];
    if(midPiece) {
      midPiece.remove();
      boardState[midRow][midCol]=null;
      if(currentPlayer==="player1") player1Score++; else player2Score++;
      captured=true;
    }
  }

  boardState[tr][tc]=piece;
  piece.dataset.row=tr;
  piece.dataset.col=tc;
  getSquare(tr,tc).appendChild(piece);

  if((currentPlayer==="player1" && tr===0) || (currentPlayer==="player2" && tr===7)) piece.classList.add("king");

  clearValidMoves();
  updateUI();
  checkWinCondition();

  if(captured){
    showValidMoves(piece);
    if(document.querySelectorAll(".square.valid-move").length>0){
      selectedPiece = piece; // multiple jump
      return;
    }
  }
  selectedPiece=null;
}

// ==========================
// SWITCH TURN
// ==========================
function switchTurn() {
  if(selectedPiece) selectedPiece.classList.remove("selected");
  selectedPiece = null;
  currentPlayer = currentPlayer==="player1"?"player2":"player1";
  updateUI();

  demoMoveCount++;
  if(demoMoveCount > demoMoveLimit) {
    endDemo();
    return;
  }

  if(aiEnabled && currentPlayer==="player2") {
    setTimeout(aiPlay, 400);
  }
}

// ==========================
// AI LOGIC (Easy Only)
// ==========================
function aiPlay(){
  if(isProcessing) return;
  isProcessing=true;
  const moves=[];

  for(let r=0;r<8;r++){
    for(let c=0;c<8;c++){
      const piece=boardState[r][c];
      if(piece && piece.dataset.player==="player2"){
        const directions = piece.classList.contains("king")?[[1,1],[1,-1],[-1,1],[-1,-1]]:[[1,1],[1,-1]];
        directions.forEach(dir=>{
          const nr=r+dir[0]; const nc=c+dir[1];
          if(nr>=0 && nr<8 && nc>=0 && nc<8 && !boardState[nr][nc]) moves.push({fr:r,fc:c,tr:nr,tc:nc});
          const nr2=r+dir[0]*2; const nc2=c+dir[1]*2;
          if(nr2>=0 && nr2<8 && nc2>=0 && nc2<8){
            const mid=boardState[r+dir[0]][c+dir[1]];
            if(mid && mid.dataset.player==="player1" && !boardState[nr2][nc2]) moves.push({fr:r,fc:c,tr:nr2,tc:nc2});
          }
        });
      }
    }
  }

  if(moves.length===0){endDemo();isProcessing=false;return;}

  let move = moves[Math.floor(Math.random()*moves.length)];
  movePiece(move.fr,move.fc,move.tr,move.tc);
  isProcessing=false;
  switchTurn();
}

// ==========================
// CHECK WIN
// ==========================
function checkWinCondition(){
  const p1=boardState.flat().filter(p=>p && p.dataset.player==="player1").length;
  const p2=boardState.flat().filter(p=>p && p.dataset.player==="player2").length;
  if(p1===0 || p2===0) endDemo();
}

// ==========================
// DEMO END
// ==========================
function endDemo() {
  endgameOverlay.style.display = "flex";
  endgameOverlay.innerHTML = `
    <div class="modal-content">
      <h2>Demo Over!</h2>
      <p>Buy the full version to play the complete game and unlock all features.</p>
      <button onclick="resetDemo()">Restart Demo</button>
    </div>
  `;
}

function resetDemo() {
  endgameOverlay.style.display = "none";
  demoMoveCount = 0;
  initGame();
}

// ==========================
// GET SQUARE
// ==========================
function getSquare(r,c){return document.querySelector(`.square[data-row='${r}'][data-col='${c}']`);}

// ==========================
// UPDATE UI
// ==========================
function updateUI(){
  turnEl.textContent=`${currentPlayer==="player1"?"Player 1":"Player 2"}'s Turn`;
  player1ScoreEl.textContent=`Player 1: ${player1Score}`;
  player2ScoreEl.textContent=`Player 2: ${player2Score}`;
}

// ==========================
// EVENT LISTENERS
// ==========================
restartBtn.addEventListener("click",resetDemo);
aiToggleBtn.addEventListener("click",()=>{
  aiEnabled=!aiEnabled;
  aiToggleBtn.textContent=`AI: ${aiEnabled?"On":"Off"}`;
});
rulesBtn.addEventListener("click",()=>rulesModal.classList.add("show"));
closeRulesBtn.addEventListener("click",()=>rulesModal.classList.remove("show"));

// ==========================
// START DEMO
// ==========================
initGame();
