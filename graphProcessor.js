/**
 * Helper logic for validating graph edges, grouping them into connected 
 * components, detecting cycles, and constructing tree hierarchies.
 */

function processGraphData(data) {
  const invalid_entries = [];
  const duplicate_edges = [];
  const seenEdges = new Set();
  const duplicateEdgesSet = new Set();
  const parentOf = {};
  const activeEdges = [];
  const allNodes = new Set();

  // 1. Validate and filter edges
  data.forEach(item => {
    if (typeof item !== 'string') {
      invalid_entries.push(String(item));
      return;
    }

    const trimmed = item.trim();
    const match = trimmed.match(/^([A-Z])->([A-Z])$/);

    if (!match) {
      invalid_entries.push(trimmed);
      return;
    }

    const parent = match[1];
    const child = match[2];

    if (parent === child) {
      invalid_entries.push(trimmed);
      return;
    }

    const edgeStr = `${parent}->${child}`;

    // Handle duplicate edges
    if (seenEdges.has(edgeStr)) {
      if (!duplicateEdgesSet.has(edgeStr)) {
        duplicateEdgesSet.add(edgeStr);
        duplicate_edges.push(edgeStr);
      }
      return;
    }
    seenEdges.add(edgeStr);

    // Single parent rule (first parent wins, subsequent parent edges discarded)
    if (parentOf[child]) {
      return;
    }

    parentOf[child] = parent;
    activeEdges.push([parent, child]);
    allNodes.add(parent);
    allNodes.add(child);
  });

  // 2. Build undirected adjacency list for component discovery
  const adj = {};
  allNodes.forEach(node => adj[node] = []);

  activeEdges.forEach(([u, v]) => {
    adj[u].push(v);
    adj[v].push(u);
  });

  // 3. Find connected components (groups) using BFS
  const visited = new Set();
  const components = [];

  allNodes.forEach(node => {
    if (!visited.has(node)) {
      const component = [];
      const queue = [node];
      visited.add(node);

      while (queue.length > 0) {
        const curr = queue.shift();
        component.push(curr);

        (adj[curr] || []).forEach(neighbor => {
          if (!visited.has(neighbor)) {
            visited.add(neighbor);
            queue.push(neighbor);
          }
        });
      }
      components.push(component);
    }
  });

  // 4. Sort components by their first occurrence index in the raw data
  components.forEach(comp => {
    const compSet = new Set(comp);
    let minIndex = Infinity;

    for (let i = 0; i < data.length; i++) {
      const trimmed = String(data[i]).trim();
      const match = trimmed.match(/^([A-Z])->([A-Z])$/);
      if (match) {
        const u = match[1];
        const v = match[2];
        if (compSet.has(u) || compSet.has(v)) {
          minIndex = Math.min(minIndex, i);
        }
      }
    }
    comp.minIndex = minIndex;
  });
  components.sort((a, b) => a.minIndex - b.minIndex);

  // 5. Build children index map
  const childrenOf = {};
  activeEdges.forEach(([u, v]) => {
    if (!childrenOf[u]) childrenOf[u] = [];
    childrenOf[u].push(v);
  });

  // Recursive tree structure builder
  function buildTree(node) {
    const result = {};
    const children = childrenOf[node] || [];
    const sortedChildren = [...children].sort();
    sortedChildren.forEach(child => {
      result[child] = buildTree(child);
    });
    return result;
  }

  // Recursive tree depth calculator
  function getDepth(node) {
    const children = childrenOf[node] || [];
    if (children.length === 0) return 1;
    let maxD = 0;
    children.forEach(child => {
      maxD = Math.max(maxD, getDepth(child));
    });
    return 1 + maxD;
  }

  // 6. Process each component into hierarchies
  const hierarchies = [];
  let total_trees = 0;
  let total_cycles = 0;

  components.forEach(comp => {
    const roots = comp.filter(node => !parentOf[node]);

    if (roots.length === 0) {
      total_cycles++;
      const rootNode = [...comp].sort()[0];
      hierarchies.push({
        root: rootNode,
        tree: {},
        has_cycle: true
      });
    } else {
      total_trees++;
      const rootNode = roots[0];
      hierarchies.push({
        root: rootNode,
        tree: { [rootNode]: buildTree(rootNode) },
        depth: getDepth(rootNode)
      });
    }
  });

  // 7. Calculate largest tree root
  let largest_tree_root = "";
  let maxDepth = -1;

  hierarchies.forEach(h => {
    if (!h.has_cycle) {
      if (h.depth > maxDepth) {
        maxDepth = h.depth;
        largest_tree_root = h.root;
      } else if (h.depth === maxDepth) {
        if (!largest_tree_root || h.root < largest_tree_root) {
          largest_tree_root = h.root;
        }
      }
    }
  });

  return {
    hierarchies,
    invalid_entries,
    duplicate_edges,
    summary: {
      total_trees,
      total_cycles,
      largest_tree_root
    }
  };
}

module.exports = { processGraphData };
