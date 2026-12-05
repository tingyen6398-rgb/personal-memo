// =========================================
// 1. 取得網頁上會用到的元素
// =========================================
const form = document.getElementById("memo-form");
const titleInput = document.getElementById("memo-title");
const contentInput = document.getElementById("memo-content");
const memoList = document.getElementById("memo-list");
const emptyMessage = document.getElementById("empty-message");

// =========================================
// 2. 資料：用陣列存放所有備忘錄
//    每一筆備忘錄是一個物件，例如：
//    { id: 1733380000000, title: "標題", content: "內容", createdAt: "2026/12/05 14:30" }
// =========================================
// localStorage 裡用來存資料的「名稱」（像是檔名）
const STORAGE_KEY = "personal-memos";

// 網頁打開時，從 localStorage 讀取之前存的資料
let memos = loadMemos();

// =========================================
// 2-1. 從 localStorage 讀取資料
// =========================================
function loadMemos() {
  const saved = localStorage.getItem(STORAGE_KEY);

  // 第一次使用時還沒有資料，getItem 會回傳 null
  if (saved === null) {
    return [];
  }

  // 用 try...catch 預防資料損壞：如果轉換失敗，就回傳空陣列，網頁才不會壞掉
  try {
    return JSON.parse(saved); // 字串 → 陣列
  } catch (error) {
    console.error("讀取備忘錄失敗：", error);
    return [];
  }
}

// =========================================
// 2-2. 把資料存進 localStorage
// =========================================
function saveMemos() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(memos)); // 陣列 → 字串
}

// =========================================
// 3. 工具函式：把日期轉成「2026/12/05 14:30」的格式
// =========================================
function formatDate(date) {
  const year = date.getFullYear();
  // padStart(2, "0")：不足兩位數時前面補 0，例如 5 → "05"
  const month = String(date.getMonth() + 1).padStart(2, "0"); // 月份從 0 開始算，所以要 +1
  const day = String(date.getDate()).padStart(2, "0");
  const hour = String(date.getHours()).padStart(2, "0");
  const minute = String(date.getMinutes()).padStart(2, "0");
  return `${year}/${month}/${day} ${hour}:${minute}`;
}

// =========================================
// 4. 建立一張備忘錄卡片（回傳一個 <article> 元素）
// =========================================
function createMemoCard(memo) {
  const card = document.createElement("article");
  card.className = "memo-card";

  const title = document.createElement("h3");
  title.className = "memo-title";
  // 用 textContent 而不是 innerHTML：
  // 就算使用者輸入 <script> 之類的文字，也只會當成純文字顯示，比較安全
  title.textContent = memo.title;

  const content = document.createElement("p");
  content.className = "memo-content";
  content.textContent = memo.content;

  const footer = document.createElement("div");
  footer.className = "memo-footer";

  const time = document.createElement("span");
  time.className = "memo-time";
  time.textContent = memo.createdAt;

  const actions = document.createElement("div");
  actions.className = "memo-actions";

  const editBtn = document.createElement("button");
  editBtn.className = "btn btn-small btn-edit";
  editBtn.textContent = "編輯";

  const deleteBtn = document.createElement("button");
  deleteBtn.className = "btn btn-small btn-delete";
  deleteBtn.textContent = "刪除";

  // 把元素一層一層組裝起來
  actions.append(editBtn, deleteBtn);
  footer.append(time, actions);
  card.append(title, content, footer);

  return card;
}

// =========================================
// 5. 根據 memos 陣列，重新畫出整個列表
// =========================================
function renderMemos() {
  // 先清空列表，再根據資料重新產生
  memoList.innerHTML = "";

  memos.forEach(function (memo) {
    memoList.appendChild(createMemoCard(memo));
  });

  // 沒有任何備忘錄時，顯示提示文字
  emptyMessage.hidden = memos.length > 0;
}

// =========================================
// 6. 表單送出時：新增一筆備忘錄
// =========================================
form.addEventListener("submit", function (event) {
  // 表單預設送出後會重新整理頁面，這行可以阻止它
  event.preventDefault();

  // trim() 會去掉前後的空白
  const title = titleInput.value.trim();
  const content = contentInput.value.trim();

  // 只輸入空白的話，不新增
  if (title === "" || content === "") {
    alert("標題和內容都要填寫喔！");
    return;
  }

  const newMemo = {
    id: Date.now(), // 用目前時間的毫秒數當作唯一編號
    title: title,
    content: content,
    createdAt: formatDate(new Date()),
  };

  // unshift：加到陣列最前面，讓最新的排在第一個
  memos.unshift(newMemo);

  saveMemos();   // 資料有變動，就存起來
  renderMemos();

  // 清空表單，並把游標移回標題欄
  form.reset();
  titleInput.focus();
});

// =========================================
// 7. 網頁一打開，根據讀取到的資料畫出列表
// =========================================
renderMemos();
