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
const categorySelect = document.getElementById("memo-category");    // ★ 第二版：分類
const categoryFilter = document.getElementById("category-filter");  // ★ 第二版：分類

// =========================================
// ★ 第二版：分類清單（只在這裡定義一次）
//   下拉選單、篩選按鈕都根據這個陣列產生
//   id 用英文，對應 CSS 的顏色 class（例如 tag-study）；name 是畫面上顯示的文字
// =========================================
const CATEGORIES = [
  { id: "study", name: "課業" },
  { id: "work", name: "工作" },
  { id: "life", name: "生活" },
  { id: "other", name: "其他" },
];

// 沒有選分類（或舊資料沒有分類）時，一律當作「其他」
const DEFAULT_CATEGORY = "other";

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

// ★ 第二版：目前篩選的分類，"all" 代表全部
let currentCategory = "all";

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
// ★ 第二版：分類相關的工具函式
// =========================================

// 取得一筆備忘錄的分類 id
// 舊資料沒有 category 欄位，或分類已經不存在清單裡，就當作「其他」
function getCategoryId(memo) {
  if (getCategory(memo.category)) {
    return memo.category;
  }
  return DEFAULT_CATEGORY;
}

// 用 id 找出分類物件，例如 "study" → { id: "study", name: "課業" }
function getCategory(id) {
  return CATEGORIES.find(function (c) {
    return c.id === id;
  });
}

// 根據 CATEGORIES 產生表單裡的下拉選單選項（網頁打開時執行一次）
function renderCategoryOptions() {
  CATEGORIES.forEach(function (category) {
    const option = document.createElement("option");
    option.value = category.id;
    option.textContent = category.name;
    // defaultSelected：預設選中的選項，form.reset() 時也會回到這個選項
    if (category.id === DEFAULT_CATEGORY) {
      option.defaultSelected = true;
    }
    categorySelect.appendChild(option);
  });
}

// 產生分類篩選按鈕，例如「全部 (5)」「課業 (2)」
function renderCategoryFilter() {
  categoryFilter.innerHTML = "";

  // 在 CATEGORIES 前面加上「全部」，組成按鈕清單
  // ...CATEGORIES 是「展開運算子」，把陣列裡的每一項攤開放進新陣列
  const buttons = [{ id: "all", name: "全部" }, ...CATEGORIES];

  buttons.forEach(function (category) {
    // 計算這個分類有幾筆
    let count;
    if (category.id === "all") {
      count = memos.length;
    } else {
      count = memos.filter(function (memo) {
        return getCategoryId(memo) === category.id;
      }).length;
    }

    const btn = document.createElement("button");
    btn.className = "btn filter-btn";
    btn.textContent = `${category.name} (${count})`;

    // 目前選中的分類，加上 active 樣式
    if (category.id === currentCategory) {
      btn.classList.add("active");
    }

    btn.addEventListener("click", function () {
      currentCategory = category.id;
      renderMemos();
    });

    categoryFilter.appendChild(btn);
  });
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

  // ★ 第二版：釘選、完成的卡片加上對應的樣式
  // classList.toggle(名稱, 條件)：條件成立就加上 class，不成立就移除
  card.classList.toggle("pinned", memo.pinned === true);
  card.classList.toggle("done", memo.done === true);

  // ★ 第二版：分類標籤，class 例如 "tag tag-study"，顏色由 CSS 決定
  const categoryId = getCategoryId(memo);
  const tag = document.createElement("span");
  tag.className = "tag tag-" + categoryId;
  tag.textContent = getCategory(categoryId).name;

  // ★ 第二版：釘選按鈕
  const pinBtn = document.createElement("button");
  pinBtn.className = "btn pin-btn";
  pinBtn.textContent = "📌";
  const pinLabel = memo.pinned ? "取消釘選" : "釘選到最上面";
  pinBtn.title = pinLabel;
  pinBtn.setAttribute("aria-label", pinLabel);
  pinBtn.addEventListener("click", function () {
    togglePin(memo.id);
  });

  // 卡片最上面一列：標籤 + 釘選按鈕
  const cardTop = document.createElement("div");
  cardTop.className = "card-top";
  cardTop.append(tag, pinBtn);

  // ★ 第二版：完成勾選框
  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.className = "memo-check";
  checkbox.checked = memo.done === true;
  checkbox.title = "標記為完成";
  checkbox.setAttribute("aria-label", `標記「${memo.title}」為完成`);
  // checkbox 用 "change" 事件：勾選狀態改變時觸發
  checkbox.addEventListener("change", function () {
    toggleDone(memo.id);
  });

  const title = document.createElement("h3");
  title.className = "memo-title";
  // 用 textContent 而不是 innerHTML：
  // 就算使用者輸入 <script> 之類的文字，也只會當成純文字顯示，比較安全
  title.textContent = memo.title;

  // 標題列：勾選框 + 標題
  const titleRow = document.createElement("div");
  titleRow.className = "title-row";
  titleRow.append(checkbox, title);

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
  card.append(cardTop, titleRow, content, footer);

  return card;
}

// =========================================
// 5. 根據 memos 陣列，重新畫出整個列表
// =========================================
function renderMemos() {
  // 先清空列表，再根據資料重新產生
  memoList.innerHTML = "";

  // ★ 第二版：分類按鈕上的數字會變，所以每次都重新產生
  renderCategoryFilter();

  // ★ 第二版：先篩選出符合「分類」和「搜尋」的備忘錄，只顯示這些
  // ★ 第二版：再排序（釘選 → 未完成 → 已完成）
  // filter 會產生「新陣列」，所以 sort 不會打亂 memos 本身的順序
  const visibleMemos = memos.filter(matchesFilter).sort(compareMemos);

  visibleMemos.forEach(function (memo) {
    memoList.appendChild(createMemoCard(memo));
  });

  // ★ 第二版：顯示筆數
  const isFiltering = searchKeyword !== "" || currentCategory !== "all";
  if (isFiltering) {
    memoCount.textContent = `找到 ${visibleMemos.length} / ${memos.length} 筆`;
  } else {
    memoCount.textContent = `共 ${memos.length} 筆`;
  }

  // 列表是空的時候，顯示提示文字（分成三種情況）
  if (memos.length === 0) {
    emptyMessage.textContent = "目前還沒有備忘錄，新增第一筆吧！";
  } else if (searchKeyword !== "") {
    emptyMessage.textContent = `找不到包含「${searchKeyword}」的備忘錄`;
  } else {
    emptyMessage.textContent = "這個分類還沒有備忘錄";
  }
  emptyMessage.hidden = visibleMemos.length > 0;
}

// =========================================
// ★ 第二版
// 5-1. 判斷一筆備忘錄是否要顯示：分類「而且」搜尋都要符合
// =========================================
function matchesFilter(memo) {
  // 選了某個分類，但這筆不是那個分類 → 不顯示
  if (currentCategory !== "all" && getCategoryId(memo) !== currentCategory) {
    return false;
  }

  // 沒有輸入關鍵字 → 符合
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

// =========================================
// ★ 第二版
// 5-2. 排序規則：釘選的在前面；同一組裡，未完成的在已完成前面
//    sort 會一直拿兩筆（a、b）來問這個函式：
//      回傳負數 → a 排前面；正數 → b 排前面；0 → 維持原本順序
// =========================================
function compareMemos(a, b) {
  // 舊資料沒有 pinned / done 欄位（undefined），用 === true 一律當成 false
  const aPinned = a.pinned === true;
  const bPinned = b.pinned === true;
  if (aPinned !== bPinned) {
    return aPinned ? -1 : 1;
  }

  const aDone = a.done === true;
  const bDone = b.done === true;
  if (aDone !== bDone) {
    return aDone ? 1 : -1;
  }

  // 釘選和完成狀態都一樣 → 維持原本「最新的在前面」的順序
  return 0;
}

// =========================================
// ★ 第二版
// 5-3. 切換釘選 / 完成
// =========================================
function togglePin(id) {
  const memo = memos.find(function (m) {
    return m.id === id;
  });
  memo.pinned = !memo.pinned; // ! 是「反過來」：true ↔ false

  saveMemos();
  renderMemos();
}

function toggleDone(id) {
  const memo = memos.find(function (m) {
    return m.id === id;
  });
  memo.done = !memo.done;

  saveMemos();
  renderMemos();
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
  categorySelect.value = getCategoryId(memo); // ★ 第二版：分類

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
  const category = categorySelect.value; // ★ 第二版：分類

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
    memo.category = category; // ★ 第二版：分類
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
    category: category, // ★ 第二版：分類
    createdAt: formatDate(new Date()),
  };

  // unshift：加到陣列最前面，讓最新的排在第一個
  memos.unshift(newMemo);

  // ★ 第二版：新增後清空搜尋，不然新的這筆可能因為不符合關鍵字而看不到
  searchInput.value = "";
  searchKeyword = "";

  // ★ 第二版：如果正在看別的分類，切回「全部」，新的這筆才看得到
  if (currentCategory !== "all" && currentCategory !== category) {
    currentCategory = "all";
  }

  saveMemos();   // 資料有變動，就存起來
  renderMemos();

  // 清空表單，並把游標移回標題欄
  form.reset();
  titleInput.focus();
});

// =========================================
// ★ 第二版：匯出 / 匯入備份
// 9-1. 匯出：把 memos 存成 JSON 檔案下載
// =========================================
const exportBtn = document.getElementById("export-btn");
const importBtn = document.getElementById("import-btn");
const importFile = document.getElementById("import-file");

exportBtn.addEventListener("click", function () {
  if (memos.length === 0) {
    alert("目前沒有備忘錄可以匯出");
    return;
  }

  // 備份檔的內容：除了備忘錄，也記錄是哪個 App、什麼時候匯出的
  const backup = {
    app: "personal-memo",
    version: 1,
    exportedAt: formatDate(new Date()),
    memos: memos,
  };

  // JSON.stringify 的第三個參數 2：每層縮排 2 個空格，讓檔案打開來比較好讀
  const json = JSON.stringify(backup, null, 2);

  // Blob：在瀏覽器裡建立一個「檔案內容」
  const blob = new Blob([json], { type: "application/json" });
  // 幫這個 Blob 產生一個暫時的網址
  const url = URL.createObjectURL(blob);

  // 檔名加上日期，例如 personal-memo-backup-20261205.json
  // replace(/\D/g, "")：把不是數字的字元全部拿掉
  const date = formatDate(new Date()).slice(0, 10).replace(/\D/g, "");

  // 建立一個看不見的 <a download> 連結，用程式幫使用者點一下，就會開始下載
  const link = document.createElement("a");
  link.href = url;
  link.download = `personal-memo-backup-${date}.json`;
  link.click();

  // 稍等一下再釋放暫時網址佔用的記憶體（太早釋放，有些瀏覽器會下載失敗）
  setTimeout(function () {
    URL.revokeObjectURL(url);
  }, 1000);
});

// =========================================
// ★ 第二版
// 9-2. 匯入：讀取備份檔，合併到目前的資料
// =========================================

// 按「匯入備份」→ 幫使用者點那個隱藏的選檔元素
importBtn.addEventListener("click", function () {
  importFile.click();
});

// 選好檔案後觸發
// async：這個函式裡面可以用 await，等待「讀檔」這種需要時間的工作完成
importFile.addEventListener("change", async function () {
  const file = importFile.files[0];

  // 清空選擇，這樣下次選「同一個檔案」也會觸發 change
  importFile.value = "";

  if (!file) {
    return; // 使用者按了取消
  }

  let data;
  try {
    const text = await file.text(); // 讀出檔案的文字內容
    data = JSON.parse(text);
  } catch (error) {
    alert("無法讀取這個檔案，請確認它是本網站匯出的 JSON 備份檔。");
    return;
  }

  // 支援兩種格式：本網站匯出的 { memos: [...] }，或直接是一個陣列 [...]
  const items = Array.isArray(data) ? data : data && data.memos;
  if (!Array.isArray(items)) {
    alert("檔案格式不正確：找不到備忘錄資料。");
    return;
  }

  // 逐筆檢查，只留下格式正確的
  const validMemos = [];
  items.forEach(function (item, index) {
    const memo = normalizeMemo(item, index);
    if (memo !== null) {
      validMemos.push(memo);
    }
  });

  if (validMemos.length === 0) {
    alert("檔案裡沒有可以匯入的備忘錄。");
    return;
  }

  if (!confirm(`要從備份檔匯入 ${validMemos.length} 筆備忘錄嗎？\n\n已經存在的備忘錄會略過，不會覆蓋或刪除目前的資料。`)) {
    return;
  }

  // 用 id 判斷重複。Set 是「不重複的集合」，用 has() 查詢很快
  const existingIds = new Set(memos.map(function (m) {
    return m.id;
  }));

  let added = 0;
  let skipped = 0;
  validMemos.forEach(function (memo) {
    if (existingIds.has(memo.id)) {
      skipped++;
    } else {
      memos.push(memo);
      existingIds.add(memo.id);
      added++;
    }
  });

  // id 是建立時的時間（毫秒），由大到小排 → 最新的在前面
  memos.sort(function (a, b) {
    return b.id - a.id;
  });

  saveMemos();
  renderMemos();

  let message = `匯入完成！新增了 ${added} 筆備忘錄。`;
  if (skipped > 0) {
    message += `\n有 ${skipped} 筆已經存在，所以略過。`;
  }
  if (validMemos.length < items.length) {
    message += `\n有 ${items.length - validMemos.length} 筆資料格式不正確，所以略過。`;
  }
  alert(message);
});

// 檢查並整理一筆匯入的資料
//   格式不對 → 回傳 null（略過這筆）
//   格式正確 → 回傳一筆「乾淨」的備忘錄，只保留我們認得的欄位
// 為什麼要檢查？因為檔案是從外部來的，可能被修改過或格式不對。
// 「不要信任外部輸入」是寫程式很重要的原則。
function normalizeMemo(item, index) {
  // typeof：檢查資料型別
  if (typeof item !== "object" || item === null) {
    return null;
  }
  if (typeof item.title !== "string" || typeof item.content !== "string") {
    return null;
  }
  if (item.title.trim() === "" || item.content.trim() === "") {
    return null;
  }

  const memo = {
    // 沒有 id 的話，用現在時間產生一個（加上 index 避免同一毫秒重複）
    id: typeof item.id === "number" ? item.id : Date.now() + index,
    title: item.title,
    content: item.content,
    category: getCategory(item.category) ? item.category : DEFAULT_CATEGORY,
    createdAt: typeof item.createdAt === "string" ? item.createdAt : formatDate(new Date()),
    pinned: item.pinned === true,
    done: item.done === true,
  };

  if (typeof item.updatedAt === "string") {
    memo.updatedAt = item.updatedAt;
  }

  return memo;
}

// =========================================
// ★ 第二版：深色模式
// 9-3. 主題切換
//    （網頁一打開時的主題，已經由 index.html <head> 裡的小段程式設定好了）
// =========================================
const themeToggle = document.getElementById("theme-toggle");
const THEME_KEY = "personal-memo-theme"; // 要和 index.html 裡用的名稱一樣

// 讀取目前的主題："light" 或 "dark"
function getTheme() {
  return document.documentElement.getAttribute("data-theme");
}

// 依目前主題更新按鈕：深色時顯示 ☀️（按了變淺色），淺色時顯示 🌙
function updateThemeButton() {
  const isDark = getTheme() === "dark";
  themeToggle.textContent = isDark ? "☀️" : "🌙";
  // aria-label 給螢幕閱讀器念的說明；title 是滑鼠移上去的提示
  const label = isDark ? "切換成淺色模式" : "切換成深色模式";
  themeToggle.setAttribute("aria-label", label);
  themeToggle.title = label;
}

themeToggle.addEventListener("click", function () {
  // 三元運算子：條件 ? 成立時的值 : 不成立時的值
  const newTheme = getTheme() === "dark" ? "light" : "dark";

  // document.documentElement 就是 <html> 元素
  document.documentElement.setAttribute("data-theme", newTheme);
  localStorage.setItem(THEME_KEY, newTheme); // 記住使用者的選擇
  updateThemeButton();
});

// =========================================
// 10. 網頁一打開：產生分類選項，再根據讀取到的資料畫出列表
// =========================================
updateThemeButton(); // ★ 第二版：深色模式
renderCategoryOptions(); // ★ 第二版：分類
renderMemos();
