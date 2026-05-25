/* ==========================================================================
   AMIGOFINANCE — CORE CONTROLLER
   ========================================================================== */
// 1. Core State Definition
let state = {
    assets: { fixed: [], nonFixed: [] },
    liabilities: { longTerm: [], shortTerm: [] },
    income: { recurring: [], nonRecurring: [] },
    expenses: { recurring: [], nonRecurring: [] },
    theme: 'light'
  };
  
  // Track currently active lightbox document
  let activeLightboxFile = null;
  
  // 2. Initial Setup and Tab Management
  document.addEventListener('DOMContentLoaded', () => {
    loadState();
    setupEventListeners();
    applyTheme();
    renderAllViews();
    showToast('Welcome back to AmigoFinance! 🐷', 'success');
  });
  
  // Tab Routing
  const tabButtons = document.querySelectorAll('.nav-btn');
  const tabPanels = document.querySelectorAll('.tab-panel');
  
  tabButtons.forEach(button => {
    button.addEventListener('click', () => {
      // Toggle nav button active state
      tabButtons.forEach(btn => btn.classList.remove('active'));
      button.classList.add('active');
  
      // Swap views
      const targetTab = button.getAttribute('data-tab');
      tabPanels.forEach(panel => {
        panel.classList.remove('active');
        if (panel.getAttribute('id') === `panel-${targetTab}`) {
          panel.classList.add('active');
        }
      });
  
      // Reset all slide decks to menu slide when switching tabs
      resetAllTabSlides();
      
      // Re-render graphs when visiting dashboard
      if (targetTab === 'dashboard') {
        renderDashboardCharts();
        updateFinnyAdvice();
      }
    });
  });
  
  // 3. Slide Transitions
  function showSubSlide(tabCategory, subType) {
    const activePanel = document.getElementById(`panel-${tabCategory}`);
    const menuPane = activePanel.querySelector(`#slide-${tabCategory}-menu`);
    const targetPane = activePanel.querySelector(`#slide-${tabCategory}-${subType}`);
    
    if (menuPane && targetPane) {
      menuPane.classList.add('slide-left-out');
      menuPane.classList.remove('active');
      
      targetPane.classList.add('active');
      targetPane.classList.remove('slide-right-out');
    }
  }
  
  function backToMenu(tabCategory) {
    const activePanel = document.getElementById(`panel-${tabCategory}`);
    const menuPane = activePanel.querySelector(`#slide-${tabCategory}-menu`);
    const panes = activePanel.querySelectorAll('.slide-pane');
    
    panes.forEach(pane => {
      if (pane !== menuPane) {
        pane.classList.remove('active');
        pane.classList.add('slide-right-out');
      }
    });
    
    menuPane.classList.add('active');
    menuPane.classList.remove('slide-left-out');
  }
  
  function resetAllTabSlides() {
    const slideContainers = document.querySelectorAll('.slide-container');
    slideContainers.forEach(container => {
      const panes = container.querySelectorAll('.slide-pane');
      panes.forEach(pane => {
        if (pane.id.includes('-menu')) {
          pane.classList.add('active');
          pane.classList.remove('slide-left-out', 'slide-right-out');
        } else {
          pane.classList.remove('active');
          pane.classList.add('slide-right-out');
        }
      });
    });
  }
  
  // 4. File-to-Base64 Conversion Helper (Offline Document Uploads)
  function processFile(fileInputEl) {
    return new Promise((resolve, reject) => {
      const file = fileInputEl.files[0];
      if (!file) {
        resolve(null);
        return;
      }
      
      // Limit file size to 1.5MB for local storage safety
      if (file.size > 1.5 * 1024 * 1024) {
        reject(new Error('File is too large! Maximum limit is 1.5MB for local safety.'));
        return;
      }
      
      const reader = new FileReader();
      reader.onload = (event) => {
        resolve({
          name: file.name,
          type: file.type,
          size: file.size,
          dataUrl: event.target.result
        });
      };
      reader.onerror = (err) => reject(err);
      reader.readAsDataURL(file);
    });
  }
  
  // File upload input visual update helper
  const fileInputs = document.querySelectorAll('.file-input-el');
  fileInputs.forEach(input => {
    input.addEventListener('change', (e) => {
      const zone = input.closest('.file-upload-zone');
      const label = zone.querySelector('.file-upload-label');
      if (input.files.length > 0) {
        zone.classList.add('has-file');
        label.textContent = `✅ Loaded: ${input.files[0].name.substring(0, 20)}...`;
      } else {
        zone.classList.remove('has-file');
        label.textContent = '📎 Click to upload document';
      }
    });
  });
  
  function resetFileUploads() {
    fileInputs.forEach(input => {
      input.value = '';
      const zone = input.closest('.file-upload-zone');
      if (zone) {
        zone.classList.remove('has-file');
        const label = zone.querySelector('.file-upload-label');
        if (label) {
          if (input.id.includes('asset')) label.textContent = '📎 Click to upload deed/receipt';
          else if (input.id.includes('debt')) label.textContent = '📎 Click to upload contract';
          else label.textContent = '📎 Click to upload proof/receipt';
        }
      }
    });
  }
  
  // 5. Data Mutators & Entry Handling
  function setupEventListeners() {
    // Theme Toggle click
    document.getElementById('theme-toggle').addEventListener('click', toggleTheme);
  
    // Forms Bindings
    // 1. Fixed Assets
    document.getElementById('form-fixed-asset').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const fileData = await processFile(document.getElementById('f-asset-file'));
        const newAsset = {
          id: generateUniqueId(),
          name: document.getElementById('f-asset-name').value,
          description: document.getElementById('f-asset-desc').value,
          purchaseValue: parseFloat(document.getElementById('f-asset-p-val').value),
          currentValue: parseFloat(document.getElementById('f-asset-c-val').value),
          date: document.getElementById('f-asset-date').value,
          doc: fileData
        };
        state.assets.fixed.push(newAsset);
        saveAndSync('Successfully registered Fixed Asset! 💎');
        document.getElementById('form-fixed-asset').reset();
        resetFileUploads();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  
    // 2. Non-Fixed Assets
    document.getElementById('form-nonfixed-asset').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const fileData = await processFile(document.getElementById('nf-asset-file'));
        const newAsset = {
          id: generateUniqueId(),
          name: document.getElementById('nf-asset-name').value,
          description: document.getElementById('nf-asset-desc').value,
          purchaseValue: parseFloat(document.getElementById('nf-asset-p-val').value), // initial
          currentValue: parseFloat(document.getElementById('nf-asset-c-val').value), // current
          date: document.getElementById('nf-asset-date').value,
          doc: fileData
        };
        state.assets.nonFixed.push(newAsset);
        saveAndSync('Successfully registered Non-Fixed Asset! 🏦');
        document.getElementById('form-nonfixed-asset').reset();
        resetFileUploads();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  
    // 3. Long-Term Debt
    document.getElementById('form-longterm-debt').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const fileData = await processFile(document.getElementById('l-debt-file'));
        const newDebt = {
          id: generateUniqueId(),
          name: document.getElementById('l-debt-name').value,
          description: document.getElementById('l-debt-desc').value,
          purchaseValue: parseFloat(document.getElementById('l-debt-p-val').value), // principal
          currentValue: parseFloat(document.getElementById('l-debt-c-val').value), // current owed
          date: document.getElementById('l-debt-date').value,
          doc: fileData
        };
        state.liabilities.longTerm.push(newDebt);
        saveAndSync('Long-Term debt registered successfully! 💳');
        document.getElementById('form-longterm-debt').reset();
        resetFileUploads();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  
    // 4. Short-Term Debt
    document.getElementById('form-shortterm-debt').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const fileData = await processFile(document.getElementById('s-debt-file'));
        const newDebt = {
          id: generateUniqueId(),
          name: document.getElementById('s-debt-name').value,
          description: document.getElementById('s-debt-desc').value,
          purchaseValue: parseFloat(document.getElementById('s-debt-p-val').value), // principal
          currentValue: parseFloat(document.getElementById('s-debt-c-val').value), // current owed
          date: document.getElementById('s-debt-date').value,
          doc: fileData
        };
        state.liabilities.shortTerm.push(newDebt);
        saveAndSync('Short-Term debt registered! 💳');
        document.getElementById('form-shortterm-debt').reset();
        resetFileUploads();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  
    // 5. Recurring Income
    document.getElementById('form-rec-income').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const fileData = await processFile(document.getElementById('ri-file'));
        const newFlow = {
          id: generateUniqueId(),
          description: document.getElementById('ri-desc').value,
          source: document.getElementById('ri-source').value,
          amount: parseFloat(document.getElementById('ri-amount').value),
          date: document.getElementById('ri-date').value,
          doc: fileData
        };
        state.income.recurring.push(newFlow);
        saveAndSync('Recurring Income logged! 📈');
        document.getElementById('form-rec-income').reset();
        resetFileUploads();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  
    // 6. Non-Recurring Income
    document.getElementById('form-nonrec-income').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const fileData = await processFile(document.getElementById('nri-file'));
        const newFlow = {
          id: generateUniqueId(),
          description: document.getElementById('nri-desc').value,
          source: document.getElementById('nri-source').value,
          amount: parseFloat(document.getElementById('nri-amount').value),
          date: document.getElementById('nri-date').value,
          doc: fileData
        };
        state.income.nonRecurring.push(newFlow);
        saveAndSync('One-time Inflow logged! 🎁');
        document.getElementById('form-nonrec-income').reset();
        resetFileUploads();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  
    // 7. Recurring Expense
    document.getElementById('form-rec-expense').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const fileData = await processFile(document.getElementById('re-file'));
        const newFlow = {
          id: generateUniqueId(),
          description: document.getElementById('re-desc').value,
          source: document.getElementById('re-category').value, // fits in source field
          amount: parseFloat(document.getElementById('re-amount').value),
          date: document.getElementById('re-date').value,
          doc: fileData
        };
        state.expenses.recurring.push(newFlow);
        saveAndSync('Recurring Outflow logged! 🏠');
        document.getElementById('form-rec-expense').reset();
        resetFileUploads();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  
    // 8. Non-Recurring Expense
    document.getElementById('form-nonrec-expense').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const fileData = await processFile(document.getElementById('nre-file'));
        const newFlow = {
          id: generateUniqueId(),
          description: document.getElementById('nre-desc').value,
          source: document.getElementById('nre-category').value,
          amount: parseFloat(document.getElementById('nre-amount').value),
          date: document.getElementById('nre-date').value,
          doc: fileData
        };
        state.expenses.nonRecurring.push(newFlow);
        saveAndSync('One-time Outflow logged! 🍎');
        document.getElementById('form-nonrec-expense').reset();
        resetFileUploads();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  
    // Lightbox Modal Controls
    const modal = document.getElementById('document-modal');
    document.getElementById('modal-close-btn').addEventListener('click', () => {
      modal.classList.remove('active');
    });
    
    // Close modal by clicking outside
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.remove('active');
    });
  
    // Document download action triggers
    document.getElementById('modal-download-btn').addEventListener('click', downloadActiveDocument);
  
    // Settings Actions
    document.getElementById('btn-export').addEventListener('click', exportBackup);
    document.getElementById('import-file').addEventListener('change', importBackup);
    document.getElementById('btn-reset').addEventListener('click', eraseAllData);
    document.getElementById('btn-load-demo').addEventListener('click', loadDemoData);
  }
  
  // 6. View Renderers (Constructing Professional Tables)
  function renderAllViews() {
    // 1. Assets tables
    renderTable('fixed-assets', state.assets.fixed, 'purchaseValue', 'currentValue');
    renderTable('nonfixed-assets', state.assets.nonFixed, 'purchaseValue', 'currentValue');
  
    // 2. Liabilities tables
    renderTable('longterm-debts', state.liabilities.longTerm, 'purchaseValue', 'currentValue', true);
    renderTable('shortterm-debts', state.liabilities.shortTerm, 'purchaseValue', 'currentValue', true);
  
    // 3. Incomes tables
    renderTransactionTable('rec-income', state.income.recurring, true);
    renderTransactionTable('nonrec-income', state.income.nonRecurring, true);
  
    // 4. Expenses tables
    renderTransactionTable('rec-expenses', state.expenses.recurring, false);
    renderTransactionTable('nonrec-expenses', state.expenses.nonRecurring, false);
  
    // 5. Aggregate calculations and charts
    renderDashboardStats();
    renderDashboardCharts();
    updateFinnyAdvice();
  }
  
  // Universal Table Renderer for Assets and Liabilities
  function renderTable(tableId, dataList, valCol1, valCol2, isDebt = false) {
    const tbody = document.getElementById(`body-${tableId}`);
    if (!tbody) return;
    
    tbody.innerHTML = '';
  
    if (dataList.length === 0) {
      tbody.innerHTML = `<tr><td colspan="8" class="text-muted" style="text-align: center; padding: 2rem;">No entries registered. Put in some values above! ✨</td></tr>`;
      return;
    }
  
    let totalPurchaseVal = 0;
    let totalCurrentVal = 0;
  
    dataList.forEach((item, index) => {
      totalPurchaseVal += item[valCol1];
      totalCurrentVal += item[valCol2];
  
      const tr = document.createElement('tr');
      
      // S.No
      const tdSn = document.createElement('td');
      tdSn.textContent = index + 1;
      tr.appendChild(tdSn);
      
      // Name
      const tdName = document.createElement('td');
      tdName.innerHTML = `<strong>${escapeHtml(item.name)}</strong>`;
      tr.appendChild(tdName);
  
      // Description
      const tdDesc = document.createElement('td');
      tdDesc.textContent = item.description;
      tr.appendChild(tdDesc);
  
      // Value 1 (Purchase or Principal)
      const tdVal1 = document.createElement('td');
      tdVal1.textContent = formatCurrency(item[valCol1]);
      tdVal1.className = 'tbl-val-currency';
      tr.appendChild(tdVal1);
  
      // Value 2 (Current Value or Owed)
      const tdVal2 = document.createElement('td');
      tdVal2.textContent = formatCurrency(item[valCol2]);
      tdVal2.className = `tbl-val-currency ${isDebt ? 'tbl-coral' : 'tbl-green'}`;
      tr.appendChild(tdVal2);
  
      // Date
      const tdDate = document.createElement('td');
      tdDate.textContent = item.date;
      tr.appendChild(tdDate);
  
      // Document Icon cell
      const tdDoc = document.createElement('td');
      if (item.doc) {
        const btnDoc = document.createElement('button');
        btnDoc.className = 'doc-btn';
        btnDoc.innerHTML = '📎 View';
        btnDoc.onclick = () => openDocumentViewer(item.doc);
        tdDoc.appendChild(btnDoc);
      } else {
        tdDoc.innerHTML = '<span class="text-muted">—</span>';
      }
      tr.appendChild(tdDoc);
  
      // Action Cell
      const tdAct = document.createElement('td');
      const btnDel = document.createElement('button');
      btnDel.className = 'delete-btn';
      btnDel.innerHTML = '&times;';
      btnDel.setAttribute('aria-label', 'Delete item');
      btnDel.onclick = () => deleteItem(tableId, item.id);
      tdAct.appendChild(btnDel);
      tr.appendChild(tdAct);
  
      tbody.appendChild(tr);
    });
  
    // Append the Table Summary Row
    const trTotal = document.createElement('tr');
    trTotal.className = 'table-total-row';
    trTotal.innerHTML = `
      <td colspan="3" style="text-align: right;"><strong>Totals:</strong></td>
      <td class="tbl-val-currency">${formatCurrency(totalPurchaseVal)}</td>
      <td class="tbl-val-currency ${isDebt ? 'tbl-coral' : 'tbl-green'}">${formatCurrency(totalCurrentVal)}</td>
      <td colspan="3"></td>
    `;
    tbody.appendChild(trTotal);
  }
  
  // Table Renderer for Cash Inflows and Outflows
  function renderTransactionTable(tableId, dataList, isIncome = true) {
    const tbody = document.getElementById(`body-${tableId}`);
    if (!tbody) return;
    
    tbody.innerHTML = '';
  
    if (dataList.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="text-muted" style="text-align: center; padding: 2rem;">No logs found. Put in some values! ✨</td></tr>`;
      return;
    }
  
    let totalAmt = 0;
  
    dataList.forEach((item, index) => {
      totalAmt += item.amount;
  
      const tr = document.createElement('tr');
      
      // S.No
      const tdSn = document.createElement('td');
      tdSn.textContent = index + 1;
      tr.appendChild(tdSn);
      
      // Description
      const tdDesc = document.createElement('td');
      tdDesc.innerHTML = `<strong>${escapeHtml(item.description)}</strong>`;
      tr.appendChild(tdDesc);
  
      // Category / Source
      const tdSrc = document.createElement('td');
      tdSrc.textContent = item.source;
      tr.appendChild(tdSrc);
  
      // Amount
      const tdAmt = document.createElement('td');
      tdAmt.textContent = formatCurrency(item.amount);
      tdAmt.className = `tbl-val-currency ${isIncome ? 'tbl-green' : 'tbl-coral'}`;
      tr.appendChild(tdAmt);
  
      // Date
      const tdDate = document.createElement('td');
      tdDate.textContent = item.date;
      tr.appendChild(tdDate);
  
      // Document Cell
      const tdDoc = document.createElement('td');
      if (item.doc) {
        const btnDoc = document.createElement('button');
        btnDoc.className = 'doc-btn';
        btnDoc.innerHTML = '📎 View';
        btnDoc.onclick = () => openDocumentViewer(item.doc);
        tdDoc.appendChild(btnDoc);
      } else {
        tdDoc.innerHTML = '<span class="text-muted">—</span>';
      }
      tr.appendChild(tdDoc);
  
      // Action Cell
      const tdAct = document.createElement('td');
      const btnDel = document.createElement('button');
      btnDel.className = 'delete-btn';
      btnDel.innerHTML = '&times;';
      btnDel.setAttribute('aria-label', 'Delete item');
      btnDel.onclick = () => deleteItem(tableId, item.id);
      tdAct.appendChild(btnDel);
      tr.appendChild(tdAct);
  
      tbody.appendChild(tr);
    });
  
    // Summary Row
    const trTotal = document.createElement('tr');
    trTotal.className = 'table-total-row';
    trTotal.innerHTML = `
      <td colspan="3" style="text-align: right;"><strong>Total Sum:</strong></td>
      <td class="tbl-val-currency ${isIncome ? 'tbl-green' : 'tbl-coral'}">${formatCurrency(totalAmt)}</td>
      <td colspan="3"></td>
    `;
    tbody.appendChild(trTotal);
  }
  
  // Delete action dispatcher
  function deleteItem(listCategory, id) {
    let listReference = null;
    let messageName = 'item';
  
    switch (listCategory) {
      case 'fixed-assets': listReference = state.assets.fixed; messageName = 'Fixed Asset'; break;
      case 'nonfixed-assets': listReference = state.assets.nonFixed; messageName = 'Non-Fixed Asset'; break;
      case 'longterm-debts': listReference = state.liabilities.longTerm; messageName = 'Long-Term debt'; break;
      case 'shortterm-debts': listReference = state.liabilities.shortTerm; messageName = 'Short-Term debt'; break;
      case 'rec-income': listReference = state.income.recurring; messageName = 'Recurring Income'; break;
      case 'nonrec-income': listReference = state.income.nonRecurring; messageName = 'One-time Income'; break;
      case 'rec-expenses': listReference = state.expenses.recurring; messageName = 'Recurring Expense'; break;
      case 'nonrec-expenses': listReference = state.expenses.nonRecurring; messageName = 'One-time Expense'; break;
    }
  
    if (listReference) {
      const origIndex = listReference.findIndex(el => el.id === id);
      if (origIndex !== -1) {
        listReference.splice(origIndex, 1);
        saveAndSync(`Successfully deleted ${messageName}!`);
      }
    }
  }
  
  // 7. Lightbox Document Viewer Logic
  function openDocumentViewer(fileObject) {
    const modal = document.getElementById('document-modal');
    const title = document.getElementById('modal-title');
    const bodyContent = document.getElementById('modal-content-area');
    
    activeLightboxFile = fileObject;
    title.textContent = `Record Attachment: ${fileObject.name}`;
    bodyContent.innerHTML = '';
  
    // Check if the uploaded document is an image format
    if (fileObject.type.startsWith('image/')) {
      const img = document.createElement('img');
      img.src = fileObject.dataUrl;
      img.className = 'modal-preview-img';
      img.alt = 'Uploaded receipts attachment image';
      bodyContent.appendChild(img);
    } else {
      // If it's a PDF, Doc, or Zip file, render a nice download hub representation
      const container = document.createElement('div');
      container.className = 'modal-fallback-download';
      
      let fileIcon = '📄';
      if (fileObject.type.includes('pdf')) fileIcon = '📕';
      else if (fileObject.type.includes('zip') || fileObject.type.includes('rar')) fileIcon = '📦';
      
      container.innerHTML = `
        <span class="modal-fallback-icon">${fileIcon}</span>
        <p>${escapeHtml(fileObject.name)}</p>
        <span class="text-muted">Size: ${formatBytes(fileObject.size)} | MIME Type: ${fileObject.type}</span>
        <p style="font-size: 0.8rem; font-style: italic;">This document is safely stored offline inside your local data ledger.</p>
      `;
      bodyContent.appendChild(container);
    }
  
    modal.classList.add('active');
  }
  
  function downloadActiveDocument() {
    if (!activeLightboxFile) return;
    
    const link = document.createElement('a');
    link.href = activeLightboxFile.dataUrl;
    link.download = activeLightboxFile.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Downloaded document attachment! 💾', 'success');
  }
  
  // 8. Calculations and Ratios Panel
  function renderDashboardStats() {
    // Totals calculations
    const fixedA = sumListCurrent(state.assets.fixed);
    const nonFixedA = sumListCurrent(state.assets.nonFixed);
    const totalAssets = fixedA + nonFixedA;
  
    const longD = sumListCurrent(state.liabilities.longTerm);
    const shortD = sumListCurrent(state.liabilities.shortTerm);
    const totalLiabilities = longD + shortD;
  
    const netWorth = totalAssets - totalLiabilities;
  
    const recInc = sumAmounts(state.income.recurring);
    const nonRecInc = sumAmounts(state.income.nonRecurring);
    const totalIncome = recInc + nonRecInc;
  
    const recExp = sumAmounts(state.expenses.recurring);
    const nonRecExp = sumAmounts(state.expenses.nonRecurring);
    const totalExpenses = recExp + nonRecExp;
  
    const cashFlow = totalIncome - totalExpenses;
  
    // Headers updates
    document.getElementById('header-net-worth').textContent = formatCurrency(netWorth);
    if (netWorth < 0) {
      document.getElementById('header-net-worth').classList.add('tbl-coral');
    } else {
      document.getElementById('header-net-worth').classList.remove('tbl-coral');
    }
  
    // Cards updates
    document.getElementById('dash-assets').textContent = formatCurrency(totalAssets);
    document.getElementById('dash-liabilities').textContent = formatCurrency(totalLiabilities);
    document.getElementById('dash-income').textContent = formatCurrency(totalIncome);
    document.getElementById('dash-expenses').textContent = formatCurrency(totalExpenses);
    
    const flowValEl = document.getElementById('dash-cashflow');
    const flowLabelEl = document.getElementById('dash-cashflow-label');
    flowValEl.textContent = formatCurrency(cashFlow);
    if (cashFlow >= 0) {
      flowValEl.className = 'summary-value tbl-green';
      flowLabelEl.textContent = 'Positive surplus! 👍';
    } else {
      flowValEl.className = 'summary-value tbl-coral';
      flowLabelEl.textContent = 'Deficit outflow! ⚠️';
    }
  
    // Dashboard secondary indicators
    document.getElementById('dash-assets-sub').textContent = `${formatCurrency(fixedA)} Fixed | ${formatCurrency(nonFixedA)} Liq`;
    document.getElementById('dash-liabilities-sub').textContent = `${formatCurrency(longD)} Long | ${formatCurrency(shortD)} Short`;
  
    // Financial ratios bars rendering
    // 1. Debt to Asset Ratio (Total Debt / Total Assets)
    let debtAssetPercent = 0;
    if (totalAssets > 0) {
      debtAssetPercent = Math.min(Math.round((totalLiabilities / totalAssets) * 100), 100);
    } else if (totalLiabilities > 0) {
      debtAssetPercent = 100; // Debt with no assets is maximum risk
    }
    
    document.getElementById('ratio-debt-asset-value').textContent = `${debtAssetPercent}%`;
    const debtBar = document.getElementById('ratio-debt-asset-bar');
    debtBar.style.width = `${debtAssetPercent}%`;
    if (debtAssetPercent > 50) {
      debtBar.className = 'progress-bar-fill fill-coral';
    } else if (debtAssetPercent > 35) {
      debtBar.style.backgroundColor = 'var(--color-warning)'; // Warning range
    } else {
      debtBar.className = 'progress-bar-fill fill-mint'; // Good range
    }
  
    // 2. Savings Rate (Total Inflows - Total Outflows) / Total Inflows
    let savingsRatePercent = 0;
    if (totalIncome > 0) {
      savingsRatePercent = Math.min(Math.max(Math.round((cashFlow / totalIncome) * 100), 0), 100);
    }
    
    document.getElementById('ratio-savings-value').textContent = `${savingsRatePercent}%`;
    const savingsBar = document.getElementById('ratio-savings-bar');
    savingsBar.style.width = `${savingsRatePercent}%`;
    if (savingsRatePercent >= 20) {
      savingsBar.className = 'progress-bar-fill fill-mint';
    } else if (savingsRatePercent > 0) {
      savingsBar.style.backgroundColor = 'var(--color-warning)';
    } else {
      savingsBar.className = 'progress-bar-fill fill-coral';
    }
  }
  
  // 9. Premium Custom SVG Chart Builder (100% Native, Offline-safe)
  function renderDashboardCharts() {
    const svg = document.getElementById('dashboard-svg-chart');
    if (!svg) return;
  
    const fixedA = sumListCurrent(state.assets.fixed);
    const nonFixedA = sumListCurrent(state.assets.nonFixed);
    const totalAssets = fixedA + nonFixedA;
  
    const longD = sumListCurrent(state.liabilities.longTerm);
    const shortD = sumListCurrent(state.liabilities.shortTerm);
    const totalLiabilities = longD + shortD;
  
    const recInc = sumAmounts(state.income.recurring);
    const nonRecInc = sumAmounts(state.income.nonRecurring);
    const totalIncome = recInc + nonRecInc;
  
    const recExp = sumAmounts(state.expenses.recurring);
    const nonRecExp = sumAmounts(state.expenses.nonRecurring);
    const totalExpenses = recExp + nonRecExp;
  
    // Find the maximum value in any category to auto-scale our horizontal bar lengths
    const maxVal = Math.max(totalAssets, totalLiabilities, totalIncome, totalExpenses, 1000);
    
    // Scale helper (maps values to horizontal SVG scale width, max bar length = 260px out of 400px width)
    const scale = (val) => (val / maxVal) * 260;
  
    // Dynamic theme colors
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const textThemeColor = isDark ? '#f3f4f6' : '#1e293b';
  
    svg.innerHTML = `
      <!-- Grid Guidelines -->
      <line x1="100" y1="10" x2="100" y2="180" stroke="var(--border-color)" stroke-width="1.5" stroke-dasharray="3,3" />
      <line x1="230" y1="10" x2="230" y2="180" stroke="var(--border-color)" stroke-width="1.5" stroke-dasharray="3,3" />
      <line x1="360" y1="10" x2="360" y2="180" stroke="var(--border-color)" stroke-width="1.5" stroke-dasharray="3,3" />
      
      <!-- Axis labels -->
      <text x="100" y="195" font-size="9" fill="var(--text-muted)" text-anchor="middle" font-weight="600">0%</text>
      <text x="230" y="195" font-size="9" fill="var(--text-muted)" text-anchor="middle" font-weight="600">50%</text>
      <text x="360" y="195" font-size="9" fill="var(--text-muted)" text-anchor="middle" font-weight="600">100%</text>
  
      <!-- Group 1: ASSETS (Zebra stacked bar) -->
      <text x="12" y="38" font-size="11" font-weight="700" fill="${textThemeColor}">Assets</text>
      <!-- Fixed Assets segment -->
      <rect x="100" y="24" width="${scale(fixedA)}" height="22" rx="4" fill="var(--color-mint)" />
      <!-- Non-Fixed Assets stacked segment -->
      <rect x="${100 + scale(fixedA)}" y="24" width="${scale(nonFixedA)}" height="22" rx="4" fill="var(--color-mint)" opacity="0.5" />
      <!-- Value Label -->
      <text x="${110 + scale(totalAssets)}" y="38" font-size="11" font-weight="800" fill="var(--color-mint)">${formatCurrencyShort(totalAssets)}</text>
  
      <!-- Group 2: LIABILITIES -->
      <text x="12" y="78" font-size="11" font-weight="700" fill="${textThemeColor}">Liabilities</text>
      <!-- Long-term debt segment -->
      <rect x="100" y="64" width="${scale(longD)}" height="22" rx="4" fill="var(--color-coral)" />
      <!-- Short-term debt stacked segment -->
      <rect x="${100 + scale(longD)}" y="64" width="${scale(shortD)}" height="22" rx="4" fill="var(--color-coral)" opacity="0.5" />
      <!-- Value Label -->
      <text x="${110 + scale(totalLiabilities)}" y="78" font-size="11" font-weight="800" fill="var(--color-coral)">${formatCurrencyShort(totalLiabilities)}</text>
  
      <!-- Group 3: INCOME -->
      <text x="12" y="118" font-size="11" font-weight="700" fill="${textThemeColor}">Income</text>
      <!-- Recurring segment -->
      <rect x="100" y="104" width="${scale(recInc)}" height="22" rx="4" fill="var(--color-blue)" />
      <!-- Non-Recurring segment -->
      <rect x="${100 + scale(recInc)}" y="104" width="${scale(nonRecInc)}" height="22" rx="4" fill="var(--color-blue)" opacity="0.5" />
      <!-- Value Label -->
      <text x="${110 + scale(totalIncome)}" y="118" font-size="11" font-weight="800" fill="var(--color-blue)">${formatCurrencyShort(totalIncome)}</text>
  
      <!-- Group 4: EXPENSES -->
      <text x="12" y="158" font-size="11" font-weight="700" fill="${textThemeColor}">Expenses</text>
      <!-- Recurring segment -->
      <rect x="100" y="144" width="${scale(recExp)}" height="22" rx="4" fill="var(--color-warning)" />
      <!-- Non-Recurring segment -->
      <rect x="${100 + scale(recExp)}" y="144" width="${scale(nonRecExp)}" height="22" rx="4" fill="var(--color-warning)" opacity="0.5" />
      <!-- Value Label -->
      <text x="${110 + scale(totalExpenses)}" y="158" font-size="11" font-weight="800" fill="var(--color-warning)">${formatCurrencyShort(totalExpenses)}</text>
    `;
  }
  
  // 10. Mascot Interaction & AI-Like Feedback Engine
  function updateFinnyAdvice() {
    const bubble = document.getElementById('mascot-speech-bubble');
    if (!bubble) return;
  
    const fixedA = sumListCurrent(state.assets.fixed);
    const nonFixedA = sumListCurrent(state.assets.nonFixed);
    const totalAssets = fixedA + nonFixedA;
  
    const longD = sumListCurrent(state.liabilities.longTerm);
    const shortD = sumListCurrent(state.liabilities.shortTerm);
    const totalLiabilities = longD + shortD;
    const netWorth = totalAssets - totalLiabilities;
  
    const totalIncome = sumAmounts(state.income.recurring) + sumAmounts(state.income.nonRecurring);
    const totalExpenses = sumAmounts(state.expenses.recurring) + sumAmounts(state.expenses.nonRecurring);
    const cashFlow = totalIncome - totalExpenses;
  
    let speechText = "";
  
    // Evaluation tree logic
    if (totalAssets === 0 && totalLiabilities === 0 && totalIncome === 0 && totalExpenses === 0) {
      speechText = "Hello! I am Finny, your friendly financial piggy-bank! 🐷 The registries look a bit empty right now. Click on any category card inside the Dashboard or side navigation menu, fill out the form, and upload a document to get started. Let's build your financial path together!";
    } else if (netWorth < 0) {
      speechText = `Oh dear, friend! We have a negative Net Worth of ${formatCurrency(netWorth)} because our debts exceed our assets. 📈 Don't panic! Focus on lowering non-recurring expenses and setting a budget to pay off those high-interest credit statements first. You've got this!`;
    } else if (totalIncome > 0 && cashFlow < 0) {
      speechText = `Hold on! We logged a cash deficit of ${formatCurrency(Math.abs(cashFlow))} this month (we spent more than we earned). 🍎 Check the Recurring vs One-time Expenses sub-tabs to see where we can trim down! Cutting down dining out or minor subscriptions goes a long way.`;
    } else {
      let savingsRate = totalIncome > 0 ? Math.round((cashFlow / totalIncome) * 100) : 0;
      let debtRatio = totalAssets > 0 ? Math.round((totalLiabilities / totalAssets) * 100) : 0;
  
      if (savingsRate >= 30) {
        speechText = `WOW! Incredible job! Your savings rate is a whopping ${savingsRate}%! 🌟 That means you're putting away a huge chunk of your salary to grow your assets. Finny is extremely proud of you!`;
      } else if (debtRatio > 50) {
        speechText = `Your Net Worth is positive at ${formatCurrency(netWorth)}, but your debt ratio is ${debtRatio}% (debts cover more than half what you own). 🧾 Try to lock in a debt payoff plan for long-term mortgage stability.`;
      } else if (nonFixedA > totalLiabilities && totalLiabilities > 0) {
        speechText = `Brilliant cash management! Your liquid (non-fixed) savings of ${formatCurrency(nonFixedA)} are higher than your total combined debts (${formatCurrency(totalLiabilities)}). You have a very robust emergency buffer! 🛡️`;
      } else {
        speechText = `Your financial stats are looking clean and healthy! Net Worth is ${formatCurrency(netWorth)} and cash flow is positive. 👍 Keep logging your documents and balances regularly to maintain structural balance.`;
      }
    }
  
    bubble.textContent = speechText;
  }
  
  // 11. Offline Sync and Storage (State Persistence)
  function saveState() {
    localStorage.setItem('amigo_finance_state', JSON.stringify(state));
  }
  
  function loadState() {
    const saved = localStorage.getItem('amigo_finance_state');
    if (saved) {
      try {
        state = JSON.parse(saved);
        // Fallback for safety
        if (!state.assets) state.assets = { fixed: [], nonFixed: [] };
        if (!state.liabilities) state.liabilities = { longTerm: [], shortTerm: [] };
        if (!state.income) state.income = { recurring: [], nonRecurring: [] };
        if (!state.expenses) state.expenses = { recurring: [], nonRecurring: [] };
        if (!state.theme) state.theme = 'light';
      } catch (e) {
        console.error("Local Storage parse error: Wiping out state to default.", e);
      }
    }
  }
  
  function saveAndSync(successToastMsg) {
    saveState();
    renderAllViews();
    if (successToastMsg) {
      showToast(successToastMsg, 'success');
    }
  }
  
  // 12. Settings operations: Export/Import, Reset, Demo Data Loading
  function exportBackup() {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state));
    const dlAnchorElem = document.createElement('a');
    dlAnchorElem.setAttribute("href", dataStr);
    dlAnchorElem.setAttribute("download", `amigofinance_backup_${new Date().toISOString().split('T')[0]}.json`);
    dlAnchorElem.click();
    showToast('JSON backup exported successfully! 📂', 'success');
  }
  
  function importBackup(e) {
    const fileReader = new FileReader();
    fileReader.onload = function(event) {
      try {
        const parsedState = JSON.parse(event.target.result);
        if (parsedState.assets && parsedState.liabilities && parsedState.income && parsedState.expenses) {
          state = parsedState;
          if (!state.theme) state.theme = 'light';
          saveAndSync('Backup imported and synchronized perfectly! 🎉');
          applyTheme();
        } else {
          showToast('Invalid backup file layout!', 'error');
        }
      } catch (err) {
        showToast('Failed to parse backup JSON file.', 'error');
      }
    };
    fileReader.readAsText(e.target.files[0]);
  }
  
  function eraseAllData() {
    if (confirm("Are you absolutely sure you want to delete all offline records, assets, liabilities, and uploaded document attachments? This cannot be undone!")) {
      state = {
        assets: { fixed: [], nonFixed: [] },
        liabilities: { longTerm: [], shortTerm: [] },
        income: { recurring: [], nonRecurring: [] },
        expenses: { recurring: [], nonRecurring: [] },
        theme: 'light'
      };
      localStorage.removeItem('amigo_finance_state');
      saveAndSync('All local data successfully erased. Starting fresh!');
      applyTheme();
    }
  }
  
  function loadDemoData() {
    state = {
      theme: state.theme,
      assets: {
        fixed: [
          {
            id: generateUniqueId(),
            name: "Suburban Family Home 🏠",
            description: "3-Bedroom primary residence",
            purchaseValue: 245000,
            currentValue: 275000,
            date: "2023-04-12",
            doc: null
          },
          {
            id: generateUniqueId(),
            name: "Used Hatchback Car 🚗",
            description: "Reliable daily commuter",
            purchaseValue: 12000,
            currentValue: 9500,
            date: "2024-09-05",
            doc: null
          }
        ],
        nonFixed: [
          {
            id: generateUniqueId(),
            name: "High-Yield Bank Savings 🏦",
            description: "Emergency fund cushion at 4.2% APY",
            purchaseValue: 10000,
            currentValue: 10500,
            date: "2026-05-15",
            doc: null
          },
          {
            id: generateUniqueId(),
            name: "Cash in Wallet 💵",
            description: "Physical cash for daily spending",
            purchaseValue: 250,
            currentValue: 250,
            date: "2026-05-24",
            doc: null
          }
        ]
      },
      liabilities: {
        longTerm: [
          {
            id: generateUniqueId(),
            name: "30-Year Home Mortgage 🏠",
            description: "Outstanding principal remaining",
            purchaseValue: 195000,
            currentValue: 182000,
            date: "2023-04-12",
            doc: null
          },
          {
            id: generateUniqueId(),
            name: "Government Student Loan 🎓",
            description: "Fixed low-interest rate loan",
            purchaseValue: 15000,
            currentValue: 12000,
            date: "2021-09-01",
            doc: null
          }
        ],
        shortTerm: [
          {
            id: generateUniqueId(),
            name: "Visa Credit Card Bill 💳",
            description: "Revolving balance - paid monthly",
            purchaseValue: 850,
            currentValue: 450,
            date: "2026-05-20",
            doc: null
          }
        ]
      },
      income: {
        recurring: [
          {
            id: generateUniqueId(),
            description: "Monthly Tech Salary 💼",
            source: "Primary Job 💼",
            amount: 4800,
            date: "2026-05-01",
            doc: null
          }
        ],
        nonRecurring: [
          {
            id: generateUniqueId(),
            description: "Freelance Landing Page 💻",
            source: "One-time project 💻",
            amount: 850,
            date: "2026-05-18",
            doc: null
          }
        ]
      },
      expenses: {
        recurring: [
          {
            id: generateUniqueId(),
            description: "Apartment Utility Bills ⚡",
            source: "Utilities / Bills ⚡",
            amount: 220,
            date: "2026-05-10",
            doc: null
          },
          {
            id: generateUniqueId(),
            description: "Netflix & Spotify 🎬",
            source: "Software Premium 🎬",
            amount: 35,
            date: "2026-05-15",
            doc: null
          }
        ],
        nonRecurring: [
          {
            id: generateUniqueId(),
            description: "Monthly Grocery Run 🍎",
            source: "Groceries & Food 🍎",
            amount: 320,
            date: "2026-05-12",
            doc: null
          },
          {
            id: generateUniqueId(),
            description: "Weekend Restaurant Diner ☕",
            source: "Dine-out / Cafe ☕",
            amount: 120,
            date: "2026-05-23",
            doc: null
          }
        ]
      }
    };
    saveAndSync('Loaded beautiful demo database records! 🐷 Try playing with the tables.');
  }
  
  // 13. UI Themes handling
  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    const sunIcon = document.querySelector('.sun-icon');
    const moonIcon = document.querySelector('.moon-icon');
    
    if (state.theme === 'dark') {
      sunIcon.style.display = 'none';
      moonIcon.style.display = 'block';
    } else {
      sunIcon.style.display = 'block';
      moonIcon.style.display = 'none';
    }
  }
  
  function toggleTheme() {
    state.theme = state.theme === 'light' ? 'dark' : 'light';
    saveState();
    applyTheme();
    renderDashboardCharts(); // Redraw chart grids with scaled theme colors
    showToast(`Swapped to ${state.theme} theme! 🌗`, 'success');
  }
  
  // 14. Helper Utilities
  function generateUniqueId() {
    return '_' + Math.random().toString(36).substr(2, 9);
  }
  
  function formatCurrency(val) {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
  }
  
  function formatCurrencyShort(val) {
    if (val >= 1e6) return '$' + (val / 1e6).toFixed(1) + 'M';
    if (val >= 1e3) return '$' + (val / 1e3).toFixed(1) + 'k';
    return formatCurrency(val);
  }
  
  function sumListCurrent(arr) {
    return arr.reduce((acc, curr) => acc + curr.currentValue, 0);
  }
  
  function sumAmounts(arr) {
    return arr.reduce((acc, curr) => acc + curr.amount, 0);
  }
  
  function escapeHtml(string) {
    const matchHtmlReg = /[&<>"']/g;
    const escapeMap = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    };
    return String(string).replace(matchHtmlReg, (s) => escapeMap[s]);
  }
  
  function formatBytes(bytes, decimals = 2) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  }
  
  // Toast notifications trigger utility
  function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
      <span>${message}</span>
    `;
    
    // Automatically fade out after clicking or 4 seconds
    toast.onclick = () => toast.remove();
    container.appendChild(toast);
    
    setTimeout(() => {
      if (toast.parentNode) {
        toast.style.animation = 'fadeIn 0.3s ease reverse';
        setTimeout(() => toast.remove(), 300);
      }
    }, 4000);
  }
