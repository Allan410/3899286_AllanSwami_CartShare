(() => {
  "use strict";

  const FREE_SHIPPING_THRESHOLD = 999.0;
  const SESSION_KEY = "cartshare_active_session";

  // DOM Elements
  const authSection = document.getElementById("authSection");
  const dashboardSection = document.getElementById("dashboardSection");
  const navRoomControls = document.getElementById("navRoomControls");
  const navRoomBadge = document.getElementById("navRoomBadge");
  const navUserLabel = document.getElementById("navUserLabel");

  const roomAccessForm = document.getElementById("roomAccessForm");
  const userNameInput = document.getElementById("userNameInput");
  const roomCodeInput = document.getElementById("roomCodeInput");
  const generateCodeBtn = document.getElementById("generateCodeBtn");
  const authError = document.getElementById("authError");
  const leaveRoomBtn = document.getElementById("leaveRoomBtn");

  const displayRoomCode = document.getElementById("displayRoomCode");
  const copyCodeBtn = document.getElementById("copyCodeBtn");
  const participantsList = document.getElementById("participantsList");
  const printReceiptBtn = document.getElementById("printReceiptBtn");

  const thresholdStatusText = document.getElementById("thresholdStatusText");
  const thresholdFraction = document.getElementById("thresholdFraction");
  const thresholdProgressBar = document.getElementById("thresholdProgressBar");

  const addItemForm = document.getElementById("addItemForm");
  const itemNameInput = document.getElementById("itemNameInput");
  const itemQtyInput = document.getElementById("itemQtyInput");
  const itemPriceInput = document.getElementById("itemPriceInput");
  const clearCartBtn = document.getElementById("clearCartBtn");

  const cartItemCount = document.getElementById("cartItemCount");
  const cartTableBody = document.getElementById("cartTableBody");
  const cartGrandTotal = document.getElementById("cartGrandTotal");
  const memberSplitList = document.getElementById("memberSplitList");

  const logCountBadge = document.getElementById("logCountBadge");
  const activityLogList = document.getElementById("activityLogList");

  // Indian Rupee Formatter (₹ with en-IN comma grouping)
  const inrFormatter = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

  const formatMoney = (amount) => inrFormatter.format(Number(amount));

  // Helpers
  const getRoomStorageKey = (code) => `cartshare_room_${code.toUpperCase()}`;

  const escapeHtml = (str) =>
    String(str).replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[ch]));

  const getCurrentTime = () =>
    new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });

  const getSession = () => {
    try {
      return JSON.parse(sessionStorage.getItem(SESSION_KEY));
    } catch {
      return null;
    }
  };

  const setSession = (session) => {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  };

  const getRoomData = (roomCode) => {
    try {
      return JSON.parse(localStorage.getItem(getRoomStorageKey(roomCode)));
    } catch {
      return null;
    }
  };

  const saveRoomData = (roomData) => {
    localStorage.setItem(getRoomStorageKey(roomData.roomCode), JSON.stringify(roomData));
  };

  // Generate Random Room Code (e.g., CS-4821)
  generateCodeBtn.addEventListener("click", () => {
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    roomCodeInput.value = `CS-${randomNum}`;
    authError.classList.add("d-none");
  });

  // Create or Join Room
  roomAccessForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const userName = userNameInput.value.trim();
    const roomCode = roomCodeInput.value.trim().toUpperCase();

    if (!userName || !roomCode) {
      authError.textContent = "Please enter both your display name and a room code.";
      authError.classList.remove("d-none");
      return;
    }

    authError.classList.add("d-none");
    let room = getRoomData(roomCode);

    if (!room) {
      room = {
        roomCode,
        createdAt: new Date().toISOString(),
        members: [userName],
        items: [],
        logs: [
          {
            text: `${userName} created room ${roomCode}`,
            time: getCurrentTime(),
            type: "join"
          }
        ]
      };
    } else {
      if (!room.members.includes(userName)) {
        room.members.push(userName);
      }
      room.logs.unshift({
        text: `${userName} joined the room`,
        time: getCurrentTime(),
        type: "join"
      });
    }

    saveRoomData(room);
    setSession({ userName, roomCode });
    enterDashboard();
  });

  // Leave Room
  leaveRoomBtn.addEventListener("click", () => {
    const session = getSession();
    if (session) {
      const room = getRoomData(session.roomCode);
      if (room) {
        room.logs.unshift({
          text: `${session.userName} left the room view`,
          time: getCurrentTime(),
          type: "join"
        });
        saveRoomData(room);
      }
    }
    sessionStorage.removeItem(SESSION_KEY);
    dashboardSection.classList.add("d-none");
    navRoomControls.classList.add("d-none");
    navRoomControls.classList.remove("d-flex");
    authSection.classList.remove("d-none");
  });

  // Copy Room Code
  copyCodeBtn.addEventListener("click", () => {
    const session = getSession();
    if (!session) return;
    navigator.clipboard?.writeText(session.roomCode);
    copyCodeBtn.innerHTML = `<i class="bi bi-check2 me-1"></i> Copied!`;
    setTimeout(() => {
      copyCodeBtn.innerHTML = `<i class="bi bi-clipboard me-1"></i> Copy Code`;
    }, 1500);
  });

  // Add Item Handler
  const addItemToRoom = (name, qty, price) => {
    const session = getSession();
    if (!session) return;
    const room = getRoomData(session.roomCode);
    if (!room) return;

    const existing = room.items.find(
      (item) => item.name.toLowerCase() === name.toLowerCase() && item.addedBy === session.userName && item.price === price
    );

    if (existing) {
      existing.qty += qty;
    } else {
      room.items.push({
        id: `item_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name,
        qty,
        price,
        addedBy: session.userName
      });
    }

    room.logs.unshift({
      text: `${session.userName} added ${qty}x ${name} (${formatMoney(qty * price)})`,
      time: getCurrentTime(),
      type: "add"
    });

    saveRoomData(room);
    renderDashboard();
  };

  addItemForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = itemNameInput.value.trim();
    const qty = parseInt(itemQtyInput.value, 10);
    const price = parseFloat(itemPriceInput.value);

    if (!name || isNaN(qty) || qty < 1 || isNaN(price) || price <= 0) return;

    addItemToRoom(name, qty, price);
    itemNameInput.value = "";
    itemQtyInput.value = "1";
    itemPriceInput.value = "";
    itemNameInput.focus();
  });

  // Quick Add Buttons
  document.querySelectorAll(".quick-add-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      addItemToRoom(btn.dataset.name, 1, parseFloat(btn.dataset.price));
    });
  });

  // Cart Actions (Increment, Decrement, Remove)
  cartTableBody.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;

    const session = getSession();
    if (!session) return;
    const room = getRoomData(session.roomCode);
    if (!room) return;

    const itemId = btn.dataset.id;
    const action = btn.dataset.action;
    const index = room.items.findIndex((i) => i.id === itemId);
    if (index === -1) return;

    const item = room.items[index];

    if (action === "inc") {
      item.qty += 1;
      room.logs.unshift({
        text: `${session.userName} increased ${item.name} qty to ${item.qty}`,
        time: getCurrentTime(),
        type: "add"
      });
    } else if (action === "dec") {
      if (item.qty > 1) {
        item.qty -= 1;
        room.logs.unshift({
          text: `${session.userName} decreased ${item.name} qty to ${item.qty}`,
          time: getCurrentTime(),
          type: "remove"
        });
      } else {
        room.items.splice(index, 1);
        room.logs.unshift({
          text: `${session.userName} removed ${item.name}`,
          time: getCurrentTime(),
          type: "remove"
        });
      }
    } else if (action === "remove") {
      room.items.splice(index, 1);
      room.logs.unshift({
        text: `${session.userName} removed ${item.name}`,
        time: getCurrentTime(),
        type: "remove"
      });
    }

    saveRoomData(room);
    renderDashboard();
  });

  // Clear Cart
  clearCartBtn.addEventListener("click", () => {
    const session = getSession();
    if (!session) return;
    const room = getRoomData(session.roomCode);
    if (!room || room.items.length === 0) return;

    room.items = [];
    room.logs.unshift({
      text: `${session.userName} cleared the shared cart`,
      time: getCurrentTime(),
      type: "remove"
    });
    saveRoomData(room);
    renderDashboard();
  });

  // Print Audit Receipt
  const populatePrintReceipt = (room, subtotal, memberTotals) => {
    document.getElementById("printRoomCode").textContent = room.roomCode;
    document.getElementById("printTimestamp").textContent = new Date().toLocaleString("en-IN");
    document.getElementById("printParticipants").textContent = room.members.join(", ");

    const printItemsBody = document.getElementById("printItemsBody");
    if (room.items.length === 0) {
      printItemsBody.innerHTML = `<tr><td colspan="6" class="text-center">No items in cart.</td></tr>`;
    } else {
      printItemsBody.innerHTML = room.items
        .map(
          (item, idx) => `
          <tr>
            <td>${idx + 1}</td>
            <td>${escapeHtml(item.name)}</td>
            <td>${escapeHtml(item.addedBy)}</td>
            <td class="text-center">${item.qty}</td>
            <td class="text-end">${formatMoney(item.price)}</td>
            <td class="text-end">${formatMoney(item.qty * item.price)}</td>
          </tr>`
        )
        .join("");
    }

    const freeUnlocked = subtotal >= FREE_SHIPPING_THRESHOLD;
    document.getElementById("printSubtotal").textContent = formatMoney(subtotal);
    document.getElementById("printShippingStatus").textContent = freeUnlocked
      ? "FREE SHIPPING UNLOCKED (₹0.00)"
      : `Below ${formatMoney(FREE_SHIPPING_THRESHOLD)} minimum`;
    document.getElementById("printGrandTotal").textContent = formatMoney(subtotal);

    const printSplitBody = document.getElementById("printSplitBody");
    const entries = Object.entries(memberTotals);
    if (entries.length === 0) {
      printSplitBody.innerHTML = `<tr><td colspan="3" class="text-center">No member expenses recorded.</td></tr>`;
    } else {
      printSplitBody.innerHTML = entries
        .map(
          ([member, data]) => `
          <tr>
            <td>${escapeHtml(member)}</td>
            <td class="text-center">${data.count}</td>
            <td class="text-end fw-bold">${formatMoney(data.total)}</td>
          </tr>`
        )
        .join("");
    }
  };

  printReceiptBtn.addEventListener("click", () => {
    renderDashboard();
    window.print();
  });

  // Render Dashboard State
  const renderDashboard = () => {
    const session = getSession();
    if (!session) return;
    const room = getRoomData(session.roomCode);
    if (!room) return;

    displayRoomCode.textContent = room.roomCode;
    navRoomBadge.textContent = `Room: ${room.roomCode}`;
    navUserLabel.textContent = `Signed in as ${session.userName}`;
    participantsList.textContent = room.members.join(", ");

    // Calculate Totals & Member Splits
    let subtotal = 0;
    let totalUnits = 0;
    const memberTotals = {};

    room.items.forEach((item) => {
      const lineTotal = item.qty * item.price;
      subtotal += lineTotal;
      totalUnits += item.qty;

      if (!memberTotals[item.addedBy]) {
        memberTotals[item.addedBy] = { count: 0, total: 0 };
      }
      memberTotals[item.addedBy].count += item.qty;
      memberTotals[item.addedBy].total += lineTotal;
    });

    // Update Free Shipping Threshold Bar
    const pct = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);
    thresholdProgressBar.style.width = `${pct}%`;
    thresholdFraction.textContent = `${formatMoney(subtotal)} / ${formatMoney(FREE_SHIPPING_THRESHOLD)}`;

    if (subtotal >= FREE_SHIPPING_THRESHOLD) {
      thresholdProgressBar.classList.remove("bg-warning");
      thresholdProgressBar.classList.add("bg-success");
      thresholdStatusText.innerHTML = `<i class="bi bi-check-circle-fill text-success me-1"></i> Free Shipping Threshold Unlocked!`;
    } else {
      thresholdProgressBar.classList.remove("bg-success");
      thresholdProgressBar.classList.add("bg-warning");
      const remaining = FREE_SHIPPING_THRESHOLD - subtotal;
      thresholdStatusText.textContent = `Add ${formatMoney(remaining)} more to unlock Free Shipping!`;
    }

    // Render Cart Table
    cartItemCount.textContent = totalUnits;
    cartGrandTotal.textContent = formatMoney(subtotal);

    if (room.items.length === 0) {
      cartTableBody.innerHTML = `
        <tr>
          <td colspan="6" class="text-center text-muted py-4">
            Your shared cart is empty. Add an item above to get started!
          </td>
        </tr>`;
    } else {
      cartTableBody.innerHTML = room.items
        .map(
          (item) => `
          <tr>
            <td class="fw-semibold">${escapeHtml(item.name)}</td>
            <td><span class="badge bg-secondary-subtle text-dark">${escapeHtml(item.addedBy)}</span></td>
            <td class="text-center">
              <div class="btn-group btn-group-sm" role="group">
                <button class="btn btn-outline-secondary" data-action="dec" data-id="${item.id}">-</button>
                <span class="btn btn-light disabled text-dark fw-semibold">${item.qty}</span>
                <button class="btn btn-outline-secondary" data-action="inc" data-id="${item.id}">+</button>
              </div>
            </td>
            <td class="text-end">${formatMoney(item.price)}</td>
            <td class="text-end fw-bold">${formatMoney(item.qty * item.price)}</td>
            <td class="text-end">
              <button class="btn btn-sm btn-outline-danger" data-action="remove" data-id="${item.id}" title="Remove item">
                <i class="bi bi-trash"></i>
              </button>
            </td>
          </tr>`
        )
        .join("");
    }

    // Render Per-Member Expense Split
    const splitEntries = Object.entries(memberTotals);
    if (splitEntries.length === 0) {
      memberSplitList.innerHTML = `<p class="text-muted small mb-0">Add items to see each member's exact share.</p>`;
    } else {
      memberSplitList.innerHTML = splitEntries
        .map(
          ([member, data]) => `
          <div class="col-sm-6">
            <div class="split-pill">
              <div>
                <div class="fw-semibold">${escapeHtml(member)}</div>
                <div class="text-muted small">${data.count} item(s)</div>
              </div>
              <div class="fw-bold text-primary fs-6">${formatMoney(data.total)}</div>
            </div>
          </div>`
        )
        .join("");
    }

    // Render Real-Time Activity Log
    logCountBadge.textContent = `${room.logs.length} events`;
    activityLogList.innerHTML = room.logs
      .map(
        (log) => `
        <li class="activity-item log-${escapeHtml(log.type || "join")}">
          <div class="fw-medium text-dark">${escapeHtml(log.text)}</div>
          <div class="text-muted" style="font-size: 0.75rem;">${escapeHtml(log.time)}</div>
        </li>`
      )
      .join("");

    // Keep Printable Receipt Synchronized
    populatePrintReceipt(room, subtotal, memberTotals);
  };

  const enterDashboard = () => {
    authSection.classList.add("d-none");
    dashboardSection.classList.remove("d-none");
    navRoomControls.classList.remove("d-none");
    navRoomControls.classList.add("d-flex");
    renderDashboard();
  };

  // Real-Time Multi-Tab Collaboration Sync Listener
  window.addEventListener("storage", (event) => {
    const session = getSession();
    if (!session) return;
    if (event.key === getRoomStorageKey(session.roomCode)) {
      renderDashboard();
    }
  });

  // Restore Session on Reload
  if (getSession()) {
    enterDashboard();
  }
})();