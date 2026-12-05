// =========================================
// 1. 取得網頁上會用到的元素
// =========================================
const form = document.getElementById("memo-form");
const formTitle = document.getElementById("form-title");   // ★ 第 5 步新增
const titleInput = document.getElementById("memo-title");
const contentInput = document.getElementById("memo-content");
const submitBtn = document.getElementById("submit-btn");   // ★ 第 5 步新增
const cancelBtn = document.getElementById("cancel-btn");   // ★ 第 5 步新增
const memoList = document.getElementById("memo-list");
const emptyMessage = document.getElementById("empty-message");
const searchInput = document.getElementById("search-input"); // ★ 第二版：搜尋
const memoCount = document.getElementById("memo-count");     // ★ 第二版：搜尋

// =========================================
// 2. 資料：用陣列存放所有備忘錄
//    每一筆備忘錄是一個物件，例如：
//    { id: 1733380000000, title: "標題", content: "內容", createdAt: "2026/12/05 14:30" }
// =========================================
// localStorage 裡用來存資料的「名稱」（像是檔名）
const STORAGE_KEY = "personal-memos";

// 網頁打開時，從 localStorage 讀取之前存的資料
let memos = loadMemos();

// ★ 第 5 步新增：目前正在編輯哪一筆（存它的 id）
//   null 代表沒有在編輯，表單是「新增模式」
let editingId = null;

// ★ 第二版：目前的搜尋關鍵字（空字串代表沒有在搜尋）
//   只影響「顯示哪些」，不會改到 memos 本身，所以不用存進 localStorage
let searchKeyword = "";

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

  // ★ 第 5 步新增：正在編輯的卡片加上 editing 樣式
  if (memo.id === editingId) {
    card.classList.add("editing");
  }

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

  // ★ 第 5 步新增：編輯過的話，顯示「（已編輯）」，滑鼠移上去可以看到編輯時間
  if (memo.updatedAt) {
    const edited = document.createElement("span");
    edited.className = "memo-edited";
    edited.textContent = "（已編輯）";
    edited.title = "編輯於 " + memo.updatedAt;
    time.appendChild(edited);
  }

  const actions = document.createElement("div");
  actions.className = "memo-actions";

  const editBtn = document.createElement("button");
  editBtn.className = "btn btn-small btn-edit";
  editBtn.textContent = "編輯";
  // ★ 第 5 步新增：按下「編輯」
  editBtn.addEventListener("click", function () {
    startEdit(memo);
  });

  const deleteBtn = document.createElement("button");
  deleteBtn.className = "btn btn-small btn-delete";
  deleteBtn.textContent = "刪除";
  // ★ 第 5 步新增：按下「刪除」
  deleteBtn.addEventListener("click", function () {
    deleteMemo(memo.id);
  });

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

  // ★ 第二版：先篩選出符合搜尋關鍵字的備忘錄，只顯示這些
  const visibleMemos = memos.filter(matchesSearch);

  visibleMemos.forEach(function (memo) {
    memoList.appendChild(createMemoCard(memo));
  });

  // ★ 第二版：顯示筆數
  if (searchKeyword === "") {
    memoCount.textContent = `共 ${memos.length} 筆`;
  } else {
    memoCount.textContent = `找到 ${visibleMemos.length} / ${memos.length} 筆`;
  }

  // 列表是空的時候，顯示提示文字（分成兩種情況）
  if (memos.length === 0) {
    emptyMessage.textContent = "目前還沒有備忘錄，新增第一筆吧！";
  } else if (visibleMemos.length === 0) {
    emptyMessage.textContent = `找不到包含「${searchKeyword}」的備忘錄`;
  }
  emptyMessage.hidden = visibleMemos.length > 0;
}

// =========================================
// ★ 第二版
// 5-1. 判斷一筆備忘錄是否符合搜尋關鍵字
// =========================================
function matchesSearch(memo) {
  // 沒有輸入關鍵字 → 全部都符合
  if (searchKeyword === "") {
    return true;
  }

  // toLowerCase() 全部轉小寫再比對，這樣搜尋「sql」也找得到「SQL」
  const keyword = searchKeyword.toLowerCase();
  const inTitle = memo.title.toLowerCase().includes(keyword);
  const inContent = memo.content.toLowerCase().includes(keyword);

  // 標題「或」內容有包含，就算符合
  return inTitle || inContent;
}

// ★ 第二版：搜尋框每輸入一個字，就重新篩選一次
// 用 "input" 事件而不是 "change"：change 要離開輸入框才會觸發，input 是即時的
searchInput.addEventListener("input", function () {
  searchKeyword = searchInput.value.trim();
  renderMemos();
});

// =========================================
// ★ 第 5 步新增
// 6. 刪除一筆備忘錄
// =========================================
function deleteMemo(id) {
  // confirm 會跳出「確定 / 取消」視窗，按確定回傳 true
  if (!confirm("確定要刪除這筆備忘錄嗎？")) {
    return;
  }

  // filter：留下 id「不等於」要刪除的那些，等於把那一筆濾掉
  memos = memos.filter(function (memo) {
    return memo.id !== id;
  });

  // 如果刪掉的剛好是正在編輯的那筆，就結束編輯模式
  if (id === editingId) {
    cancelEdit();
  }

  saveMemos();
  renderMemos();
}

// =========================================
// ★ 第 5 步新增
// 7. 進入編輯模式：把資料填回表單
// =========================================
function startEdit(memo) {
  editingId = memo.id;

  titleInput.value = memo.title;
  contentInput.value = memo.content;

  // 切換表單的文字和按鈕
  formTitle.textContent = "編輯備忘錄";
  submitBtn.textContent = "儲存修改";
  cancelBtn.hidden = false;

  renderMemos(); // 重新畫，讓正在編輯的卡片顯示 editing 樣式

  // 捲動到表單，並把游標放進標題欄
  form.scrollIntoView({ behavior: "smooth" });
  titleInput.focus();
}

// =========================================
// ★ 第 5 步新增
// 8. 離開編輯模式：表單恢復成「新增模式」
// =========================================
function cancelEdit() {
  editingId = null;

  form.reset();
  formTitle.textContent = "新增備忘錄";
  submitBtn.textContent = "新增";
  cancelBtn.hidden = true;

  renderMemos();
}

cancelBtn.addEventListener("click", cancelEdit);

// =========================================
// 9. 表單送出時：新增或儲存修改
// =========================================
form.addEventListener("submit", function (event) {
  // 表單預設送出後會重新整理頁面，這行可以阻止它
  event.preventDefault();

  // trim() 會去掉前後的空白
  const title = titleInput.value.trim();
  const content = contentInput.value.trim();

  // 只輸入空白的話，不處理
  if (title === "" || content === "") {
    alert("標題和內容都要填寫喔！");
    return;
  }

  if (editingId !== null) {
    // ★ 第 5 步新增：編輯模式 → 找到那一筆，更新內容
    // find：找出第一個符合條件的項目
    const memo = memos.find(function (m) {
      return m.id === editingId;
    });
    memo.title = title;
    memo.content = content;
    memo.updatedAt = formatDate(new Date());

    saveMemos();
    cancelEdit(); // 回到新增模式（裡面會清空表單並重新畫列表）
    return;
  }

  // 新增模式 → 建立一筆新的備忘錄
  const newMemo = {
    id: Date.now(), // 用目前時間的毫秒數當作唯一編號
    title: title,
    content: content,
    createdAt: formatDate(new Date()),
  };

  // unshift：加到陣列最前面，讓最新的排在第一個
  memos.unshift(newMemo);

  // ★ 第二版：新增後清空搜尋，不然新的這筆可能因為不符合關鍵字而看不到
  searchInput.value = "";
  searchKeyword = "";

  saveMemos();   // 資料有變動，就存起來
  renderMemos();

  // 清空表單，並把游標移回標題欄
  form.reset();
  titleInput.focus();
});

// =========================================
// 10. 網頁一打開，根據讀取到的資料畫出列表
// =========================================
renderMemos();
