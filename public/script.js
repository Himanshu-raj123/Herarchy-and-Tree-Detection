const sampleInput = [
  "A->B", "A->C", "B->D", "C->E", "E->F",
  "X->Y", "Y->Z", "Z->X",
  "P->Q", "Q->R",
  "G->H", "G->H", "G->I",
  "hello", "1->2", "A->"
];

document.addEventListener('DOMContentLoaded', () => {
    const inputArea = document.getElementById('node-data-input');
    const resetBtn = document.getElementById('reset-input');
    const submitBtn = document.getElementById('submit-btn');
    const btnText = submitBtn.querySelector('.btn-text');
    const btnLoader = submitBtn.querySelector('.btn-loader');
    const errorBox = document.getElementById('error-message');
    const resultsSection = document.getElementById('results-section');

    // Stats
    const statTrees = document.getElementById('stat-trees');
    const statCycles = document.getElementById('stat-cycles');
    const statLargest = document.getElementById('stat-largest');

    // Identity
    const metaUserId = document.getElementById('meta-user-id');
    const metaRollNumber = document.getElementById('meta-roll-number');
    const metaEmail = document.getElementById('meta-email');

    // Lists
    const hierarchiesList = document.getElementById('hierarchies-list');
    const invalidList = document.getElementById('invalid-list');
    const duplicateList = document.getElementById('duplicate-list');
    const rawJsonCode = document.getElementById('raw-json');
    const copyJsonBtn = document.getElementById('copy-json');

    // Initialize with sample input
    const initInput = () => {
        inputArea.value = JSON.stringify(sampleInput, null, 2);
    };

    resetBtn.addEventListener('click', initInput);
    initInput();

    // Copy Raw JSON to Clipboard
    copyJsonBtn.addEventListener('click', () => {
        navigator.clipboard.writeText(rawJsonCode.textContent).then(() => {
            copyJsonBtn.textContent = 'Copied!';
            setTimeout(() => {
                copyJsonBtn.textContent = 'Copy';
            }, 2000);
        }).catch(err => {
            console.error('Failed to copy: ', err);
        });
    });

    // Submit handler
    submitBtn.addEventListener('click', async () => {
        // Clear previous state
        errorBox.classList.add('hidden');
        resultsSection.classList.add('hidden');

        let rawInput = inputArea.value.trim();
        if (!rawInput) {
            showError("Input cannot be empty.");
            return;
        }

        let parsedData;
        try {
            parsedData = JSON.parse(rawInput);
        } catch (e) {
            showError("Invalid JSON format. Please ensure it is a valid JSON array.");
            return;
        }

        if (!Array.isArray(parsedData)) {
            showError("Input must be a JSON array of strings.");
            return;
        }

        // Set Loading state
        submitBtn.disabled = true;
        btnText.classList.add('hidden');
        btnLoader.classList.remove('hidden');

        try {
            const response = await fetch('/bfhl', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ data: parsedData })
            });

            if (!response.ok) {
                const errData = await response.json();
                throw new Error(errData.error || `HTTP error! status: ${response.status}`);
            }

            const result = await response.json();
            displayResults(result);

        } catch (error) {
            showError(error.message || "Failed to connect to the server.");
        } finally {
            submitBtn.disabled = false;
            btnText.classList.remove('hidden');
            btnLoader.classList.add('hidden');
        }
    });

    function showError(msg) {
        errorBox.textContent = msg;
        errorBox.classList.remove('hidden');
    }

    function displayResults(data) {
        // 1. Identity Fields
        metaUserId.textContent = data.user_id || '-';
        metaRollNumber.textContent = data.college_roll_number || '-';
        metaEmail.textContent = data.email_id || '-';

        // 2. Stats
        statTrees.textContent = data.summary.total_trees;
        statCycles.textContent = data.summary.total_cycles;
        statLargest.textContent = data.summary.largest_tree_root || 'None';

        // 3. Hierarchies
        hierarchiesList.innerHTML = '';
        if (!data.hierarchies || data.hierarchies.length === 0) {
            hierarchiesList.innerHTML = '<p class="tag-empty">No hierarchies found.</p>';
        } else {
            data.hierarchies.forEach(item => {
                const nodeEl = document.createElement('div');
                nodeEl.className = 'hierarchy-node';

                const isCycle = item.has_cycle;
                const headerHtml = `
                    <div class="hierarchy-header">
                        <div class="hierarchy-title">
                            <span class="node-badge">${item.root}</span>
                            <span class="hierarchy-label">Component Root</span>
                        </div>
                        <span class="node-desc ${isCycle ? 'desc-cycle' : 'desc-tree'}">
                            ${isCycle ? 'Cycle' : `Tree (Depth: ${item.depth})`}
                        </span>
                    </div>
                `;

                let bodyHtml = '';
                if (isCycle) {
                    bodyHtml = `
                        <div class="cycle-empty-box">
                            <span class="cycle-warning-icon">🔄</span>
                            <span>Contains a cyclic relationship. No tree structure generated.</span>
                        </div>
                    `;
                } else {
                    bodyHtml = renderTreeHtml(item.tree);
                }

                nodeEl.innerHTML = headerHtml + bodyHtml;
                hierarchiesList.appendChild(nodeEl);
            });
        }

        // 4. Invalid Entries
        invalidList.innerHTML = '';
        if (!data.invalid_entries || data.invalid_entries.length === 0) {
            invalidList.innerHTML = '<span class="tag-empty">No invalid entries.</span>';
        } else {
            data.invalid_entries.forEach(entry => {
                const span = document.createElement('span');
                span.className = 'tag';
                span.textContent = entry;
                invalidList.appendChild(span);
            });
        }

        // 5. Duplicate Edges
        duplicateList.innerHTML = '';
        if (!data.duplicate_edges || data.duplicate_edges.length === 0) {
            duplicateList.innerHTML = '<span class="tag-empty">No duplicate edges.</span>';
        } else {
            data.duplicate_edges.forEach(edge => {
                const span = document.createElement('span');
                span.className = 'tag';
                span.textContent = edge;
                duplicateList.appendChild(span);
            });
        }

        // 6. Raw JSON
        rawJsonCode.textContent = JSON.stringify(data, null, 2);

        // Show Section
        resultsSection.classList.remove('hidden');
        resultsSection.scrollIntoView({ behavior: 'smooth' });
    }

    function renderTreeHtml(treeObj) {
        const keys = Object.keys(treeObj);
        if (keys.length === 0) return '';
        let html = '<ul class="tree-branch">';
        keys.forEach(key => {
            html += `
                <li class="tree-item">
                    <span class="tree-node-label"><span class="tree-node-bullet"></span>${key}</span>
                    ${renderTreeHtml(treeObj[key])}
                </li>
            `;
        });
        html += '</ul>';
        return html;
    }
});
